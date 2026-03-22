using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.DTOs.Payments;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Payments;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.CookiePolicy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stripe.Tax;


namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/account/orders")]
[Authorize(Roles = AuthRoles.Customer + "," + AuthRoles.Admin)]
public class MyOrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IPaymentService _payments;
    private const string CartCookieName = "cart_id";

    public MyOrdersController(AppDbContext db, IPaymentService payments)
    {
        _db = db;
        _payments = payments;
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
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<MyOrderListItemResponse>>> Get([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;
        if (pageSize > 50) pageSize = 50;

        var query = _db.Orders.AsNoTracking()
            .Where(o => o.UserId == userId.Value)
            .OrderByDescending(o => o.CreatedAt);

        var total = await query.CountAsync();

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new MyOrderListItemResponse
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                Status = o.Status.ToString(),
                PaymentStatus = o.PaymentStatus.ToString(),
                FulfillmentStatus = o.FulfillmentStatus.ToString(),
                Currency = o.Currency,
                TotalAmount = o.TotalAmount,
                TotalQuantity = o.TotalQuantity,
                CreatedAt = o.CreatedAt,
                PaidAt = o.PaidAt,
                TrackingNumber = o.Shipments.OrderByDescending(s => s.CreatedAt).Select(s => s.TrackingNumber).FirstOrDefault(),
                TrackingUrl = o.Shipments.OrderByDescending(s => s.CreatedAt).Select(s => s.TrackingUrl).FirstOrDefault(),
                CanRetryPayment = o.Status == OrderStatus.Pending && o.PaymentStatus != PaymentStatus.Paid,
                CanCancel = o.Status == OrderStatus.Pending && o.FulfillmentStatus < FulfillmentStatus.Shipped
            })
            .ToListAsync();

        return Ok(new PagedResponse<MyOrderListItemResponse>
        {
            Page = page,
            PageSize = pageSize,
            TotalItems = total,
            Items = items
        });
    }

    [HttpPost("{orderId:guid}/retry-payment")]
    public async Task<ActionResult<StartPaymentResponse>> RetryPayment(Guid orderId, [FromBody] RetryOrderPaymentRequest request)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var order = await _db.Orders.AsNoTracking().FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId.Value);
        if (order is null) return NotFound();

        if (order.Status != OrderStatus.Pending)
            return BadRequest(new { message = "Order cannot be paid in current status." });

        if (order.PaymentStatus == PaymentStatus.Paid)
            return BadRequest(new { message = "Order is already paid." });

        try
        {
            var result = await _payments.StartAsync(new StartPaymentRequest
            {
                OrderId = orderId,
                Provider = request.Provider
            });

            return Ok(result);
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new
            {
                message = "Nie można ponowić płatności, ponieważ jeden z produktów nie jest już dostępny w wymaganej ilości.",
                variantId = ex.VariantId,
                requested = ex.Requested,
                available = ex.Available
            });
        }

    }

    [HttpPost("{orderId:guid}/cancel")]
    public async Task<ActionResult> Cancel(Guid orderId)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var order = await _db.Orders
            .Include(o => o.StockReservations)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId.Value);

        if (order is null) return NotFound();

        if (order.Status != OrderStatus.Pending)
            return BadRequest(new { message = "Order cannot be cancelled in current status." });

        if (order.FulfillmentStatus >= FulfillmentStatus.Shipped)
            return BadRequest(new { message = "Order cannot be cancelled after shipping." });

        var now = DateTime.UtcNow;

        if (order.Status != OrderStatus.Cancelled)
        {
            _db.OrderStatusHistory.Add(NewHistory(order.Id, nameof(Order.Status), order.Status.ToString(), OrderStatus.Cancelled.ToString(), "Cancelled by customer", userId.Value.ToString(), now));
            order.Status = OrderStatus.Cancelled;
        }

        if (order.PaymentStatus != PaymentStatus.Failed && order.PaymentStatus != PaymentStatus.Paid)
        {
            _db.OrderStatusHistory.Add(NewHistory(order.Id, nameof(Order.PaymentStatus), order.PaymentStatus.ToString(), PaymentStatus.Failed.ToString(), "Cancelled by customer", userId.Value.ToString(), now));
            order.PaymentStatus = PaymentStatus.Failed;
        }

        foreach (var reservation in order.StockReservations.Where(r => r.Status == StockReservationStatus.Reserved))
        {
            reservation.Status = StockReservationStatus.Released;
            reservation.UpdatedAt = now;
        }

        if (order.CartId.HasValue)
        {
            var cart = await _db.Carts
                .Include(c => c.Items)
                .FirstOrDefaultAsync(c => c.Id == order.CartId.Value);

            if (cart is not null)
            {
                if (cart.Items.Count > 0)
                {
                    _db.CartItems.RemoveRange(cart.Items);
                    cart.Items.Clear();
                }

                cart.IsCheckedOut = true;
                cart.UpdatedAt = now;
            }
        }

        order.UpdatedAt = now;
        await _db.SaveChangesAsync();

        return NoContent();
    }
    [HttpPost("{orderId:guid}/restore-cart")]
    public async Task<ActionResult> RestoreCart(Guid orderId)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);
        if (order is null) return NotFound();

        var now = DateTime.UtcNow;
        var cart = new Cart
        {
            Id = Guid.NewGuid(),
            UserId = userId.Value,
            IsCheckedOut = false,
            UpdatedAt = now,
        };
        foreach (var item in order.Items)
        {
            cart.Items.Add(new CartItem
            {
                Id = Guid.NewGuid(),
                ProductVariantId = item.ProductVariantId,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPriceSnapshot,
                CreatedAt = now,
                UpdatedAt = now
            });

        }

        _db.Carts.Add(cart);
        order.CartId = cart.Id;
        order.UpdatedAt = now;
        await _db.SaveChangesAsync();
        SetCartCookie(cart.Id);

        return NoContent();
    }
    private static OrderStatusHistory NewHistory(Guid orderId, string field, string? oldValue, string newValue, string? comment, string changedBy, DateTime now)
    {
        return new OrderStatusHistory
        {
            Id = Guid.NewGuid(),
            OrderId = orderId,
            Field = field,
            OldValue = oldValue,
            NewValue = newValue,
            Comment = comment,
            ChangedBy = changedBy,
            CreatedAt = now
        };
    }
}