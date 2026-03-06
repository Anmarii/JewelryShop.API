using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace JewelryShop.API.Application.Services.Orders;

public sealed class OrderService : IOrderService
{
    private readonly AppDbContext _db;

    public OrderService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<OrderDetailsResponse?> GetOrderPublicAsync(Guid orderId, string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;

        var order = await LoadOrderQuery().FirstOrDefaultAsync(o => o.Id == orderId);
        if (order is null) return null;

        if (!CryptographicOperations.FixedTimeEquals(
                System.Text.Encoding.UTF8.GetBytes(order.PublicToken),
                System.Text.Encoding.UTF8.GetBytes(token)))
            return null;

        if (DateTime.UtcNow > order.PublicTokenExpiresAt)
            return null;

        return MapOrder(order);
    }

    public async Task<OrderDetailsResponse> CheckoutAsync(Guid cartId, Guid? userId, CheckoutOrderRequest request)
    {
        var email = (request.CustomerEmail ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email)) throw new ArgumentException("CustomerEmail is required.");

        if (string.IsNullOrWhiteSpace(request.ShippingMethodCode))
            throw new ArgumentException("ShippingMethodCode is required.");

        var shippingMethod = await _db.ShippingMethods.AsNoTracking()
            .FirstOrDefaultAsync(x => x.Code == request.ShippingMethodCode && x.IsActive);
        if (shippingMethod is null)
            throw new ArgumentException("Invalid shipping method.");

        var now = DateTime.UtcNow;

