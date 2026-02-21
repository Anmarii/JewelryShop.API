using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts; // wyjątki koszyka + VariantNotFound itp. (jeśli tu trzymasz)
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
                Status = OrderStatus.PendingPayment,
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

                // product must exist and be active at checkout time
                if (variant.Product is null || !variant.Product.IsActive)
                    throw new InactiveProductException("Product is inactive.");

                // inventory must exist (u Ciebie 1:1); brak traktujemy jak 0
                var inventory = variant.InventoryItem;
                if (inventory is null)
                    throw new NotEnoughStockException(variant.Id, cartItem.Quantity, available: 0, currentInCart: 0);

                var available = inventory.Quantity;

                if (available <= 0 || cartItem.Quantity > available)
                    throw new NotEnoughStockException(variant.Id, cartItem.Quantity, available, currentInCart: 0);
                // price snapshot at checkout moment
                var unitPriceSnapshot = variant.Price;
                var lineTotal = unitPriceSnapshot * cartItem.Quantity;

                var orderItem = new OrderItem
                {
                    ProductVariantId = variant.Id,

                    // Jeśli masz w OrderItem takie pola, możesz je odkomentować:
                    // ProductNameSnapshot = variant.Product.Name,
                    // VariantAttributesSnapshot = BuildVariantAttributesSnapshot(variant),

                    ProductNameSnapshot = variant.Product.Name ?? "Unknown product",
                    VariantAttributesSnapshot = BuildVariantAttributesSnapshot(variant),
                    SkuSnapshot = variant.Sku ?? "N/A",
                    Quantity = cartItem.Quantity,
                    UnitPriceSnapshot = unitPriceSnapshot,
                    LineTotalSnapshot = lineTotal,
                    CreatedAt = now,
                    UpdatedAt = null
                };

                order.Items.Add(orderItem);

              
            }

            order.TotalAmount = order.Items.Sum(i => i.LineTotalSnapshot);
            order.TotalQuantity = order.Items.Sum(i => i.Quantity);

            _db.Orders.Add(order);

            // simplest approach: delete cart after successful checkout
            _db.Carts.Remove(cart);

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();

            return MapOrder(order);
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

    public async Task<OrderDetailsResponse> CancelOrderAsync(Guid orderId)
    {
        var now = DateTime.UtcNow;

        await using var transaction =
            await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        try
        {
            var order = await _db.Orders
                .Include(o => o.Items)
                    .ThenInclude(i => i.ProductVariant)
                        .ThenInclude(v => v.InventoryItem)
                .Include(o => o.StockReservations)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order is null)
                throw new OrderNotFoundException(orderId);

            if (order.Status is OrderStatus.Shipped or OrderStatus.Completed)
                throw new OrderStatusChangeNotAllowedException(order.Id, order.Status.ToString(), OrderStatus.Cancelled.ToString());

            if (order.Status == OrderStatus.Cancelled)
            {
                await transaction.CommitAsync();
                return MapOrder(order);
            }

            if (order.Status == OrderStatus.Paid)
            {
                foreach (var item in order.Items)
                {
                    var variant = item.ProductVariant ?? throw new VariantNotFoundException(item.ProductVariantId);
                    var inventory = variant.InventoryItem ?? throw new NotEnoughStockException(variant.Id, item.Quantity, 0, 0);
                    inventory.Quantity += item.Quantity;
                    inventory.UpdatedAt = now;
                }
            }

            foreach (var reservation in order.StockReservations.Where(x => x.Status == StockReservationStatus.Reserved))
            {
                reservation.Status = StockReservationStatus.Released;
                reservation.UpdatedAt = now;
            }

            order.Status = OrderStatus.Cancelled;
            order.UpdatedAt = now;

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();

            return MapOrder(order);
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }


    public async Task<PagedResponse<OrderListItemResponse>> GetOrdersAsync(int page, int pageSize)
    {
        page = page < 1 ? 1 : page;
        pageSize = pageSize < 1 ? 10 : pageSize;

        var query = _db.Orders.AsNoTracking();

        var totalItems = await query.CountAsync();
        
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
            TotalItems = totalItems
            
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

    // Jeśli masz w ProductVariant pola Size/Material/Color i trzymasz je w snapshot:
    private static string BuildVariantAttributesSnapshot(ProductVariant v)
    {
        var parts = new List<string>();

        if (!string.IsNullOrWhiteSpace(v.Size)) parts.Add($"Size: {v.Size}");
        if (!string.IsNullOrWhiteSpace(v.Material)) parts.Add($"Material: {v.Material}");
        if (!string.IsNullOrWhiteSpace(v.Color)) parts.Add($"Color: {v.Color}");

        return parts.Count == 0 ? "Default variant" : string.Join(" | ", parts);
    }
}