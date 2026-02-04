using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Application.Services.Carts;

public class CartService : ICartService
{
    private readonly AppDbContext _db;

    public CartService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<CartResponse> CreateCartAsync()
    {
        var cart = new Cart
        {
            Id = Guid.NewGuid(),
            CreatedAt = DateTime.UtcNow
        };

        _db.Carts.Add(cart);
        await _db.SaveChangesAsync();

        // nowy koszyk będzie pusty
        return new CartResponse
        {
            Id = cart.Id,
            Items = new List<CartItemResponse>(),
            Total = 0m,
            TotalQuantity = 0
        };
    }

    public async Task<CartResponse> GetCartAsync(Guid cartId)
    {
        var cart = await LoadCartForRead(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        return MapCart(cart);
    }

    public async Task<CartResponse> AddItemAsync(Guid cartId, AddCartItemRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
            throw new CartNotFoundException(cartId);

        var variant = await LoadVariantForCartRules(request.ProductVariantId);
        if (variant is null)
            throw new VariantNotFoundException(request.ProductVariantId);

        EnsureProductActive(variant);
        EnsureStockForTargetQuantity(variant, cart, request.ProductVariantId, request.Quantity, isAdd: true);

        var existingItem = cart.Items.FirstOrDefault(i => i.ProductVariantId == request.ProductVariantId);

        if (existingItem is null)
        {
            cart.Items.Add(new CartItem
            {
                ProductVariantId = request.ProductVariantId,
                Quantity = request.Quantity,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = null,

                // LIVE PRICE: nie zapisujemy UnitPrice jako źródło prawdy (może zostać w tabeli historycznie, ale nie używamy)
                UnitPrice = 0m
            });
        }
        else
        {
            existingItem.Quantity += request.Quantity;
            existingItem.UpdatedAt = DateTime.UtcNow;
        }

        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var refreshed = await LoadCartForRead(cartId);
        return MapCart(refreshed!);
    }

    public async Task<CartResponse> UpdateItemQuantityAsync(Guid cartId, Guid productVariantId, UpdateCartItemQuantityRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        var variant = await LoadVariantForCartRules(productVariantId);
        if (variant is null)
            throw new VariantNotFoundException(productVariantId);

        EnsureProductActive(variant);

        // tutaj target = request.Quantity
        EnsureStockForExactQuantity(variant, request.Quantity);

        item.Quantity = request.Quantity;
        item.UpdatedAt = DateTime.UtcNow;
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var refreshed = await LoadCartForRead(cartId);
        return MapCart(refreshed!);
    }

    public async Task<CartResponse?> RemoveItemAsync(Guid cartId, Guid productVariantId)
    {
        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        cart.Items.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;

        // 2.2 - jeśli koszyk pusty, usuwamy go z bazy
        if (cart.Items.Count == 0)
        {
            _db.Carts.Remove(cart);
            await _db.SaveChangesAsync();
            return null; // controller zwróci 204
        }

        await _db.SaveChangesAsync();

        var refreshed = await LoadCartForRead(cartId);
        return MapCart(refreshed!);
    }

    public async Task DeleteCartAsync(Guid cartId)
    {
        var cart = await _db.Carts.FirstOrDefaultAsync(c => c.Id == cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        _db.Carts.Remove(cart);
        await _db.SaveChangesAsync();
    }

    // ---------- Helpers ----------

    private async Task<Cart?> LoadCartForRead(Guid cartId)
    {
        return await _db.Carts
            .AsNoTracking()
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(c => c.Id == cartId);
    }

    private async Task<ProductVariant?> LoadVariantForCartRules(Guid variantId)
    {
        return await _db.ProductVariants
            .AsNoTracking()
            .Include(v => v.Product)
            .Include(v => v.InventoryItem)
            .FirstOrDefaultAsync(v => v.Id == variantId);
    }

    private static void EnsureProductActive(ProductVariant variant)
    {
        if (variant.Product is null)
            throw new InvalidOperationException("Variant has no product relation configured.");

        if (!variant.Product.IsActive)
            throw new InactiveProductException("Product is inactive.");
    }

    private static void EnsureStockForExactQuantity(ProductVariant variant, int requestedQty)
    {
        var available = variant.InventoryItem?.Quantity ?? 0;
        if (requestedQty > available)
            throw new NotEnoughStockException($"Not enough stock. Available: {available}.", available);
    }

    /// <summary>
    /// Dla AddItem: jeśli item istnieje, target = existingQty + addQty; jeśli nie, target = addQty.
    /// </summary>
    private static void EnsureStockForTargetQuantity(
        ProductVariant variant,
        Cart cart,
        Guid variantId,
        int deltaQty,
        bool isAdd)
    {
        var available = variant.InventoryItem?.Quantity ?? 0;

        var existingQty = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId)?.Quantity ?? 0;
        var targetQty = isAdd ? (existingQty + deltaQty) : deltaQty;

        if (targetQty > available)
            throw new NotEnoughStockException($"Not enough stock. Available: {available}.", available);
    }

    private static CartResponse MapCart(Cart cart)
    {
        // LIVE PRICE: bierzemy z ProductVariant.Price
        var items = cart.Items
            .OrderBy(i => i.CreatedAt)
            .Select(i =>
            {
                var price = i.ProductVariant?.Price ?? 0m;

                return new CartItemResponse
                {
                    ProductVariantId = i.ProductVariantId,
                    Sku = i.ProductVariant?.Sku,
                    Quantity = i.Quantity,
                    UnitPrice = price,
                    LineTotal = price * i.Quantity
                };
            })
            .ToList();

        return new CartResponse
        {
            Id = cart.Id,
            Items = items,
            Total = items.Sum(i => i.LineTotal),
            TotalQuantity = items.Sum(i => i.Quantity)
        };
    }
}
