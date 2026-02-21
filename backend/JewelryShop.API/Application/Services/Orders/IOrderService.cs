using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;

namespace JewelryShop.API.Application.Services.Orders;

public interface IOrderService
{
    Task<OrderDetailsResponse> CheckoutAsync(CheckoutOrderRequest request);
    Task<OrderDetailsResponse?> GetOrderAsync(Guid orderId);
    Task<PagedResponse<OrderListItemResponse>> GetOrdersAsync(int page, int pageSize);
    Task<OrderDetailsResponse> CancelOrderAsync(Guid orderId);
        }
