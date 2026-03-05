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

        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId);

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
        var email = (request.CustomerEmail ?? "").Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email))
            throw new ArgumentException("CustomerEmail is required.");

        var now = DateTime.UtcNow;



        var cart = await _db.Carts
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
            throw new CartNotFoundException(cartId);

        if (cart.Items.Count == 0)
            throw new CartEmptyException(cartId);

        // Walidacje + total
        decimal total = 0m;
        int qty = 0;

        foreach (var item in cart.Items)
        {
            if (item.ProductVariant is null)
                throw new VariantNotFoundException(item.ProductVariantId);

            // jeśli masz IsActive na produkcie/wariancie — tu sprawdź (u Ciebie był InactiveProductException)
            // if (!item.ProductVariant.Product.IsActive) throw new InactiveProductException(...);

            total += item.UnitPrice * item.Quantity;
            qty += item.Quantity;

            if (item.Quantity <= 0)
                throw new InvalidQuantityException($"Invalid quantity: {item.Quantity}");
        }

        // Utwórz Order
        var order = new Order
        {
            Id = Guid.NewGuid(),
            Status = OrderStatus.PendingPayment,
            Currency = "EUR",
            TotalAmount = total,
            TotalQuantity = qty,
            CartId = cart.Id,

            UserId = userId, // ✅ null => guest

            CustomerEmail = email,
            CustomerName = string.IsNullOrWhiteSpace(request.CustomerName) ? null : request.CustomerName.Trim(),

            CreatedAt = now,
            UpdatedAt = null
        };

        order.PublicToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)); // 32 hex chars
        order.PublicTokenExpiresAt = DateTime.UtcNow.AddDays(14); 

        _db.Orders.Add(order);

        // Items snapshot (na bazie CartItem)
        foreach (var ci in cart.Items)
        {
            var v = ci.ProductVariant!;
            _db.OrderItems.Add(new OrderItem
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                ProductVariantId = ci.ProductVariantId,
                Quantity = ci.Quantity,

                // Snapshoty (dopasuj nazwy do Twojej encji OrderItem!)
                UnitPriceSnapshot = ci.UnitPrice,
                LineTotalSnapshot = ci.UnitPrice * ci.Quantity,
                SkuSnapshot = v.Sku,
                ProductNameSnapshot = "(TODO: product name snapshot)", // jeśli masz dostęp do Product->Name, wstaw realnie
                VariantAttributesSnapshot = $"{v.Size} {v.Material} {v.Color}".Trim(),

                CreatedAt = now
            });

            // Rezerwacje (jeśli robisz je na checkout)
            _db.OrderStockReservations.Add(new OrderStockReservation
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                ProductVariantId = ci.ProductVariantId,
                Quantity = ci.Quantity,
                Status = StockReservationStatus.Reserved,
                ReservedUntil = now.AddMinutes(15), // lub jak masz w logice
                CreatedAt = now
            });
        }

        await _db.SaveChangesAsync();

        return await MapOrderDetailsAsync(order.Id);
    }

    public async Task<OrderDetailsResponse?> GetOrderForUserAsync(Guid orderId, Guid userId, bool isAdmin)
    {
        // Admin widzi wszystko, user tylko swoje
        IQueryable<Order> q = _db.Orders.AsNoTracking()
            .Include(o => o.Items);

        q = isAdmin
            ? q.Where(o => o.Id == orderId)
            : q.Where(o => o.Id == orderId && o.UserId == userId);

        var order = await q.FirstOrDefaultAsync();
        if (order is null) return null;

        return new OrderDetailsResponse
        {
            Id = order.Id,
            Status = order.Status.ToString(),
            Currency = order.Currency,
            TotalAmount = order.TotalAmount,
            TotalQuantity = order.TotalQuantity,
            CreatedAt = order.CreatedAt,
            CustomerEmail = order.CustomerEmail,
            CustomerName = order.CustomerName,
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

    private async Task<OrderDetailsResponse> MapOrderDetailsAsync(Guid orderId)
    {
        // po SaveChanges: pobierz fresh + mapuj
        var order = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        if (order is null) throw new OrderNotFoundException(orderId);

        return new OrderDetailsResponse
        {
            Id = order.Id,
            Status = order.Status.ToString(),
            Currency = order.Currency,
            TotalAmount = order.TotalAmount,
            TotalQuantity = order.TotalQuantity,
            CreatedAt = order.CreatedAt,
            CustomerEmail = order.CustomerEmail,
            CustomerName = order.CustomerName,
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

    private static OrderDetailsResponse MapOrder(Order order)
    {
        return new OrderDetailsResponse
        {
            Id = order.Id,
            Status = order.Status.ToString(),
            Currency = order.Currency,
            TotalAmount = order.TotalAmount,
            TotalQuantity = order.TotalQuantity,
            CreatedAt = order.CreatedAt,
            CustomerEmail = order.CustomerEmail,
            CustomerName = order.CustomerName,
            Items = order.Items.Select(i => new OrderItemResponse
            {
                ProductVariantId = i.ProductVariantId,
                SkuSnapshot = i.SkuSnapshot,
                Quantity = i.Quantity,
                UnitPriceSnapshot = i.UnitPriceSnapshot,
                LineTotalSnapshot = i.LineTotalSnapshot
            }).ToList()
        };
    }
}