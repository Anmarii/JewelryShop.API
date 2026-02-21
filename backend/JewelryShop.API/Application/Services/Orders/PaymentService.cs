using System.Text.Json;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace JewelryShop.API.Application.Services.Orders;

public class PaymentService : IPaymentService
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _configuration;

    public PaymentService(AppDbContext db, IConfiguration configuration)
    {
        _db = db;
        _configuration = configuration;
    }

    public async Task<CreateStripeCheckoutSessionResponse> CreateStripeCheckoutSessionAsync(CreateStripeCheckoutSessionRequest request)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.StockReservations)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId);

        if (order is null)
            throw new OrderNotFoundException(request.OrderId);

        if (order.Status != OrderStatus.PendingPayment)
            throw new InvalidOrderStatusForPaymentException(order.Id, order.Status.ToString());

        var hasActiveReservations = order.StockReservations.Any(r => r.Status == StockReservationStatus.Reserved);
        if (!hasActiveReservations)
        {
            foreach (var item in order.Items)
            {
                var inventory = await _db.InventoryItems
                    .FirstOrDefaultAsync(i => i.ProductVariantId == item.ProductVariantId);

                var available = inventory?.Quantity ?? 0;

                var reservedElsewhere = await _db.OrderStockReservations
                    .Where(r => r.ProductVariantId == item.ProductVariantId
                                && r.Status == StockReservationStatus.Reserved
                                && r.OrderId != order.Id)
                    .SumAsync(r => (int?)r.Quantity) ?? 0;

                if (available - reservedElsewhere < item.Quantity)
                    throw new NotEnoughStockException(item.ProductVariantId, item.Quantity, available - reservedElsewhere, 0);

                _db.OrderStockReservations.Add(new OrderStockReservation
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    ProductVariantId = item.ProductVariantId,
                    Quantity = item.Quantity,
                    Status = StockReservationStatus.Reserved,
                    CreatedAt = DateTime.UtcNow
                });
            }

            await _db.SaveChangesAsync();
        }

        var frontendBaseUrl = _configuration["Payments:FrontendBaseUrl"]?.TrimEnd('/') ?? "http://localhost:3000";
        var sessionUrl = $"{frontendBaseUrl}/checkout/success?orderId={order.Id}";

        return new CreateStripeCheckoutSessionResponse { Url = sessionUrl };
    }

    public async Task HandleStripeWebhookAsync(string payload, string? stripeSignature)
    {
        using var json = JsonDocument.Parse(payload);
        var root = json.RootElement;

        var eventId = root.TryGetProperty("id", out var idProp) ? idProp.GetString() : null;
        var eventType = root.TryGetProperty("type", out var typeProp) ? typeProp.GetString() : null;

        if (string.IsNullOrWhiteSpace(eventId) || string.IsNullOrWhiteSpace(eventType))
            throw new StripeWebhookPayloadException("Invalid Stripe payload: missing event id or type.");

        var alreadyProcessed = await _db.ProcessedWebhookEvents
            .AsNoTracking()
            .AnyAsync(x => x.StripeEventId == eventId);

        if (alreadyProcessed)
            return;

        if (eventType is not "checkout.session.completed" and not "payment_intent.succeeded")
        {
            _db.ProcessedWebhookEvents.Add(new ProcessedWebhookEvent
            {
                Id = Guid.NewGuid(),
                StripeEventId = eventId,
                EventType = eventType,
                CreatedAt = DateTime.UtcNow
            });
            await _db.SaveChangesAsync();
            return;
        }

        var objectNode = root.GetProperty("data").GetProperty("object");
        Guid orderId;

        if (eventType == "checkout.session.completed")
        {
            var metadata = objectNode.TryGetProperty("metadata", out var md) ? md : default;
            var orderIdRaw = metadata.ValueKind == JsonValueKind.Object && metadata.TryGetProperty("orderId", out var oid)
                ? oid.GetString()
                : null;

            if (!Guid.TryParse(orderIdRaw, out orderId))
                throw new StripeWebhookPayloadException("Missing or invalid orderId in checkout.session.completed metadata.");
        }
        else
        {
            var metadata = objectNode.TryGetProperty("metadata", out var md) ? md : default;
            var orderIdRaw = metadata.ValueKind == JsonValueKind.Object && metadata.TryGetProperty("orderId", out var oid)
                ? oid.GetString()
                : null;

            if (!Guid.TryParse(orderIdRaw, out orderId))
                throw new StripeWebhookPayloadException("Missing or invalid orderId in payment_intent metadata.");
        }

        await using var tx = await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            var order = await _db.Orders
                .Include(o => o.StockReservations)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order is null)
            {
                _db.ProcessedWebhookEvents.Add(new ProcessedWebhookEvent
                {
                    Id = Guid.NewGuid(),
                    StripeEventId = eventId,
                    EventType = eventType,
                    CreatedAt = DateTime.UtcNow
                });
                await _db.SaveChangesAsync();
                await tx.CommitAsync();
                return;
            }

            if (order.Status == OrderStatus.Paid)
            {
                _db.ProcessedWebhookEvents.Add(new ProcessedWebhookEvent
                {
                    Id = Guid.NewGuid(),
                    StripeEventId = eventId,
                    EventType = eventType,
                    CreatedAt = DateTime.UtcNow
                });
                await _db.SaveChangesAsync();
                await tx.CommitAsync();
                return;
            }

            var reservations = order.StockReservations
                .Where(r => r.Status == StockReservationStatus.Reserved)
                .ToList();

            foreach (var reservation in reservations)
            {
                var inventory = await _db.InventoryItems
                    .FirstOrDefaultAsync(i => i.ProductVariantId == reservation.ProductVariantId);

                if (inventory is null || inventory.Quantity < reservation.Quantity)
                {
                    order.Status = OrderStatus.PaymentHold;
                    order.UpdatedAt = DateTime.UtcNow;
                    break;
                }

                inventory.Quantity -= reservation.Quantity;
                inventory.UpdatedAt = DateTime.UtcNow;
                reservation.Status = StockReservationStatus.Converted;
                reservation.UpdatedAt = DateTime.UtcNow;
            }

            if (order.Status != OrderStatus.PaymentHold)
            {
                order.Status = OrderStatus.Paid;
                order.UpdatedAt = DateTime.UtcNow;
            }

            _db.ProcessedWebhookEvents.Add(new ProcessedWebhookEvent
            {
                Id = Guid.NewGuid(),
                StripeEventId = eventId,
                EventType = eventType,
                CreatedAt = DateTime.UtcNow
            });

            await _db.SaveChangesAsync();
            await tx.CommitAsync();
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }
}

