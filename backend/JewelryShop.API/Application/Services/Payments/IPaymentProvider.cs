using JewelryShop.API.Application.DTOs.Payments;

namespace JewelryShop.API.Application.Services.Payments;

public interface IPaymentProvider
{
    string Name { get; }
    Task<StartPaymentResponse> StartAsync(StartPaymentRequest request);
    Task HandleWebhookAsync(string payload, IDictionary<string, string> headers);
}