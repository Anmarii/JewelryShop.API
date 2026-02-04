using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace JewelryShop.API.Application.Services.Orders;

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;

    public OrderService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<OrderDetailsResponse> CheckoutAsync(CheckoutOrderRequest request)
    {
        var now = DateTime.UtcNow;

        await using var transaction =
            await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        try
        {
            var cart = await _db.Carts
                .Include(c => c.Items)
                    .ThenInclude(i => i.ProductVariant)
                        .ThenInclude(v => v.Product)
                .Include(c => c.Items)
                    .ThenInclude(i => i.ProductVariant)
                        .ThenInclude(v => v.InventoryItem)
                .FirstOrDefaultAsync(c => c.Id == request.CartId);

            if (cart is null)
                throw new CartNotFoundException(request.CartId);

            if (cart.Items.Count == 0)
                throw new CartEmptyException(request.CartId);

            var order = new Order
            {
                Status = OrderStatus.Pending,
                Currency = "PLN",
                CartId = cart.Id,
                CreatedAt = now,
                UpdatedAt = null
            };

            foreach (var cartItem in cart.Items)
            {
                if (cartItem.Quantity <= 0)
                    throw new InvalidOperationException(
                        $"Invalid quantity: {cartItem.Quantity} for variant {cartItem.ProductVariantId}");

                var variant = cartItem.ProductVariant
                    ?? throw new VariantNotFoundException(cartItem.ProductVariantId);

                // active product validation
                if (variant.Product is null || !variant.Product.IsActive)
                    throw new InactiveProductException("Product is inactive.");

                // stock validation
                var inventory = variant.InventoryItem;
                var available = inventory?.Quantity ?? 0;

                if (available <= 0)
                    throw new NotEnoughStockException("Not enough stock. Available: 0.", 0);

                if (cartItem.Quantity > available)
                    throw new NotEnoughStockException($"Not enough stock. Available: {available}.", available);

                // price snapshot at checkout moment
                var unitPriceSnapshot = variant.Price;
                var lineTotal = unitPriceSnapshot * cartItem.Quantity;

                var orderItem = new OrderItem
                {
                    ProductVariantId = variant.Id,

                    // Jeśli masz te pola w OrderItem, zostaw. Jeśli nie masz – usuń 2 linie poniżej:
                    // ProductNameSnapshot = variant.Product.Name,
                    // VariantAttributesSnapshot = BuildVariantAttributesSnapshot(variant),

                    SkuSnapshot = variant.Sku,
                    Quantity = cartItem.Quantity,
                    UnitPriceSnapshot = unitPriceSnapshot,
                    LineTotalSnapshot = lineTotal,
                    CreatedAt = now,
                    UpdatedAt = null
                };

                order.Items.Add(orderItem);

                // decrement stock (InventoryItem jest tracked dzięki Include)
                inventory!.Quantity -= cartItem.Quantity;
            }

            order.TotalAmount = order.Items.Sum(i => i.LineTotalSnapshot);
            order.TotalQuantity = order.Items.Sum(i => i.Quantity);

            _db.Orders.Add(order);

            // Najprostsze: usuwamy koszyk po checkout (tak jak masz)
            _db.Carts.Remove(cart);

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();

            var created = await LoadOrderAsync(order.Id);
            return MapOrder(created!);
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<OrderDetailsResponse?> GetOrderAsync(Guid orderId)
    {
        var order = await LoadOrderAsync(orderId);
        return order is null ? null : MapOrder(order);
    }

    public async Task<PagedResponse<OrderListItemResponse>> GetOrdersAsync(int page, int pageSize)
    {
        page = page < 1 ? 1 : page;
        pageSize = pageSize < 1 ? 10 : pageSize;

        var query = _db.Orders.AsNoTracking();

        var totalItems = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);

        var items = await query
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new OrderListItemResponse
            {
                Id = o.Id,
                Status = o.Status.ToString(),
                Currency = o.Currency,
                TotalAmount = o.TotalAmount,
                TotalQuantity = o.TotalQuantity,
                CreatedAt = o.CreatedAt
            })
            .ToListAsync();

        return new PagedResponse<OrderListItemResponse>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalItems = totalItems,
        };
    }

    // -----------------------
    // Helpers
    // -----------------------

    private async Task<Order?> LoadOrderAsync(Guid orderId)
    {
        return await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
                .ThenInclude(i => i.ProductVariant)
            .FirstOrDefaultAsync(o => o.Id == orderId);
    }

    private static OrderDetailsResponse MapOrder(Order order)
    {
        // Zakładam, że masz DTO OrderItemResponse i OrderDetailsResponse.
        // Jeśli u Ciebie nazywają się inaczej, podmień nazwy w 2 miejscach.

        var items = order.Items
            .OrderBy(i => i.CreatedAt)
            .Select(i => new OrderItemResponse
            {
                ProductVariantId = i.ProductVariantId,
                SkuSnapshot = i.SkuSnapshot,
                Quantity = i.Quantity,
                UnitPriceSnapshot = i.UnitPriceSnapshot,
                LineTotalSnapshot = i.LineTotalSnapshot
            })
            .ToList();

        return new OrderDetailsResponse
        {
            Id = order.Id,
            Status = order.Status.ToString(),
            Currency = order.Currency,
            TotalAmount = order.TotalAmount,
            TotalQuantity = order.TotalQuantity,
            CreatedAt = order.CreatedAt,
            Items = items
        };
    }

    // Jeśli masz pola Size/Material/Color w ProductVariant i dodałaś VariantAttributesSnapshot:
    private static string BuildVariantAttributesSnapshot(ProductVariant v)
    {
        var parts = new List<string>();

        if (!string.IsNullOrWhiteSpace(v.Size)) parts.Add($"Size: {v.Size}");
        if (!string.IsNullOrWhiteSpace(v.Material)) parts.Add($"Material: {v.Material}");
        if (!string.IsNullOrWhiteSpace(v.Color)) parts.Add($"Color: {v.Color}");

        return parts.Count == 0 ? "Default variant" : string.Join(" | ", parts);
    }
}