        var cart = await _db.Carts
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null) throw new CartNotFoundException(cartId);
        if (cart.Items.Count == 0) throw new CartEmptyException(cartId);

        decimal subtotal = 0m;
        int qty = 0;

        foreach (var item in cart.Items)
        {
            if (item.ProductVariant is null) throw new VariantNotFoundException(item.ProductVariantId);
            if (item.Quantity <= 0) throw new InvalidQuantityException($"Invalid quantity: {item.Quantity}");

            subtotal += item.UnitPrice * item.Quantity;
            qty += item.Quantity;
        }

        var shippingAmount = shippingMethod.FreeShippingThreshold.HasValue && subtotal >= shippingMethod.FreeShippingThreshold.Value
            ? 0m
            : shippingMethod.Price;

        var order = new Order
        {
            Id = Guid.NewGuid(),
            OrderNumber = GenerateOrderNumber(now),
            Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Pending,
            FulfillmentStatus = FulfillmentStatus.Unfulfilled,
            Currency = "EUR",
            SubtotalAmount = subtotal,
            ShippingAmount = shippingAmount,
            DiscountAmount = 0m,
            TotalAmount = subtotal + shippingAmount,
            TotalQuantity = qty,
            CartId = cart.Id,
            UserId = userId,
            CustomerEmail = email,
            CustomerName = string.IsNullOrWhiteSpace(request.CustomerName) ? null : request.CustomerName.Trim(),
            ShippingMethodCode = shippingMethod.Code,
            ShippingMethodName = shippingMethod.Name,
            ShippingCarrier = shippingMethod.Carrier,
            BillingAddress = MapAddress(request.BillingAddress),
            ShippingAddress = MapAddress(request.ShippingAddress),
            PublicToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)),
            PublicTokenExpiresAt = DateTime.UtcNow.AddDays(14),
            CreatedAt = now,
            UpdatedAt = null
        };

        _db.Orders.Add(order);

        _db.OrderStatusHistory.Add(new OrderStatusHistory
        {
            Id = Guid.NewGuid(),
            OrderId = order.Id,
            Field = nameof(Order.Status),
            OldValue = null,
            NewValue = order.Status.ToString(),
            Comment = "Order created from checkout.",
            ChangedBy = "system",
            CreatedAt = now
        });

        foreach (var ci in cart.Items)
        {
            var v = ci.ProductVariant!;
            _db.OrderItems.Add(new OrderItem
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                ProductVariantId = ci.ProductVariantId,
                Quantity = ci.Quantity,
                UnitPriceSnapshot = ci.UnitPrice,
                LineTotalSnapshot = ci.UnitPrice * ci.Quantity,
                SkuSnapshot = v.Sku,
                ProductNameSnapshot = "(TODO: product name snapshot)",
                VariantAttributesSnapshot = $"{v.Size} {v.Material} {v.Color}".Trim(),
                CreatedAt = now
            });

            _db.OrderStockReservations.Add(new OrderStockReservation
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                ProductVariantId = ci.ProductVariantId,
                Quantity = ci.Quantity,
                Status = StockReservationStatus.Reserved,
                ReservedUntil = now.AddMinutes(15),
                CreatedAt = now
            });
        }

        await _db.SaveChangesAsync();
        return await MapOrderDetailsAsync(order.Id);
    }

    public async Task<OrderDetailsResponse?> GetOrderForUserAsync(Guid orderId, Guid userId, bool isAdmin)
    {
        var order = await LoadOrderQuery()
            .Where(o => o.Id == orderId && (isAdmin || o.UserId == userId))
            .FirstOrDefaultAsync();

        return order is null ? null : MapOrder(order);
    }

    private IQueryable<Order> LoadOrderQuery()
    {
        return _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Shipments)
            .Include(o => o.StatusHistory.OrderByDescending(h => h.CreatedAt));
    }

    private async Task<OrderDetailsResponse> MapOrderDetailsAsync(Guid orderId)
    {
        var order = await LoadOrderQuery().FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new OrderNotFoundException(orderId);

        return MapOrder(order);
    }

    private static OrderAddress MapAddress(OrderAddressDto dto)
    {
        return new OrderAddress
        {
            FullName = dto.FullName,
            Company = dto.Company,
            Line1 = dto.Line1,
            Line2 = dto.Line2,
            PostalCode = dto.PostalCode,
            City = dto.City,
            Country = dto.Country,
            Region = dto.Region,
            Phone = dto.Phone
        };
    }

    private static OrderAddressDto MapAddressDto(OrderAddress address)
    {
        return new OrderAddressDto
        {
            FullName = address.FullName,
            Company = address.Company,
            Line1 = address.Line1,
            Line2 = address.Line2,
            PostalCode = address.PostalCode,
            City = address.City,
            Country = address.Country,
            Region = address.Region,
            Phone = address.Phone
        };
    }

    private static string GenerateOrderNumber(DateTime now)
    {
        return $"JS-{now:yyyyMMdd}-{RandomNumberGenerator.GetInt32(100000, 999999)}";
    }

    private static OrderDetailsResponse MapOrder(Order order)
    {
        return new OrderDetailsResponse
        {
            Id = order.Id,
            OrderNumber = order.OrderNumber,
            Status = order.Status.ToString(),
            PaymentStatus = order.PaymentStatus.ToString(),
            FulfillmentStatus = order.FulfillmentStatus.ToString(),
            Currency = order.Currency,
            SubtotalAmount = order.SubtotalAmount,
            ShippingAmount = order.ShippingAmount,
            DiscountAmount = order.DiscountAmount,
            TotalAmount = order.TotalAmount,
            TotalQuantity = order.TotalQuantity,
            CreatedAt = order.CreatedAt,
            PaidAt = order.PaidAt,
            CustomerEmail = order.CustomerEmail,
            CustomerName = order.CustomerName,
            ShippingMethodCode = order.ShippingMethodCode,
            ShippingMethodName = order.ShippingMethodName,
            ShippingCarrier = order.ShippingCarrier,
            BillingAddress = MapAddressDto(order.BillingAddress),
            ShippingAddress = MapAddressDto(order.ShippingAddress),
            Shipments = order.Shipments.Select(s => new OrderShipmentResponse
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
            History = order.StatusHistory.OrderByDescending(h => h.CreatedAt).Select(h => new OrderStatusHistoryResponse
            {
                Id = h.Id,
                Field = h.Field,
                OldValue = h.OldValue,
                NewValue = h.NewValue,
                Comment = h.Comment,
                ChangedBy = h.ChangedBy,
                CreatedAt = h.CreatedAt
            }).ToList(),
            Items = order.Items.Select(i => new OrderItemResponse
            {
                Id = i.Id,
                ProductVariantId = i.ProductVariantId,
                Quantity = i.Quantity,
                UnitPriceSnapshot = i.UnitPriceSnapshot,
                LineTotalSnapshot = i.LineTotalSnapshot,
                ProductNameSnapshot = i.ProductNameSnapshot,
                SkuSnapshot = i.SkuSnapshot,
                VariantAttributesSnapshot = i.VariantAttributesSnapshot
            }).ToList()
        };
    }
}