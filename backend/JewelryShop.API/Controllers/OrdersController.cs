using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;


namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orders;
    private readonly ICartService _cartService;
    private readonly AppDbContext _db;

    public OrdersController(IOrderService orders,ICartService cartService ,AppDbContext db)
    {
        _orders = orders;
        _cartService = cartService;
        _db = db;
    }

    private const string CartCookieName = "cart_id";

    private Guid? GetCartIdFromCookieOrNull(Guid? userId)
    {
        if (userId.HasValue)
        {
            var userScopedCookieName = $"{CartCookieName}_{userId.Value:N}";
            if (Request.Cookies.TryGetValue(userScopedCookieName, out var scopedRaw) && Guid.TryParse(scopedRaw, out var scopedCartId))
                return scopedCartId;
        }

        if (Request.Cookies.TryGetValue(CartCookieName, out var raw) && Guid.TryParse(raw, out var directCartId))
            return directCartId;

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
        DeleteLegacyScopedCartCookies();
    }

    private void SetCartCookie(Guid cartId)
    {
        Response.Cookies.Append(
            CartCookieName,
            cartId.ToString(),
            new CookieOptions
            {
                HttpOnly = true,
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Expires = DateTimeOffset.UtcNow.AddDays(30),
                Path = "/"
            });
        DeleteLegacyScopedCartCookies();
    }

    private void DeleteLegacyScopedCartCookies()
    {
        foreach (var cookieName in Request.Cookies.Keys.Where(k =>
                     k.StartsWith($"{CartCookieName}_", StringComparison.OrdinalIgnoreCase)))
        {
            Response.Cookies.Delete(cookieName, new CookieOptions
            {
                Path = "/",
                HttpOnly = true,
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Lax
            });
        }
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

    [HttpGet("checkout-prefill")]
    [AllowAnonymous]
    public async Task<ActionResult<CheckoutPrefillResponse>> GetCheckoutPrefill()
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId);

        Order? order = null;
        Guid? resolvedCartId = null;

        if (cartIdFromCookie.HasValue)
        {
            try
            {
                var resolvedCart = await _cartService.ResolveCurrentCartEntityAsync(userId, cartIdFromCookie, createIfMissing: false);
                resolvedCartId = resolvedCart.Id;
            }
            catch (CartItemNotFoundException)
            {
                resolvedCartId = null;
            }
        }
        if (resolvedCartId.HasValue) 
        {
            order = await _db.Orders
                .AsNoTracking()
                .Where(o => o.CartId == resolvedCartId.Value && (userId.HasValue ? o.UserId==userId.Value : o.UserId == null))
                .OrderByDescending(o => o.CreatedAt)
                .FirstOrDefaultAsync();
        }
        var orderFromCurrentCart = order is not null;

        if (order is null && userId.HasValue)
        {
            order = await _db.Orders
                .AsNoTracking()
                .Where(o => o.UserId == userId.Value)
                .OrderByDescending(o => o.CreatedAt)
                .FirstOrDefaultAsync();
        }


        if (order is null || order.ShippingAddress is null || order.BillingAddress is null)
            return NoContent();

        return Ok(new CheckoutPrefillResponse
        {
            PendingOrderId = orderFromCurrentCart
             && order.Status == OrderStatus.Pending
             && order.PaymentStatus != PaymentStatus.Paid
             ? order.Id
             : null,
            CustomerEmail = order.CustomerEmail,
            CustomerName = order.CustomerName,
            ShippingMethodCode = order.ShippingMethodCode ?? string.Empty,
            ShippingAddress = new OrderAddressDto
            {
                FullName = order.ShippingAddress.FullName,
                Company = order.ShippingAddress.Company,
                Line1 = order.ShippingAddress.Line1,
                Line2 = order.ShippingAddress.Line2,
                PostalCode = order.ShippingAddress.PostalCode,
                City = order.ShippingAddress.City,
                Country = order.ShippingAddress.Country,
                Region = order.ShippingAddress.Region,
                Phone = order.ShippingAddress.Phone
            },
            BillingAddress = new OrderAddressDto
            {
                FullName = order.BillingAddress.FullName,
                Company = order.BillingAddress.Company,
                Line1 = order.BillingAddress.Line1,
                Line2 = order.BillingAddress.Line2,
                PostalCode = order.BillingAddress.PostalCode,
                City = order.BillingAddress.City,
                Country = order.BillingAddress.Country,
                Region = order.BillingAddress.Region,
                Phone = order.BillingAddress.Phone
            }
        });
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

    [HttpPost("public/{orderId:guid}/cancel")]
    [AllowAnonymous]
    public async Task<ActionResult> CancelPublic(Guid orderId, [FromQuery] string token)
    {
        var order = await _db.Orders.Include(o => o.StockReservations).FirstOrDefaultAsync(o => o.Id == orderId);
        if (order is null)
            return NotFound();

        if (string.IsNullOrWhiteSpace(token)
            || !string.Equals(order.PublicToken, token, StringComparison.Ordinal)
            || DateTime.UtcNow > order.PublicTokenExpiresAt)
            return NotFound();

        if (order.Status != OrderStatus.Pending || order.FulfillmentStatus >= FulfillmentStatus.Shipped)
            return BadRequest(new { message = "Order cannot be cancelled in current status." });

        var now = DateTime.UtcNow;
        order.Status = OrderStatus.Cancelled;
        order.PaymentStatus = PaymentStatus.Failed;
        order.UpdatedAt = now;

        foreach (var reservation in order.StockReservations.Where(r => r.Status == StockReservationStatus.Reserved))
        {
            reservation.Status = StockReservationStatus.Released;
            reservation.UpdatedAt = now;
        }

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("public/{orderId:guid}/restore-cart")]
    [AllowAnonymous]
    public async Task<ActionResult> RestoreCartFromOrder(Guid orderId, [FromQuery] string token)
    {
        var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == orderId);
        if (order is null)
            return NotFound();

        if (string.IsNullOrWhiteSpace(token)
            || !string.Equals(order.PublicToken, token, StringComparison.Ordinal)
            || DateTime.UtcNow > order.PublicTokenExpiresAt)
            return NotFound();

        var now = DateTime.UtcNow;
        var cart = new Cart
        {
            Id = Guid.NewGuid(),
            UserId = order.UserId,
            IsCheckedOut = false,
            CreatedAt = now
        };

        foreach (var item in order.Items)
        {
            cart.Items.Add(new CartItem
            {
                Id = Guid.NewGuid(),
                ProductVariantId = item.ProductVariantId,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPriceSnapshot,
                CreatedAt = now
            });
        }

        _db.Carts.Add(cart);
        order.CartId = cart.Id;
        order.UpdatedAt = now;
        await _db.SaveChangesAsync();
        SetCartCookie(cart.Id);
        return NoContent();
    }
}