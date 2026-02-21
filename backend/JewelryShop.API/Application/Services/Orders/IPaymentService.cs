using JewelryShop.API.Application.DTOs.Orders;

namespace JewelryShop.API.Application.Services.Orders;

public interface IPaymentService
{
    Task<CreateStripeCheckoutSessionResponse> CreateStripeCheckoutSessionAsync(CreateStripeCheckoutSessionRequest request);
    Task HandleStripeWebhookAsync(string payload, string? stripeSignature);
}
