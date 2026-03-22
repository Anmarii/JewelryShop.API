using System.Globalization;
using System.Net;
using System.Text;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MimeKit;

namespace JewelryShop.API.Application.Email;

public sealed class SmtpEmailSender : IEmailSender
{
    private readonly EmailOptions _opt;
    private readonly IConfiguration _cfg;
    private readonly AppDbContext _appDbContext;

    public SmtpEmailSender(IOptions<EmailOptions> opt, IConfiguration cfg, AppDbContext appDbContext)
    {
        _opt = opt.Value;
        _cfg = cfg;
        _appDbContext = appDbContext;
    }

    public async Task SendOrderConfirmationAsync(string toEmail, Guid orderId, string publicToken, CancellationToken ct = default)
    {
        var frontendBaseUrl = _cfg["Payments:FrontendBaseUrl"] ?? "http://localhost:3000";
        var orderUrl = $"{frontendBaseUrl}/orders/{orderId}?token={publicToken}";

        var setPasswordUrl =
            $"{frontendBaseUrl}/set-password?email={Uri.EscapeDataString(toEmail)}&orderId={orderId}&token={Uri.EscapeDataString(publicToken)}";

        var order = await _appDbContext.Orders
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == orderId, ct);

        var orderItems = await _appDbContext.OrderItems
            .AsNoTracking()
            .Where(i => i.OrderId == orderId)
            .Include(i => i.ProductVariant)
                .ThenInclude(v => v.Product)
                    .ThenInclude(p => p.Images)
            .ToListAsync(ct);

        var productIds = orderItems
            .Select(i => i.ProductVariant?.ProductId)
            .Where(id => id.HasValue)
            .Select(id => id!.Value)
            .Distinct()
            .ToList();

        var fallbackImageMap = await _appDbContext.ProductImages
            .AsNoTracking()
            .Where(img => productIds.Contains(img.ProductId))
            .OrderByDescending(img => img.IsMain)
            .ThenBy(img => img.SortOrder)
            .GroupBy(img => img.ProductId)
            .Select(g => new { ProductId = g.Key, Url = g.Select(x => x.Url).FirstOrDefault() })
            .ToDictionaryAsync(x => x.ProductId, x => x.Url, ct);

        var subjectRef = order?.OrderNumber ?? orderId.ToString();

        var msg = new MimeMessage();
        msg.From.Add(new MailboxAddress(_opt.FromName, _opt.FromEmail));
        msg.To.Add(MailboxAddress.Parse(toEmail));
        msg.Subject = $"Potwierdzenie zamówienia {subjectRef}";

        var plainText = BuildPlainTextBody(order, orderItems, orderUrl, setPasswordUrl);
        var htmlBody = BuildHtmlBody(order, orderItems, fallbackImageMap, frontendBaseUrl, orderUrl, setPasswordUrl);

        var builder = new BodyBuilder
        {
            TextBody = plainText,
            HtmlBody = htmlBody
        };

        msg.Body = builder.ToMessageBody();

        using var smtp = new SmtpClient();
        await smtp.ConnectAsync(_opt.SmtpHost, _opt.SmtpPort, SecureSocketOptions.None, ct);

        if (!string.IsNullOrWhiteSpace(_opt.User))
            await smtp.AuthenticateAsync(_opt.User, _opt.Password, ct);

