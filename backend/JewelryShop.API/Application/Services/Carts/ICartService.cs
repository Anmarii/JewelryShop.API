using JewelryShop.API.Application.DTOs.Carts;

namespace JewelryShop.API.Application.Services.Carts;

public interface ICartService
{
    Task<CartResponse> CreateCartAsync();
    Task<CartResponse> GetCartAsync(Guid cartId);
    Task<CartResponse> AddItemAsync(Guid cartId, AddCartItemRequest request);
    Task<CartResponse> UpdateItemQuantityAsync(Guid cartId, Guid productVariantId, UpdateCartItemQuantityRequest request);

    /// <summary>
    /// Zwraca null, jeśli po usunięciu pozycji koszyk stał się pusty i został skasowany (2.2).
    /// </summary>
    Task<CartResponse?> RemoveItemAsync(Guid cartId, Guid productVariantId);

    Task DeleteCartAsync(Guid cartId);
}
