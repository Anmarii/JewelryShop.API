using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace JewelryShop.API.Application.Email;

public sealed class SmtpEmailSender : IEmailSender
{
    private readonly EmailOptions _opt;
    private readonly IConfiguration _cfg;

    public SmtpEmailSender(IOptions<EmailOptions> opt, IConfiguration cfg)
    {
        _opt = opt.Value;
        _cfg = cfg;
    }

    public async Task SendOrderConfirmationAsync(string toEmail, Guid orderId, string publicToken, CancellationToken ct = default)
    {
        // u Ciebie link wygląda tak:
        // http://localhost:3000/orders/{orderId}?token=...
        var frontendBaseUrl = _cfg["Payments:FrontendBaseUrl"] ?? "http://localhost:3000";
        var orderUrl = $"{frontendBaseUrl}/orders/{orderId}?token={publicToken}";

        var setPasswordUrl =
            $"{frontendBaseUrl}/set-password?email={Uri.EscapeDataString(toEmail)}&orderId={orderId}&token={Uri.EscapeDataString(publicToken)}"; 

        var msg = new MimeMessage();
        msg.From.Add(new MailboxAddress(_opt.FromName, _opt.FromEmail));
        msg.To.Add(MailboxAddress.Parse(toEmail));
        msg.Subject = $"Potwierdzenie zamówienia {orderId}";

        msg.Body = new TextPart("plain")
        {
            Text =
$@"Dziękujemy! Twoje zamówienie zostało opłacone.

Podsumowanie zamówienia:
{orderUrl}
Ustaw hasło i śledź zamówienie w strefie klienta:
{setPasswordUrl}

Jeśli to nie Ty, skontaktuj się z nami."
        };

        using var smtp = new SmtpClient();

        // MailHog: brak TLS
        await smtp.ConnectAsync(_opt.SmtpHost, _opt.SmtpPort, SecureSocketOptions.None, ct);

        if (!string.IsNullOrWhiteSpace(_opt.User))
            await smtp.AuthenticateAsync(_opt.User, _opt.Password, ct);

        await smtp.SendAsync(msg, ct);
        await smtp.DisconnectAsync(true, ct);
    }
}
