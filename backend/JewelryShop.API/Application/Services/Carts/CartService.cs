using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Application.Services.Carts;

public sealed class CartService : ICartService
{
    private readonly AppDbContext _db;

    public CartService(AppDbContext db)
    {
        _db = db;
    }

    // =========================
    // Public API
    // =========================

    public async Task<CartResponse> CreateCartAsync()
    {
        var cart = new Cart
        {
            Id = Guid.NewGuid(),
            CreatedAt = DateTime.UtcNow
        };

        _db.Carts.Add(cart);
        await _db.SaveChangesAsync();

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

        var cart = await LoadCartForWrite(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var variant = await LoadVariantForCartRules(request.ProductVariantId);
        if (variant is null)
            throw new VariantNotFoundException(request.ProductVariantId);

        EnsureProductActive(variant);

        // stock rule: current in cart + add <= stock
        EnsureStockForAdd(variant, cart, request.ProductVariantId, request.Quantity);

        var existingItem = cart.Items.FirstOrDefault(i => i.ProductVariantId == request.ProductVariantId);

        if (existingItem is null)
        {
            var newItem = new CartItem
            {
                Id = Guid.NewGuid(),
                CartId = cart.Id,
                ProductVariantId = request.ProductVariantId,
                Quantity = request.Quantity,
                UnitPrice = 0m,
                CreatedAt = DateTime.UtcNow
            };

            // KLUCZ: DbSet.Add => EF ma stan Added => będzie INSERT
            _db.CartItems.Add(newItem);

            // opcjonalnie, dla spójności obiektowej
            cart.Items.Add(newItem);
        }
        else
        {
            existingItem.Quantity += request.Quantity;
            existingItem.UpdatedAt = DateTime.UtcNow;
        }

        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var fresh = await LoadCartForRead(cartId);
        if (fresh is null)
            throw new CartNotFoundException(cartId);

        return MapCart(fresh);
    }

    public async Task<CartResponse> UpdateItemQuantityAsync(Guid cartId, Guid productVariantId, UpdateCartItemQuantityRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        var cart = await LoadCartForWrite(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        var variant = await LoadVariantForCartRules(productVariantId);
        if (variant is null)
            throw new VariantNotFoundException(productVariantId);

        EnsureProductActive(variant);

        // stock rule: exact quantity <= stock
        EnsureStockForExactQuantity(variant, request.Quantity);

        item.Quantity = request.Quantity;
        item.UpdatedAt = DateTime.UtcNow;
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var fresh = await LoadCartForRead(cartId);
        if (fresh is null)
            throw new CartNotFoundException(cartId);

        return MapCart(fresh);
    }

    public async Task<CartResponse> RemoveItemAsync(Guid cartId, Guid productVariantId)
    {
        var cart = await LoadCartForWrite(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        cart.Items.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var fresh = await LoadCartForRead(cartId);
        if (fresh is null)
            throw new CartNotFoundException(cartId);

        return MapCart(fresh);
    }

    public async Task DeleteCartAsync(Guid cartId)
    {
        var cart = await _db.Carts.FirstOrDefaultAsync(c => c.Id == cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        _db.Carts.Remove(cart);
        await _db.SaveChangesAsync();
    }

    // =========================
    // Queries
    // =========================

    private async Task<Cart?> LoadCartForRead(Guid cartId)
    {
        return await _db.Carts
            .AsNoTracking()
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                        .ThenInclude(p => p.Images)
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(c => c.Id == cartId);
    }

    private async Task<Cart?> LoadCartForWrite(Guid cartId)
    {
        // tracking ON, bo modyfikujemy
        return await _db.Carts
            .Include(c => c.Items)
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

    // =========================
    // Business rules
    // =========================

    private static void EnsureProductActive(ProductVariant variant)
    {
        if (variant.Product is null || !variant.Product.IsActive)
            throw new InactiveProductException("Product is inactive.");
    }

    private static int GetStock(ProductVariant variant)
        => variant.InventoryItem?.Quantity ?? 0;

    private static void EnsureStockForExactQuantity(ProductVariant variant, int requestedQuantity)
    {
        var stock = GetStock(variant);
        if (requestedQuantity > stock)
            throw new NotEnoughStockException("Not enough stock.", stock);
    }

    private static void EnsureStockForAdd(ProductVariant variant, Cart cart, Guid variantId, int addQuantity)
    {
        var stock = GetStock(variant);
        var current = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId)?.Quantity ?? 0;
        var target = current + addQuantity;

        if (target > stock)
            throw new NotEnoughStockException("Not enough stock.", stock);
    }

    // =========================
    // Mapping
    // =========================

    private static CartResponse MapCart(Cart cart)
    {
        var items = new List<CartItemResponse>();

        foreach (var item in cart.Items.OrderBy(i => i.CreatedAt))
        {
            var variant = item.ProductVariant;
            var product = variant?.Product;

            var unitPrice = variant?.Price ?? 0m;
            var available = variant?.InventoryItem?.Quantity ?? 0;

            var mainImageUrl = product?.Images?
                .OrderBy(i => i.SortOrder)
                .FirstOrDefault(i => i.IsMain)?.Url
                ?? product?.Images?.OrderBy(i => i.SortOrder).FirstOrDefault()?.Url;

            var lineTotal = unitPrice * item.Quantity;

            items.Add(new CartItemResponse
            {
                ProductVariantId = item.ProductVariantId,

                ProductName = product?.Name,
                ProductSlug = product?.Slug,
                MainImageUrl = mainImageUrl,

                SkuSnapshot = variant?.Sku,

                Quantity = item.Quantity,
                AvailableQuantity = available,
                IsActive = product?.IsActive ?? false,

                UnitPriceSnapshot = unitPrice,
                LineTotalSnapshot = lineTotal
            });
        }

        var total = items.Sum(i => i.LineTotalSnapshot);
        var totalQty = items.Sum(i => i.Quantity);

        return new CartResponse
        {
            Id = cart.Id,
            Items = items,
            Total = total,
            TotalQuantity = totalQty
        };
    }

}
