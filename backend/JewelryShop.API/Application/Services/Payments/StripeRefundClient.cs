using JewelryShop.API.Application.DTOs.Payments;
using Stripe;
using Stripe.Checkout;

namespace JewelryShop.API.Application.Services.Payments;

public sealed class StripeRefundClient : IStripeRefundClient
{
    public async Task<string?> TryGetPaymentIntentIdFromSessionAsync(string providerSessionId)
    {
        if (string.IsNullOrWhiteSpace(providerSessionId))
            return null;

        var service = new SessionService();
        var session = await service.GetAsync(providerSessionId);

        return session.PaymentIntentId;
    }

    public async Task<RefundPaymentResponse> RefundAsync(RefundPaymentRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ProviderPaymentId))
            throw new ArgumentException("ProviderPaymentId is required.");

        if (request.Amount <= 0)
            throw new ArgumentException("Refund amount must be greater than zero.");

        var metadata = request.Metadata is not null
            ? new Dictionary<string, string>(request.Metadata)
            : new Dictionary<string, string>();

        var service = new RefundService();

        var createOptions = new RefundCreateOptions
        {
            PaymentIntent = request.ProviderPaymentId,
            Amount = (long)Math.Round(request.Amount * 100m, MidpointRounding.AwayFromZero),
            Reason = request.Reason switch
            {
                "fraudulent" => "fraudulent",
                "duplicate" => "duplicate",
                _ => "requested_by_customer"
            },
            Metadata = metadata
        };

        var refund = await service.CreateAsync(createOptions);

        return new RefundPaymentResponse
        {
            RefundId = refund.Id,
            ProviderPaymentId = request.ProviderPaymentId,
            Status = refund.Status ?? "unknown",
            Amount = Convert.ToDecimal(refund.Amount) / 100m,
            Currency = (refund.Currency ?? request.Currency ?? "EUR").ToUpperInvariant()
        };
    }
}