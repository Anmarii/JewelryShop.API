using JewelryShop.API.Application.DTOs.Payments;


namespace JewelryShop.API.Application.Services.Payments;

public sealed class StripePaymentProvider : IPaymentProvider
{
    public string Name => "stripe";

    private readonly StripeCheckoutSessionStarter _checkoutSessionStarter;
    private readonly StripeWebhookProcessor _webhookProcessor;

    public StripePaymentProvider(
         StripeCheckoutSessionStarter checkoutSessionStarter,
         StripeWebhookProcessor webhookProcessor)
    {
        _checkoutSessionStarter = checkoutSessionStarter;
        _webhookProcessor = webhookProcessor;
    }

    public Task<StartPaymentResponse> StartAsync(StartPaymentRequest request)
        =>_checkoutSessionStarter.StartAsync(request);

    public Task HandleWebhookAsync( string payload, IDictionary<string, string> headers )
        =>_webhookProcessor.HandleAsync(payload, headers);
}