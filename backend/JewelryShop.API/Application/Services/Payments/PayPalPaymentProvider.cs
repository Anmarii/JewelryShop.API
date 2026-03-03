using JewelryShop.API.Application.DTOs.Payments;

namespace JewelryShop.API.Application.Services.Payments;

public class PayPalPaymentProvider : IPaymentProvider
{
    public string Name => "paypal";

    public Task<StartPaymentResponse> StartAsync(StartPaymentRequest request)
        => throw new NotImplementedException("PayPal provider not implemented yet.");

    public Task HandleWebhookAsync(string payload, IDictionary<string, string> headers)
        => Task.CompletedTask; // na razie stub
}
