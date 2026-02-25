using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts; // wyjątki koszyka + VariantNotFound itp.
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace JewelryShop.API.Application.Services.Orders;

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;

    // Ile minut trzymamy rezerwację na czas płatności (standard: 10–20 min)
    private const int ReservationMinutes = 15;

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

                if (variant.Product is null || !variant.Product.IsActive)
                    throw new InactiveProductException("Product is inactive.");

                var inventory = variant.InventoryItem;
                if (inventory is null)
                    throw new NotEnoughStockException(variant.Id, cartItem.Quantity, available: 0, currentInCart: 0);

                // ---- LICZENIE AVAILABLE Z UWZGLĘDNIENIEM AKTYWNYCH REZERWACJI ----
                var reserved = await GetActiveReservedQuantityAsync(variant.Id, now);
                var available = inventory.Quantity - reserved;

                if (available <= 0 || cartItem.Quantity > available)
                {
                    throw new NotEnoughStockException(
                        variant.Id,
                        requested: cartItem.Quantity,
                        available: Math.Max(available, 0),
                        currentInCart: 0
                    );
                }

                // ---- SNAPSHOT CENY + POZYCJA ORDERU ----
                var unitPriceSnapshot = variant.Price;
                var lineTotal = unitPriceSnapshot * cartItem.Quantity;

                var orderItem = new OrderItem
                {
                    ProductVariantId = variant.Id,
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

                // ---- TU POWSTAJE REZERWACJA STOCKU NA CZAS PŁATNOŚCI ----
                var reservation = new OrderStockReservation
                {
                    // najbezpieczniej: podpinasz nawigacją (EF ustawi FK)
                    Order = order,
                    ProductVariantId = variant.Id,
                    Quantity = cartItem.Quantity,
                    Status = StockReservationStatus.Reserved,
                    ReservedUntil = DateTime.UtcNow.AddMinutes(ReservationMinutes),
                    CreatedAt = now,
                    UpdatedAt = null
                };

                order.StockReservations.Add(reservation);
            }

            order.TotalAmount = order.Items.Sum(i => i.LineTotalSnapshot);
            order.TotalQuantity = order.Items.Sum(i => i.Quantity);

            _db.Orders.Add(order);

            // ❗Nie usuwamy koszyka przy PendingPayment.
            // Klient może przerwać płatność i wrócić.
            // Ewentualnie możesz dodać flagę "Frozen" / "CheckedOutAt" na koszyku.
            // _db.Carts.Remove(cart);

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
                throw new OrderStatusChangeNotAllowedException(
                    order.Id,
                    order.Status.ToString(),
                    OrderStatus.Cancelled.ToString()
                );

            if (order.Status == OrderStatus.Cancelled)
            {
                await transaction.CommitAsync();
                return MapOrder(order);
            }

            // jeśli był Paid i już odjęłaś stock (w webhooku), to tu oddajesz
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

            // zwolnij rezerwacje (jeśli jeszcze były Reserved)
            foreach (var reservation in order.StockReservations
                         .Where(x => x.Status == StockReservationStatus.Reserved))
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

    private async Task<int> GetActiveReservedQuantityAsync(Guid variantId, DateTime now)
    {
        // Suma aktywnych rezerwacji, które jeszcze nie wygasły
        var reserved = await _db.OrderStockReservations
            .Where(r =>
                r.ProductVariantId == variantId &&
                r.Status == StockReservationStatus.Reserved &&
                r.ReservedUntil > now)
            .SumAsync(r => (int?)r.Quantity);

        return reserved ?? 0;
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

    private static string BuildVariantAttributesSnapshot(ProductVariant v)
    {
        var parts = new List<string>();

        if (!string.IsNullOrWhiteSpace(v.Size)) parts.Add($"Size: {v.Size}");
        if (!string.IsNullOrWhiteSpace(v.Material)) parts.Add($"Material: {v.Material}");
        if (!string.IsNullOrWhiteSpace(v.Color)) parts.Add($"Color: {v.Color}");

        return parts.Count == 0 ? "Default variant" : string.Join(" | ", parts);
    }
}