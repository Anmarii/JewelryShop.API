namespace JewelryShop.API.Application.DTOs.Payments;

public sealed class RefundPaymentRequest
{
    public required string ProviderPaymentId { get; init; } // np. PaymentIntentId (pi_...)
    public required string Currency { get; init; }          // np. "EUR"
    public required decimal Amount { get; init; }           // kwota w walucie
    public string? Reason { get; init; }                    // np. requested_by_customer
    public Dictionary<string, string>? Metadata { get; init; }
}