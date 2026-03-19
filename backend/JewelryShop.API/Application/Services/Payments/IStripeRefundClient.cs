using JewelryShop.API.Application.DTOs.Payments;

namespace JewelryShop.API.Application.Services.Payments;

public interface IStripeRefundClient
{
    Task<string?> TryGetPaymentIntentIdFromSessionAsync(string providerSessionId);
    Task<RefundPaymentResponse> RefundAsync(RefundPaymentRequest request);
}
