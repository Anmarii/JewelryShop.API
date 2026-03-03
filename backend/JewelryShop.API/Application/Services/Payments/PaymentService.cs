using JewelryShop.API.Application.DTOs.Payments;
using JewelryShop.API.Entities;

namespace JewelryShop.API.Application.Services.Payments;

public interface IPaymentService
{
    Task<StartPaymentResponse> StartAsync(StartPaymentRequest request);
}

public class PaymentService : IPaymentService
{
    private readonly IPaymentProviderResolver _resolver;

    public PaymentService(IPaymentProviderResolver resolver)
    {
        _resolver = resolver;
    }

    public Task<StartPaymentResponse> StartAsync(StartPaymentRequest request)
    {
        var providerName = request.Provider switch
        {
            PaymentProvider.Stripe => "stripe",
            PaymentProvider.PayPal => "paypal",
            _ => throw new ArgumentOutOfRangeException()
        };

        var provider = _resolver.Resolve(providerName);
        return provider.StartAsync(request);
    }
}