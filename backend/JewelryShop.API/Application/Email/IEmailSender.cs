namespace JewelryShop.API.Application.Email;

public interface IEmailSender
{
    Task SendOrderConfirmationAsync(
        string toEmail,
        Guid orderId,
        string publicToken,
        CancellationToken ct = default);
}