using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Entities;

namespace JewelryShop.API.Application.Services.Carts;

public interface ICartService
{
    Task<CartResponse> CreateCartAsync();
    Task<CartResponse> GetCartAsync(Guid cartId);
    Task<CartResponse> AddItemAsync(Guid cartId, AddCartItemRequest request);
    Task<CartResponse> UpdateItemQuantityAsync(Guid cartId, Guid productVariantId, UpdateCartItemQuantityRequest request);
    Task<CartResponse> RemoveItemAsync(Guid cartId, Guid productVariantId);
    Task DeleteCartAsync(Guid cartId);
    Task<ValidateCartResponse> ValidateCartAsync(Guid cartId);

    // nowe
    Task<CartResponse> GetCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie);
    Task<CartResponse> AddItemToCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie, AddCartItemRequest request);
    Task<CartResponse> UpdateCurrentItemQuantityAsync(Guid? userId, Guid? cartIdFromCookie, Guid productVariantId, UpdateCartItemQuantityRequest request);
    Task<CartResponse> RemoveCurrentItemAsync(Guid? userId, Guid? cartIdFromCookie, Guid productVariantId);
    Task<ValidateCartResponse> ValidateCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie);
    Task DeleteCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie);

    // bardzo ważne dla checkout
    Task<Cart> ResolveCurrentCartEntityAsync(Guid? userId, Guid? cartIdFromCookie, bool createIfMissing);
}