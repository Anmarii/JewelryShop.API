using JewelryShop.API.Application.DTOs.Orders;

namespace JewelryShop.API.Application.Services.Orders;

public interface IOrderService
{
    Task<OrderDetailsResponse> CheckoutAsync(Guid? userId, Guid? cartIdFromCookie, CheckoutOrderRequest request);
    Task<OrderDetailsResponse?> GetOrderForUserAsync(Guid orderId, Guid userId, bool isAdmin);
    Task<OrderDetailsResponse?> GetOrderPublicAsync(Guid orderId, string token);
}