        await smtp.SendAsync(msg, ct);
        await smtp.DisconnectAsync(true, ct);
    }

    public async Task SendOrderPendingPaymentAsync( string toEmail, Guid orderId, string publicToken, CancellationToken ct= default)
    {
        var frontendBaseUrl = _cfg["Payments:FrontendBaseUrl"] ?? "http://localhost:3000";
        var orderUrl = $"{frontendBaseUrl}/orders/{orderId}?token={publicToken}";
        var setPasswordUrl = $"{frontendBaseUrl}/set-password?email={Uri.EscapeDataString(toEmail)}&orderId=" +
            $"&token={Uri.EscapeDataString(publicToken)}";
        var msg = new MimeMessage();
        msg.From.Add(new MailboxAddress(_opt.FromName, _opt.FromEmail));
        msg.To.Add(MailboxAddress.Parse(toEmail));
        msg.Subject = $" Zamówienie oczekuje na płatność ({orderId}) ";
        msg.Body = new BodyBuilder
        {
            TextBody = " Twoje zamówienie zostało utworzone, ale płatność nie została jeszcze zakończona.\n\n"
            + $"Szczegóły zamówienia : {orderUrl}\n"
            + $"Ustaw hasło i zarządzaj wygodnie swoimi zamówieniami i zwrotami: {setPasswordUrl}\n ",
            HtmlBody =
            "<div style=\"font-family:Arial, sans-serif;color:#111;line-height:1.5\">"
            + "<h2>Twoje zamówienie oczekuje na płatność</h2>"
            + "<p>Płatność nie została zakończona. Możesz wrócić do swojego zamówienia i zobaczyć podsumowanie.</p>"
            + $"<p><a href=\"{WebUtility.HtmlEncode(orderUrl)}\">Zobacz zamówienie</a></p>"
            + $"<p><a href=\"{WebUtility.HtmlEncode(setPasswordUrl)}\">Ustaw hasło</a></p>"
            +"</div>"
        }.ToMessageBody();

        using var smtp = new SmtpClient();
        await smtp.ConnectAsync(_opt.SmtpHost, _opt.SmtpPort, SecureSocketOptions.None, ct);
        if (!string.IsNullOrWhiteSpace(_opt.User)) await smtp.AuthenticateAsync(_opt.User, _opt.Password, ct);
        await smtp.SendAsync(msg, ct);
        await smtp.DisconnectAsync(true, ct);
    }

    public async Task SendRefundSucceededAsync(string toEmail, Guid orderId, Guid returnRequestId, decimal amount, string currency, CancellationToken ct = default)
    {
        var frontendBaseUrl = (_cfg["Payments:FrontendBaseUrl"] ?? "http://localhost:3000").TrimEnd('/');
        var orderUrl = $"{frontendBaseUrl}/orders/{orderId}";
        var returnsUrl = $"{frontendBaseUrl}/account/returns/{returnRequestId}";

        var msg = new MimeMessage();
        msg.From.Add(new MailboxAddress(_opt.FromName, _opt.FromEmail));
        msg.To.Add(MailboxAddress.Parse(toEmail));
        msg.Subject = $"Zwrot środków zrealizowany ({FormatMoney(amount, currency)})";

        var plainText = $"Twoje środki zostały zwrócone.\n\nKwota: {FormatMoney(amount, currency)}\nZamówienie: {orderUrl}\nZwrot: {returnsUrl}\n";
        var htmlBody = $"<div style=\"font-family:Arial,sans-serif;color:#111;line-height:1.5\"><h2>Zwrot środków został zrealizowany</h2><p><strong>Kwota:</strong> {WebUtility.HtmlEncode(FormatMoney(amount, currency))}</p><p><a href=\"{WebUtility.HtmlEncode(orderUrl)}\">Szczegóły zamówienia</a></p><p><a href=\"{WebUtility.HtmlEncode(returnsUrl)}\">Szczegóły zwrotu</a></p></div>";

        msg.Body = new BodyBuilder
        {
            TextBody = plainText,
            HtmlBody = htmlBody
        }.ToMessageBody();

        using var smtp = new SmtpClient();
        await smtp.ConnectAsync(_opt.SmtpHost, _opt.SmtpPort, SecureSocketOptions.None, ct);

        if (!string.IsNullOrWhiteSpace(_opt.User))
            await smtp.AuthenticateAsync(_opt.User, _opt.Password, ct);

        await smtp.SendAsync(msg, ct);
        await smtp.DisconnectAsync(true, ct);
    }

    private static string BuildPlainTextBody(Order? order, IReadOnlyList<OrderItem> orderItems, string orderUrl, string setPasswordUrl)
    {
        var sb = new StringBuilder();

        sb.AppendLine("Dziękujemy! Twoje zamówienie zostało opłacone.");
        sb.AppendLine();

        if (order is not null)
        {
            sb.AppendLine($"Numer zamówienia: {order.OrderNumber}");
        }

        if (orderItems.Count > 0)
        {
            sb.AppendLine("Produkty:");
            foreach (var item in orderItems)
            {
                sb.AppendLine($"- {item.ProductNameSnapshot} ({item.VariantAttributesSnapshot}) x{item.Quantity} — {FormatMoney(item.LineTotalSnapshot, order?.Currency)}");
            }
            sb.AppendLine();
        }

        if (order is not null)
        {
            sb.AppendLine($"Suma: {FormatMoney(order.TotalAmount, order.Currency)}");
            sb.AppendLine();
        }

        sb.AppendLine("Podsumowanie zamówienia:");
        sb.AppendLine(orderUrl);
        sb.AppendLine();
        sb.AppendLine("Ustaw hasło i śledź zamówienie w strefie klienta:");
        sb.AppendLine(setPasswordUrl);
        sb.AppendLine();
        sb.AppendLine("Jeśli to nie Ty, skontaktuj się z nami.");

        return sb.ToString();
    }

    private static string BuildHtmlBody(
        Order? order,
        IReadOnlyList<OrderItem> orderItems,
        IReadOnlyDictionary<Guid, string?> fallbackImageMap,
        string frontendBaseUrl,
        string orderUrl,
        string setPasswordUrl)
    {
        var sb = new StringBuilder();

        sb.Append("<div style=\"margin:0;padding:24px;background:#f6f7fb;font-family:Arial,sans-serif;color:#0f172a;line-height:1.45\">");
        sb.Append("<div style=\"max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden\">");
        sb.Append("<div style=\"padding:24px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#fff\">");
        sb.Append("<p style=\"margin:0 0 8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#a7f3d0\">Płatność zakończona</p>");
        sb.Append("<h2 style=\"margin:0;font-size:28px;line-height:1.2\">Dziękujemy za zakupy ✨</h2>");
        sb.Append("<p style=\"margin:12px 0 0;font-size:14px;color:#e2e8f0\">Twoje zamówienie zostało opłacone. Poniżej znajdziesz jego podsumowanie.</p>");

        if (order is not null)
        {
            sb.Append($"<p style=\"margin:14px 0 0;font-size:14px\"><strong>Numer zamówienia:</strong> {WebUtility.HtmlEncode(order.OrderNumber)}</p>");
        }
        sb.Append("</div>");

        sb.Append("<div style=\"padding:20px\">");

        if (orderItems.Count > 0)
        {
            sb.Append("<h3 style=\"margin:0 0 12px;font-size:18px;color:#0f172a\">Pozycje zamówienia</h3>");
            sb.Append("<table style=\"border-collapse:collapse;width:100%;max-width:760px;background:#fff\">");
            sb.Append("<thead><tr>");
            sb.Append("<th style=\"text-align:left;border-bottom:1px solid #cbd5e1;padding:10px 8px;color:#334155\">Produkt</th>");
            sb.Append("<th style=\"text-align:left;border-bottom:1px solid #cbd5e1;padding:10px 8px;color:#334155\">Ilość</th>");
            sb.Append("<th style=\"text-align:left;border-bottom:1px solid #cbd5e1;padding:10px 8px;color:#334155\">Cena</th>");
            sb.Append("</tr></thead><tbody>");

            foreach (var item in orderItems)
            {
                var imageUrl = item.ProductVariant?.Product?.Images
                    .OrderByDescending(i => i.IsMain)
                    .ThenBy(i => i.SortOrder)
                    .Select(i => i.Url)
                    .FirstOrDefault();

                if (string.IsNullOrWhiteSpace(imageUrl) && item.ProductVariant is not null && fallbackImageMap.TryGetValue(item.ProductVariant.ProductId, out var fallbackUrl))
                    imageUrl = fallbackUrl;

                imageUrl = ToAbsoluteUrl(imageUrl, frontendBaseUrl);

                sb.Append("<tr>");
                sb.Append("<td style=\"border-bottom:1px solid #eee;padding:8px;vertical-align:top\">");

                if (!string.IsNullOrWhiteSpace(imageUrl))
                {
                    sb.Append($"<img src=\"{WebUtility.HtmlEncode(imageUrl)}\" alt=\"{WebUtility.HtmlEncode(item.ProductNameSnapshot)}\" style=\"width:72px;height:72px;object-fit:cover;border-radius:10px;border:1px solid #e2e8f0;display:block;margin-bottom:8px\" />");
                }

                sb.Append($"<div><strong>{WebUtility.HtmlEncode(item.ProductNameSnapshot)}</strong></div>");

                if (!string.IsNullOrWhiteSpace(item.VariantAttributesSnapshot))
                    sb.Append($"<div style=\"color:#666;font-size:12px\">{WebUtility.HtmlEncode(item.VariantAttributesSnapshot)}</div>");

                sb.Append("</td>");
                sb.Append($"<td style=\"border-bottom:1px solid #eee;padding:8px;vertical-align:top\">{item.Quantity}</td>");
                sb.Append($"<td style=\"border-bottom:1px solid #eee;padding:8px;vertical-align:top\">{WebUtility.HtmlEncode(FormatMoney(item.LineTotalSnapshot, order?.Currency))}</td>");
                sb.Append("</tr>");
            }

            sb.Append("</tbody></table>");
        }

        if (order is not null)
        {
            sb.Append($"<p style=\"margin:16px 0 0;font-size:16px\"><strong>Suma:</strong> {WebUtility.HtmlEncode(FormatMoney(order.TotalAmount, order.Currency))}</p>");
        }

        sb.Append($"<p style=\"margin:18px 0 0\"><a href=\"{WebUtility.HtmlEncode(orderUrl)}\" style=\"display:inline-block;padding:10px 14px;border-radius:10px;background:#0f172a;color:#fff;text-decoration:none;font-weight:600\">Zobacz szczegóły zamówienia</a></p>");
        sb.Append($"<p style=\"margin:10px 0 0\"><a href=\"{WebUtility.HtmlEncode(setPasswordUrl)}\" style=\"display:inline-block;padding:10px 14px;border-radius:10px;border:1px solid #cbd5e1;color:#0f172a;text-decoration:none;font-weight:600\">Utwórz konto i śledź zamówienie</a></p>");
        sb.Append("<p style=\"margin:18px 0 0;color:#475569;font-size:13px\">Jeśli to nie Ty, skontaktuj się z nami.</p>");
        sb.Append("</div>");
        sb.Append("</div>");
        sb.Append("</div>");

        return sb.ToString();
    }

    private static string? ToAbsoluteUrl(string? url, string frontendBaseUrl)
    {
        if (string.IsNullOrWhiteSpace(url))
            return null;

        if (Uri.TryCreate(url, UriKind.Absolute, out _))
            return url;

        var baseUrl = (frontendBaseUrl ?? string.Empty).TrimEnd('/');
        var path = url.StartsWith('/') ? url : "/" + url;
        return string.IsNullOrWhiteSpace(baseUrl) ? url : baseUrl + path;
    }

    private static string FormatMoney(decimal amount, string? currency)
    {
        var symbol = string.Equals(currency, "EUR", StringComparison.OrdinalIgnoreCase) ? "€" : currency ?? "";
        return $"{amount.ToString("0.00", CultureInfo.InvariantCulture)} {symbol}".Trim();
    }
}