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

    public async Task<CartResponse?> GetCartAsync(Guid cartId)
    {
        var cart = await _db.Carts
            .AsNoTracking()
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
            return null;

        return MapCart(cart);
    }

    public async Task<CartResponse?> AddItemAsync(Guid cartId, AddCartItemRequest request)
    {
        var variant = await _db.ProductVariants
            .AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == request.ProductVariantId);

        if (variant is null)
            return null;

        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
        {
            cart = new Cart
            {
                Id = cartId,
                CreatedAt = DateTime.UtcNow
            };
            _db.Carts.Add(cart);
        }

        var existingItem = cart.Items.FirstOrDefault(i => i.ProductVariantId == request.ProductVariantId);
        if (existingItem is null)
        {
            cart.Items.Add(new CartItem
            {
                ProductVariantId = request.ProductVariantId,
                Quantity = request.Quantity,
                UnitPrice = variant.Price,
                CreatedAt = DateTime.UtcNow
            });
        }
        else
        {
            existingItem.Quantity += request.Quantity;
            existingItem.UnitPrice = variant.Price;
            existingItem.UpdatedAt = DateTime.UtcNow;
        }

        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return await GetCartAsync(cart.Id);
    }

    public async Task<CartResponse?> UpdateItemQuantityAsync(Guid cartId, Guid productVariantId, UpdateCartItemQuantityRequest request)
    {
        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
            return null;

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            return null;

        item.Quantity = request.Quantity;
        item.UpdatedAt = DateTime.UtcNow;
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return await GetCartAsync(cart.Id);
    }

    public async Task<CartResponse?> RemoveItemAsync(Guid cartId, Guid productVariantId)
    {
        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId);

        if (cart is null)
            return null;

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            return null;

        cart.Items.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return await GetCartAsync(cart.Id);
    }

    private static CartResponse MapCart(Cart cart)
    {
        var items = cart.Items
            .OrderBy(i => i.CreatedAt)
            .Select(i => new CartItemResponse
            {
                ProductVariantId = i.ProductVariantId,
                Sku = i.ProductVariant.Sku,
                Quantity = i.Quantity,
                UnitPrice = i.UnitPrice,
                LineTotal = i.UnitPrice * i.Quantity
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
