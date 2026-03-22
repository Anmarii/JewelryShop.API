using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using JewelryShop.API.Utils;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/admin/orders")]
[Authorize(Roles = AuthRoles.Admin)]
public class AdminOrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminOrdersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<AdminOrderListItemResponse>>> GetList(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? paymentStatus = null,
        [FromQuery] string? fulfillmentStatus = null)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 20;
        if (pageSize > 100) pageSize = 100;

        var query = _db.Orders.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(paymentStatus) && Enum.TryParse<PaymentStatus>(paymentStatus, true, out var ps))
            query = query.Where(o => o.PaymentStatus == ps);

        if (!string.IsNullOrWhiteSpace(fulfillmentStatus) && Enum.TryParse<FulfillmentStatus>(fulfillmentStatus, true, out var fs))
            query = query.Where(o => o.FulfillmentStatus == fs);

        query = query.OrderByDescending(o => o.CreatedAt);

        var totalItems = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new AdminOrderListItemResponse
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
                CustomerEmail = o.CustomerEmail,
                CustomerName = o.CustomerName
            })
            .ToListAsync();

        return Ok(new PagedResponse<AdminOrderListItemResponse>
        {
            Page = page,
            PageSize = pageSize,
            TotalItems = totalItems,
            Items = items
        });
    }

    [HttpPatch("{orderId:guid}/status")]
    public async Task<ActionResult<OrderDetailsResponse>> UpdateStatus(Guid orderId, [FromBody] UpdateOrderStatusRequest request)
    {
        var order = await _db.Orders.Include(o => o.Items).Include(o => o.Shipments).FirstOrDefaultAsync(o => o.Id == orderId);
        if (order is null) return NotFound();

        var now = DateTime.UtcNow;
        var changedBy = User.Identity?.Name ?? User.GetUserId()?.ToString() ?? "admin";

        if (!string.IsNullOrWhiteSpace(request.OrderStatus) && Enum.TryParse<OrderStatus>(request.OrderStatus, true, out var orderStatus) && order.Status != orderStatus)
        {
            _db.OrderStatusHistory.Add(NewHistory(order.Id, nameof(Order.Status), order.Status.ToString(), orderStatus.ToString(), request.Comment, changedBy, now));
            order.Status = orderStatus;
        }

        if (!string.IsNullOrWhiteSpace(request.PaymentStatus) && Enum.TryParse<PaymentStatus>(request.PaymentStatus, true, out var paymentStatus) && order.PaymentStatus != paymentStatus)
        {
            _db.OrderStatusHistory.Add(NewHistory(order.Id, nameof(Order.PaymentStatus), order.PaymentStatus.ToString(), paymentStatus.ToString(), request.Comment, changedBy, now));
            order.PaymentStatus = paymentStatus;
            if (paymentStatus == PaymentStatus.Paid)
            {
                order.PaidAt = now;
                if (order.Status == OrderStatus.Pending) order.Status = OrderStatus.Confirmed;
                if (order.FulfillmentStatus == FulfillmentStatus.Unfulfilled) order.FulfillmentStatus = FulfillmentStatus.Processing;
            }
        }

        if (!string.IsNullOrWhiteSpace(request.FulfillmentStatus) && Enum.TryParse<FulfillmentStatus>(request.FulfillmentStatus, true, out var fulfillmentStatus) && order.FulfillmentStatus != fulfillmentStatus)
        {
            _db.OrderStatusHistory.Add(NewHistory(order.Id, nameof(Order.FulfillmentStatus), order.FulfillmentStatus.ToString(), fulfillmentStatus.ToString(), request.Comment, changedBy, now));
            order.FulfillmentStatus = fulfillmentStatus;
        }

        if (!string.IsNullOrWhiteSpace(request.Carrier) || !string.IsNullOrWhiteSpace(request.TrackingNumber) || !string.IsNullOrWhiteSpace(request.TrackingUrl))
        {
            var shipment = order.Shipments.OrderByDescending(s => s.CreatedAt).FirstOrDefault();
            if (shipment is null)
            {
                shipment = new Shipment
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    Carrier = request.Carrier ?? order.ShippingCarrier ?? "unknown",
                    TrackingNumber = request.TrackingNumber,
                    TrackingUrl = request.TrackingUrl,
                    Status = ShipmentStatus.Packed,
                    CreatedAt = now
                };
                _db.Shipments.Add(shipment);
            }
            else
            {
                if (!string.IsNullOrWhiteSpace(request.Carrier)) shipment.Carrier = request.Carrier;
                if (!string.IsNullOrWhiteSpace(request.TrackingNumber)) shipment.TrackingNumber = request.TrackingNumber;
                if (!string.IsNullOrWhiteSpace(request.TrackingUrl)) shipment.TrackingUrl = request.TrackingUrl;
                shipment.UpdatedAt = now;
            }

            if (order.FulfillmentStatus < FulfillmentStatus.ReadyToShip)
                order.FulfillmentStatus = FulfillmentStatus.ReadyToShip;

            _db.OrderStatusHistory.Add(NewHistory(order.Id, "Shipment", null, $"Tracking:{shipment.TrackingNumber}", request.Comment, changedBy, now));
        }

        if (order.FulfillmentStatus == FulfillmentStatus.Shipped)
        {
            var shipment = order.Shipments.OrderByDescending(s => s.CreatedAt).FirstOrDefault();
            if (shipment is null)
            {
                shipment = new Shipment
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    Carrier = order.ShippingCarrier ?? "unknown",
                    Status = ShipmentStatus.Shipped,
                    ShippedAt = now,
                    CreatedAt = now
                };
                _db.Shipments.Add(shipment);
            }
            else
            {
                shipment.Status = ShipmentStatus.Shipped;
                shipment.ShippedAt ??= now;
                shipment.UpdatedAt = now;
            }
        }
        else if (order.FulfillmentStatus == FulfillmentStatus.Delivered)
        {
            var shipment = order.Shipments.OrderByDescending(s => s.CreatedAt).FirstOrDefault();
            if (shipment is null)
            {
                shipment = new Shipment
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    Carrier = order.ShippingCarrier ?? "unknown",
                    Status = ShipmentStatus.Delivered,
                    DeliveredAt = now,
                    CreatedAt = now
                };
                _db.Shipments.Add(shipment);
            }
            else
            {
                shipment.Status = ShipmentStatus.Delivered;
                shipment.DeliveredAt ??= now;
                shipment.UpdatedAt = now;
            }
        }
        order.UpdatedAt = now;
        await _db.SaveChangesAsync();

        var details = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Shipments)
            .Include(o => o.StatusHistory)
            .Where(o => o.Id == orderId)
            .Select(o => new OrderDetailsResponse
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                Status = o.Status.ToString(),
                PaymentStatus = o.PaymentStatus.ToString(),
                FulfillmentStatus = o.FulfillmentStatus.ToString(),
                Currency = o.Currency,
                SubtotalAmount = o.SubtotalAmount,
                ShippingAmount = o.ShippingAmount,
                DiscountAmount = o.DiscountAmount,
                TotalAmount = o.TotalAmount,
                TotalQuantity = o.TotalQuantity,
                CreatedAt = o.CreatedAt,
                PaidAt = o.PaidAt,
                CustomerEmail = o.CustomerEmail,
                CustomerName = o.CustomerName,
                ShippingMethodCode = o.ShippingMethodCode,
                ShippingMethodName = o.ShippingMethodName,
                ShippingCarrier = o.ShippingCarrier,
                BillingAddress = new OrderAddressDto
                {
                    FullName = o.BillingAddress.FullName,
                    Company = o.BillingAddress.Company,
                    Line1 = o.BillingAddress.Line1,
                    Line2 = o.BillingAddress.Line2,
                    PostalCode = o.BillingAddress.PostalCode,
                    City = o.BillingAddress.City,
                    Country = o.BillingAddress.Country,
                    Region = o.BillingAddress.Region,
                    Phone = o.BillingAddress.Phone
                },
                ShippingAddress = new OrderAddressDto
                {
                    FullName = o.ShippingAddress.FullName,
                    Company = o.ShippingAddress.Company,
                    Line1 = o.ShippingAddress.Line1,
                    Line2 = o.ShippingAddress.Line2,
                    PostalCode = o.ShippingAddress.PostalCode,
                    City = o.ShippingAddress.City,
                    Country = o.ShippingAddress.Country,
                    Region = o.ShippingAddress.Region,
                    Phone = o.ShippingAddress.Phone
                },
                Shipments = o.Shipments.Select(s => new OrderShipmentResponse
                {
                    Id = s.Id,
                    Carrier = s.Carrier,
                    ServiceCode = s.ServiceCode,
                    TrackingNumber = s.TrackingNumber,
                    TrackingUrl = s.TrackingUrl,
                    Status = s.Status.ToString(),
                    ShippedAt = s.ShippedAt,
                    DeliveredAt = s.DeliveredAt
                }).ToList(),
                History = o.StatusHistory.OrderByDescending(h => h.CreatedAt).Select(h => new OrderStatusHistoryResponse
                {
                    Id = h.Id,
                    Field = h.Field,
                    OldValue = h.OldValue,
                    NewValue = h.NewValue,
                    Comment = h.Comment,
                    ChangedBy = h.ChangedBy,
                    CreatedAt = h.CreatedAt
                }).ToList(),
                Items = o.Items.Select(i => new OrderItemResponse
                {
                    Id = i.Id,
                    ProductVariantId = i.ProductVariantId,
                    Quantity = i.Quantity,
                    UnitPriceSnapshot = i.UnitPriceSnapshot,
                    LineTotalSnapshot = i.LineTotalSnapshot,
                    ProductNameSnapshot = i.ProductNameSnapshot,
                    SkuSnapshot = i.SkuSnapshot,
                    VariantAttributesSnapshot = i.VariantAttributesSnapshot,
                    ProductSlug = i.ProductVariant.Product.Slug,
                    MainImageUrl = i.ProductVariant.Product.Images
                        .OrderBy(img => img.IsMain ? 0 : 1)
                        .ThenBy(img => img.SortOrder)
                        .Select(img => img.Url)
                        .FirstOrDefault()
                }).ToList()
            })
            .FirstAsync();

        return Ok(details);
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