using JewelryShop.API.Application.DTOs.Carts;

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
}
