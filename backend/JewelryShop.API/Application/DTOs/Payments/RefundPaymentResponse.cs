namespace JewelryShop.API.Application.DTOs.Payments;

public sealed class RefundPaymentResponse
{
    public required string RefundId { get; init; }          // np. re_...
    public required string ProviderPaymentId { get; init; } // pi_...
    public required string Status { get; init; }            // pending/succeeded/failed
    public required decimal Amount { get; init; }
    public required string Currency { get; init; }
}