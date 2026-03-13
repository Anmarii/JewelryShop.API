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

        sb.Append("<div style=\"font-family:Arial,sans-serif;color:#111;line-height:1.5\">");
        sb.Append("<h2>Dziękujemy! Twoje zamówienie zostało opłacone.</h2>");

        if (order is not null)
        {
            sb.Append($"<p><strong>Numer zamówienia:</strong> {WebUtility.HtmlEncode(order.OrderNumber)}</p>");
        }

        if (orderItems.Count > 0)
        {
            sb.Append("<table style=\"border-collapse:collapse;width:100%;max-width:760px\">");
            sb.Append("<thead><tr>");
            sb.Append("<th style=\"text-align:left;border-bottom:1px solid #ddd;padding:8px\">Produkt</th>");
            sb.Append("<th style=\"text-align:left;border-bottom:1px solid #ddd;padding:8px\">Ilość</th>");
            sb.Append("<th style=\"text-align:left;border-bottom:1px solid #ddd;padding:8px\">Cena</th>");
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
                    sb.Append($"<img src=\"{WebUtility.HtmlEncode(imageUrl)}\" alt=\"{WebUtility.HtmlEncode(item.ProductNameSnapshot)}\" style=\"width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #eee;display:block;margin-bottom:8px\" />");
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
            sb.Append($"<p style=\"margin-top:16px\"><strong>Suma:</strong> {WebUtility.HtmlEncode(FormatMoney(order.TotalAmount, order.Currency))}</p>");
        }

        sb.Append($"<p><a href=\"{WebUtility.HtmlEncode(orderUrl)}\">Zobacz szczegóły zamówienia</a></p>");
        sb.Append($"<p><a href=\"{WebUtility.HtmlEncode(setPasswordUrl)}\">Ustaw hasło i śledź zamówienie</a></p>");
        sb.Append("<p>Jeśli to nie Ty, skontaktuj się z nami.</p>");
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