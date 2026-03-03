using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Stripe.Climate;

namespace JewelryShop.API.Controllers;




[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orders;

    public OrdersController(IOrderService orders)
    {
        _orders = orders;
    }

    private const string CartCookieName = "cart_id";

    private bool TryGetCartIdFromCookie(out Guid cartId)
    {
        cartId = default;
        if (!Request.Cookies.TryGetValue(CartCookieName, out var raw)) return false;
        return Guid.TryParse(raw, out cartId);
    }

    private Guid? GetCurrentUserIdOrNull()
    {
        var raw = User.FindFirst("sub")?.Value;
        return Guid.TryParse(raw, out var id) ? id : null;
    }

    [HttpGet("public/{orderId:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<OrderDetailsResponse>> GetPublic(Guid orderId, [FromQuery] string token)
    {
        var order = await _orders.GetOrderPublicAsync(orderId, token);
        if (order is null) return NotFound();
        return Ok(order);
    }

    // POST /api/orders/checkout  (guest allowed)
    [HttpPost("checkout")]
    [AllowAnonymous]
    public async Task<ActionResult<OrderDetailsResponse>> Checkout([FromBody] CheckoutOrderRequest request)
    {
        if (!TryGetCartIdFromCookie(out var cartId))
            return NotFound(new { message = "Cart cookie not found." });

        try
        {
            var userId = GetCurrentUserIdOrNull(); // null => guest
            var created = await _orders.CheckoutAsync(cartId, userId, request);
            return CreatedAtAction(nameof(GetById), new { orderId = created.Id }, created);
        }
        catch (CartNotFoundException)
        {
            return NotFound(new { message = "Cart not found." });
        }
        catch (CartEmptyException)
        {
            return BadRequest(new { message = "Cart is empty." });
        }
        catch (VariantNotFoundException)
        {
            return NotFound(new { message = "Variant not found." });
        }
        catch (InactiveProductException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new ProblemDetails
            {
                Title = "Not enough stock",
                Detail = ex.Message,
                Status = StatusCodes.Status409Conflict,
                Extensions =
                {
                    ["variantId"] = ex.VariantId,
                    ["requested"] = ex.Requested,
                    ["available"] = ex.Available,
                    ["maxAdditional"] = ex.MaxAdditional
                }
            });
        }
    }

    // GET /api/orders/{id}  (only owner or admin)
    [HttpGet("{orderId:guid}")]
    [Authorize]
    public async Task<ActionResult<OrderDetailsResponse>> GetById(Guid orderId)
    {
        var raw = User.FindFirst("sub")?.Value;
        if (!Guid.TryParse(raw, out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole(AuthRoles.Admin);

        var order = await _orders.GetOrderForUserAsync(orderId, userId, isAdmin);
        if (order is null) return NotFound();

        return Ok(order);
    }
}