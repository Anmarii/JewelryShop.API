using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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

    private Guid? GetCartIdFromCookieOrNull(Guid? userId)
    {
        if (Request.Cookies.TryGetValue(CartCookieName, out var raw) && Guid.TryParse(raw, out var directCartId))
            return directCartId;
        if (userId.HasValue)
        {
            var userScopedCookieName = $"{CartCookieName}_{userId.Value:N}";
            if (Request.Cookies.TryGetValue(userScopedCookieName, out var scopedRaw) && Guid.TryParse(scopedRaw, out var scopedCartId))
                return scopedCartId;
        }

        foreach (var cookie in Request.Cookies)
        {
            if (!cookie.Key.StartsWith($"{CartCookieName}_", StringComparison.OrdinalIgnoreCase))
                continue;

            if (Guid.TryParse(cookie.Value, out var fallbackCartId))
                return fallbackCartId;
        }

        return null;
    }

    private void DeleteCartCookie()
    {
        Response.Cookies.Delete(CartCookieName, new CookieOptions
        {
            Path = "/",
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax
        });
    }

    [HttpGet("public/{orderId:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<OrderDetailsResponse>> GetPublic(Guid orderId, [FromQuery] string token)
    {
        var order = await _orders.GetOrderPublicAsync(orderId, token);
        if (order is null)
            return NotFound();

        return Ok(order);
    }

    // POST /api/orders/checkout
    [HttpPost("checkout")]
    [AllowAnonymous]
    public async Task<ActionResult<OrderDetailsResponse>> Checkout([FromBody] CheckoutOrderRequest request)
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId);

        try
        {
            var created = await _orders.CheckoutAsync(userId, cartIdFromCookie, request);
            DeleteCartCookie();
            return Ok(created);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (CartNotFoundException)
        {
            DeleteCartCookie();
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

    // GET /api/orders/{orderId}
    [HttpGet("{orderId:guid}")]
    [Authorize]
    public async Task<ActionResult<OrderDetailsResponse>> GetById(Guid orderId)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var isAdmin = User.IsInRole(AuthRoles.Admin);

        var order = await _orders.GetOrderForUserAsync(orderId, userId.Value, isAdmin);
        if (order is null)
            return NotFound();

        return Ok(order);
    }
}