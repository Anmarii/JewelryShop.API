namespace JewelryShop.API.Application.Email;

public interface IEmailSender
{
    Task SendOrderPendingPaymentAsync(
        string toEmail,
        Guid orderId,
        string publicToken,
        CancellationToken ct = default);

    Task SendOrderConfirmationAsync(
        string toEmail,
        Guid orderId,
        string publicToken,
        CancellationToken ct = default);

    Task SendRefundSucceededAsync(
        string toEmail,
        Guid orderId,
        Guid returnRequestId,
        decimal amount,
        string currency,
        CancellationToken ct = default);
}