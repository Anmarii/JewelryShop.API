using System.Data;
using JewelryShop.API.Application.Email;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using Stripe;
using Stripe.Checkout;

namespace JewelryShop.API.Application.Services.Payments;

public sealed class StripeWebhookProcessor
{
    private static readonly HashSet<string> RefundEventTypes =
    [
        "refund.created",
        "refund.updated",
        "refund.succeeded",
        "refund.failed",
        "charge.refunded",
        "charge.refund.updated"
    ];

    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IEmailSender _emailSender;

    private sealed record RefundWebhookData(
    string? RefundId,
    string? ProviderPaymentId,
    string ProviderStatus,
    decimal? Amount,
    string? Currency,
    Guid? ReturnRequestId,
    string EventType,
    bool IsTerminalSuccess,
    bool IsTerminalFailure
);

    private sealed record RefundResolution(
        ReturnRefundStatus NewRefundStatus,
        bool MarkAsCompleted,
        bool MarkAsFailed,
        bool MarkAsPendingEvent,
        decimal? FinalRefundAmount
    );

    public StripeWebhookProcessor(AppDbContext db, IConfiguration config, IEmailSender emailSender)
    {
        _db = db;
        _config = config;
        _emailSender = emailSender;
    }

    public async Task HandleAsync(string payload, IDictionary<string, string> headers)
    {
        var sig = headers.TryGetValue("Stripe-Signature", out var h) ? h : null;
        var webhookSecret = _config["Stripe:WebhookSigningSecret"];

        if (string.IsNullOrWhiteSpace(webhookSecret))
            throw new StripeWebhookPayloadException("Missing Stripe webhook signing secret.");

        Event stripeEvent;
        try
        {
            stripeEvent = EventUtility.ConstructEvent(payload, sig, webhookSecret, throwOnApiVersionMismatch: false);
        }
        catch (Exception ex)
        {
            throw new StripeWebhookPayloadException("Invalid Stripe signature: " + ex.Message);
        }

        var eventId = stripeEvent.Id;
        var eventType = stripeEvent.Type;

        var alreadyProcessed = await _db.ProcessedWebhookEvents
            .AsNoTracking()
            .AnyAsync(x => x.StripeEventId == eventId);

        if (alreadyProcessed)
            return;

        if (RefundEventTypes.Contains(eventType))
        {
            await HandleRefundWebhookAsync(stripeEvent, eventId, eventType);
            return;
        }

        if (eventType is not "checkout.session.completed" and not "payment_intent.succeeded")
        {
            await MarkWebhookProcessedAsync(eventId, eventType);
            return;
        }

        await HandlePaymentSucceededAsync(stripeEvent, eventId, eventType);
    }

    private async Task HandlePaymentSucceededAsync(Event stripeEvent, string eventId, string eventType)
    {
        string? orderIdRaw = null;
        string? paymentIdRaw = null;
        string? providerSessionId = null;

        if (stripeEvent.Data.Object is Session s)
        {
            s.Metadata?.TryGetValue("orderId", out orderIdRaw);
            s.Metadata?.TryGetValue("paymentId", out paymentIdRaw);
            providerSessionId = s.Id;
        }
        else if (stripeEvent.Data.Object is PaymentIntent pi)
        {
            pi.Metadata?.TryGetValue("orderId", out orderIdRaw);
            pi.Metadata?.TryGetValue("paymentId", out paymentIdRaw);
        }

        if (!Guid.TryParse(orderIdRaw, out var orderId))
            throw new StripeWebhookPayloadException("Missing/invalid orderId in Stripe metadata.");

        Guid.TryParse(paymentIdRaw, out var paymentId);
        var providerPaymentId = ExtractProviderPaymentId(stripeEvent);

        var shouldSendEmailAfterCommit = false;
        string? emailTo = null;
        string? publicToken = null;
        Guid orderIdForEmail = Guid.Empty;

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

            var payment = await FindOrCreateStripePaymentAsync(order, paymentId, providerSessionId, providerPaymentId);
            var now = DateTime.UtcNow;

            if (order.PaymentStatus == PaymentStatus.Paid)
            {
                payment.Status = PaymentStatus.Paid;
                payment.UpdatedAt = now;

                await CloseAndClearCartAsync(order);

                _db.ProcessedWebhookEvents.Add(new ProcessedWebhookEvent
                {
                    Id = Guid.NewGuid(),
                    StripeEventId = eventId,
                    EventType = eventType,
                    CreatedAt = now
                });

                await _db.SaveChangesAsync();
                await tx.CommitAsync();
                return;
            }
            foreach (var expiredReservation in order.StockReservations.Where(r =>
                         r.Status == StockReservationStatus.Reserved &&
                         r.ReservedUntil <= now))
            {
                expiredReservation.Status = StockReservationStatus.Released;
                expiredReservation.UpdatedAt = now;
            }

            var reservations = order.StockReservations
                .Where(r =>
                    r.Status == StockReservationStatus.Reserved &&
                    r.ReservedUntil > now)
                .ToList();

            foreach (var reservation in reservations)
            {
                var inventory = await _db.InventoryItems
                    .FirstOrDefaultAsync(i => i.ProductVariantId == reservation.ProductVariantId);

                if (inventory is null || inventory.Quantity < reservation.Quantity)
                {
                    order.PaymentStatus = PaymentStatus.Failed;
                    order.UpdatedAt = now;

                    foreach (var pendingReservation in reservations.Where(r => r.Status == StockReservationStatus.Reserved))
                    {
                        pendingReservation.Status = StockReservationStatus.Released;
                        pendingReservation.UpdatedAt = now;
                    }

                    payment.Status = PaymentStatus.Failed;
                    payment.UpdatedAt = now;
                    break;
                }

                inventory.Quantity -= reservation.Quantity;
                inventory.UpdatedAt = now;

                reservation.Status = StockReservationStatus.Converted;
                reservation.UpdatedAt = now;
            }

            if (order.PaymentStatus != PaymentStatus.Failed)
            {
                order.PaymentStatus = PaymentStatus.Paid;
                order.Status = OrderStatus.Confirmed;
                order.FulfillmentStatus = FulfillmentStatus.Processing;
                order.PaidAt = now;
                order.UpdatedAt = now;

                payment.Status = PaymentStatus.Paid;
                payment.PaidAt ??= now;
                payment.UpdatedAt = now;

                await CloseAndClearCartAsync(order);

                if (order.ClaimEmailSentAt is null && !string.IsNullOrWhiteSpace(order.CustomerEmail))
                {
                    shouldSendEmailAfterCommit = true;
                    emailTo = order.CustomerEmail;
                    publicToken = order.PublicToken;
                    orderIdForEmail = order.Id;
                }
            }

            _db.ProcessedWebhookEvents.Add(new ProcessedWebhookEvent
            {
                Id = Guid.NewGuid(),
                StripeEventId = eventId,
                EventType = eventType,
                CreatedAt = now
            });

            await _db.SaveChangesAsync();
            await tx.CommitAsync();
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }

        if (shouldSendEmailAfterCommit && emailTo is not null && publicToken is not null && orderIdForEmail != Guid.Empty)
        {
            try
            {
                await _emailSender.SendOrderConfirmationAsync(emailTo, orderIdForEmail, publicToken);

                var orderToUpdate = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderIdForEmail);
                if (orderToUpdate is not null && orderToUpdate.ClaimEmailSentAt is null)
                {
                    orderToUpdate.ClaimEmailSentAt = DateTime.UtcNow;
                    orderToUpdate.UpdatedAt = DateTime.UtcNow;
                    await _db.SaveChangesAsync();
                }
            }
            catch
            {
            }
        }
    }

    private async Task<Payment> FindOrCreateStripePaymentAsync(Order order, Guid paymentId, string? providerSessionId, string? providerPaymentId)
    {
        Payment? payment = null;
        if (paymentId != Guid.Empty)
            payment = await _db.Payments.FirstOrDefaultAsync(p => p.Id == paymentId);

        if (payment is null && !string.IsNullOrWhiteSpace(providerSessionId))
        {
            payment = await _db.Payments
                .FirstOrDefaultAsync(p => p.OrderId == order.Id
                    && p.Provider == PaymentProvider.Stripe
                    && p.ProviderSessionId == providerSessionId);
        }

        if (payment is null && !string.IsNullOrWhiteSpace(providerPaymentId))
        {
            payment = await _db.Payments
                .FirstOrDefaultAsync(p => p.OrderId == order.Id
                    && p.Provider == PaymentProvider.Stripe
                    && p.ProviderPaymentId == providerPaymentId);
        }

        payment ??= await _db.Payments
            .Where(p => p.OrderId == order.Id && p.Provider == PaymentProvider.Stripe)
            .OrderByDescending(p => p.CreatedAt)
            .FirstOrDefaultAsync();

        if (payment is null)
        {
            payment = new Payment
            {
                Id = paymentId != Guid.Empty ? paymentId : Guid.NewGuid(),
                OrderId = order.Id,
                Provider = PaymentProvider.Stripe,
                Status = PaymentStatus.Pending,
                Currency = order.Currency,
                Amount = order.TotalAmount,
                ProviderSessionId = providerSessionId,
                ProviderPaymentId = providerPaymentId,
                CreatedAt = DateTime.UtcNow,
            };

            _db.Payments.Add(payment);
            return payment;
        }

        if (!string.IsNullOrWhiteSpace(providerSessionId) && string.IsNullOrWhiteSpace(payment.ProviderSessionId))
            payment.ProviderSessionId = providerSessionId;

        if (!string.IsNullOrWhiteSpace(providerPaymentId) && string.IsNullOrWhiteSpace(payment.ProviderPaymentId))
            payment.ProviderPaymentId = providerPaymentId;

        return payment;
    }

    private static string? ExtractProviderPaymentId(Event stripeEvent)
    {
        if (stripeEvent.Data.Object is PaymentIntent pi)
            return pi.Id;

        if (stripeEvent.Data.Object is Session session)
            return session.PaymentIntentId;

        return null;
    }

    private static RefundWebhookData ExtractRefundWebhookData(Event stripeEvent, string eventType)
    {
        if (stripeEvent.Data.Object is Refund refund)
        {
            Guid? returnRequestId = null;

            if (refund.Metadata is not null
                && refund.Metadata.TryGetValue("returnRequestId", out var rawReturnRequestId)
                && Guid.TryParse(rawReturnRequestId, out var parsedReturnRequestId))
            {
                returnRequestId = parsedReturnRequestId;
            }

            var normalizedStatus = refund.Status ?? "unknown";

            var isTerminalSuccess =
                normalizedStatus.Equals("succeeded", StringComparison.OrdinalIgnoreCase) ||
                eventType == "refund.succeeded";

            var isTerminalFailure =
                normalizedStatus.Equals("failed", StringComparison.OrdinalIgnoreCase) ||
                normalizedStatus.Equals("canceled", StringComparison.OrdinalIgnoreCase) ||
                eventType == "refund.failed";

            return new RefundWebhookData(
                RefundId: refund.Id,
                ProviderPaymentId: refund.PaymentIntentId,
                ProviderStatus: normalizedStatus,
                Amount: refund.Amount > 0 ? Convert.ToDecimal(refund.Amount) / 100m : null,
                Currency: refund.Currency,
                ReturnRequestId: returnRequestId,
                EventType: eventType,
                IsTerminalSuccess: isTerminalSuccess,
                IsTerminalFailure: isTerminalFailure
            );
        }

        if (stripeEvent.Data.Object is Charge charge)
        {
            var latestRefund = charge.Refunds?.Data?
                .OrderByDescending(r => r.Created)
                .FirstOrDefault();

            Guid? returnRequestId = null;

            if (latestRefund?.Metadata is not null
                && latestRefund.Metadata.TryGetValue("returnRequestId", out var rawReturnRequestId)
                && Guid.TryParse(rawReturnRequestId, out var parsedReturnRequestId))
            {
                returnRequestId = parsedReturnRequestId;
            }

            var normalizedStatus = latestRefund?.Status
                                   ?? (eventType == "charge.refunded" ? "succeeded" : "unknown");

            var isTerminalSuccess =
                eventType == "charge.refunded" ||
                normalizedStatus.Equals("succeeded", StringComparison.OrdinalIgnoreCase);

            var isTerminalFailure =
                normalizedStatus.Equals("failed", StringComparison.OrdinalIgnoreCase) ||
                normalizedStatus.Equals("canceled", StringComparison.OrdinalIgnoreCase);

            decimal? amount = null;

            if (latestRefund is not null && latestRefund.Amount > 0)
            {
                amount = Convert.ToDecimal(latestRefund.Amount) / 100m;
            }
            else if (charge.AmountRefunded > 0)
            {
                amount = Convert.ToDecimal(charge.AmountRefunded) / 100m;
            }

            return new RefundWebhookData(
                RefundId: latestRefund?.Id,
                ProviderPaymentId: charge.PaymentIntentId,
                ProviderStatus: normalizedStatus,
                Amount: amount,
                Currency: charge.Currency,
                ReturnRequestId: returnRequestId,
                EventType: eventType,
                IsTerminalSuccess: isTerminalSuccess,
                IsTerminalFailure: isTerminalFailure
            );
        }

        throw new StripeWebhookPayloadException(
            $"Unsupported Stripe refund payload: {stripeEvent.Data.Object?.GetType().Name}");
    }

    private async Task HandleRefundWebhookAsync(Event stripeEvent, string eventId, string eventType)
    {
        var data = ExtractRefundWebhookData(stripeEvent, eventType);

        var shouldSendRefundEmail = false;
        Guid? completedReturnId = null;

        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            var entity = await FindReturnRequestForRefundAsync(
                data.RefundId,
                data.ReturnRequestId,
                data.ProviderPaymentId);


            if (entity is null)
            {
                throw new StripeWebhookPayloadException(
                    $"ReturnRequest not found for refund webhook. EventType={eventType}, RefundId={data.RefundId}, ReturnRequestId={data.ReturnRequestId}, ProviderPaymentId={data.ProviderPaymentId}");
            }

            var previousRefundStatus = entity.RefundStatus;

            ApplyRefundProviderData(entity, data);

            var resolution = ResolveRefundOutcome(entity, data);

            ApplyRefundOutcome(entity, resolution);

            if (resolution.MarkAsCompleted)
            {
                var wasAlreadyCompleted = previousRefundStatus is ReturnRefundStatus.Full or ReturnRefundStatus.Partial;

                if (!wasAlreadyCompleted)
                {
                    await RestockReturnedItemAsync(entity);
                    _db.ReturnRequestEvents.Add(new ReturnRequestEvent
                    {
                        Id = Guid.NewGuid(),
                        ReturnRequestId = entity.Id,
                        Type = ReturnEventType.RefundCompleted,
                        Message = $"Refund completed. RefundId={entity.ProviderRefundId}, status={data.ProviderStatus}, amount={entity.FinalRefundAmount}.",
                        Actor = "stripe-webhook",
                        CreatedAt = DateTime.UtcNow,
                    });

                    shouldSendRefundEmail = true;
                    completedReturnId = entity.Id;
                }

                var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == entity.OrderId);
                if (order is not null)
                {
                    var refundedTotal = await _db.ReturnRequests
                    .AsNoTracking()
                    .Where(r => r.OrderId == order.Id
                    && r.Status == ReturnStatus.Completed
                    && (r.RefundStatus == ReturnRefundStatus.Full
                    || r.RefundStatus == ReturnRefundStatus.Partial))
                    .SumAsync(r => r.FinalRefundAmount ?? 0);

                    var isOrderFullyRefunded = refundedTotal >= order.TotalAmount;

                    entity.RefundStatus = isOrderFullyRefunded
                        ? ReturnRefundStatus.Full
                        : ReturnRefundStatus.Partial;

                    order.PaymentStatus = isOrderFullyRefunded
                        ? PaymentStatus.Refunded
                        : PaymentStatus.PartiallyRefunded;

                    order.UpdatedAt = DateTime.UtcNow;
                }
            }
            else if (resolution.MarkAsFailed)
            {

                var wasAlreadyFailed = previousRefundStatus == ReturnRefundStatus.Failed;

                if (!wasAlreadyFailed)
                {
                    _db.ReturnRequestEvents.Add(new ReturnRequestEvent
                    {
                        Id = Guid.NewGuid(),
                        ReturnRequestId = entity.Id,
                        Type = ReturnEventType.RefundFailed,
                        Message = $"Refund failed. RefundId={entity.ProviderRefundId}, status={data.ProviderStatus}.",
                        Actor = "stripe-webhook",
                        CreatedAt = DateTime.UtcNow,
                    });
                }
            }
            else if (resolution.MarkAsPendingEvent)
            {

                var providerRefundId = entity.ProviderRefundId;

                var hasPendingEvent = !string.IsNullOrWhiteSpace(providerRefundId) &&
                                      entity.Events.Any(e =>
                                          e.Type == ReturnEventType.RefundRequested &&
                                          e.Message.Contains(providerRefundId));

                if (!hasPendingEvent)
                {
                    _db.ReturnRequestEvents.Add(new ReturnRequestEvent
                    {
                        Id = Guid.NewGuid(),
                        ReturnRequestId = entity.Id,
                        Type = ReturnEventType.RefundRequested,
                        Message = $"Refund update received. RefundId={entity.ProviderRefundId}, status={data.ProviderStatus}.",
                        Actor = "stripe-webhook",
                        CreatedAt = DateTime.UtcNow,
                    });
                }
            }

            if (!string.IsNullOrWhiteSpace(data.ProviderPaymentId))
            {
                var payment = await _db.Payments
                    .Where(p => p.Provider == PaymentProvider.Stripe && p.ProviderPaymentId == data.ProviderPaymentId)
                    .OrderByDescending(p => p.CreatedAt)
                    .FirstOrDefaultAsync();

                if (payment is not null)
                {
                    payment.Status = entity.RefundStatus switch
                    {
                        ReturnRefundStatus.Full => PaymentStatus.Refunded,
                        ReturnRefundStatus.Partial => PaymentStatus.PartiallyRefunded,
                        ReturnRefundStatus.Failed => payment.Status,
                        _ => payment.Status
                    };

                    payment.UpdatedAt = DateTime.UtcNow;
                }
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
        catch (Exception ex)
        {

            await tx.RollbackAsync();
            throw;
        }

        if (shouldSendRefundEmail && completedReturnId.HasValue)
        {
            await TrySendRefundSucceededEmailAsync(completedReturnId.Value);
        }

    }

    private async Task<ReturnRequest?> FindReturnRequestForRefundAsync(
    string? refundId,
    Guid? returnRequestId,
    string? providerPaymentId)
    {
        var query = _db.ReturnRequests
            .Include(r => r.Events)
            .Include(r => r.Lines)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(refundId))
        {
            var byRefundId = await query.FirstOrDefaultAsync(r => r.ProviderRefundId == refundId);
            if (byRefundId is not null)
                return byRefundId;
        }

        if (returnRequestId.HasValue)
        {
            var byReturnId = await query.FirstOrDefaultAsync(r => r.Id == returnRequestId.Value);
            if (byReturnId is not null)
                return byReturnId;
        }

        if (string.IsNullOrWhiteSpace(providerPaymentId))
            return null;

        var payment = await _db.Payments
            .AsNoTracking()
            .Where(p => p.Provider == PaymentProvider.Stripe && p.ProviderPaymentId == providerPaymentId)
            .OrderByDescending(p => p.CreatedAt)
            .FirstOrDefaultAsync();

        if (payment is null)
            return null;

        return await query
            .Where(r => r.OrderId == payment.OrderId
                        && r.Status != ReturnStatus.Completed)
            .OrderByDescending(r => r.UpdatedAt)
            .ThenByDescending(r => r.CreatedAt)
            .FirstOrDefaultAsync();
    }

    private static void ApplyRefundProviderData(ReturnRequest entity, RefundWebhookData data)
    {
        if (!string.IsNullOrWhiteSpace(data.RefundId) && string.IsNullOrWhiteSpace(entity.ProviderRefundId))
        {
            entity.ProviderRefundId = data.RefundId;
        }

        entity.ProviderRefundStatus = data.ProviderStatus;
        entity.UpdatedAt = DateTime.UtcNow;
    }



    private static void ApplyRefundOutcome(ReturnRequest entity, RefundResolution resolution)
    {
        entity.RefundStatus = resolution.NewRefundStatus;

        if (resolution.MarkAsCompleted)
        {
            entity.FinalRefundAmount = resolution.FinalRefundAmount
                                       ?? entity.FinalRefundAmount
                                       ?? entity.EstimatedRefundAmount;

            entity.Status = ReturnStatus.Completed;
            entity.ClosedAt ??= DateTime.UtcNow;
        }
        else if (resolution.MarkAsFailed)
        {
            entity.ClosedAt ??= DateTime.UtcNow;
        }
    }

    private static RefundResolution ResolveRefundOutcome(ReturnRequest entity, RefundWebhookData data)
    {
        var isAlreadyTerminal = entity.RefundStatus is ReturnRefundStatus.Full or ReturnRefundStatus.Partial or ReturnRefundStatus.Failed;

        var normalizedProviderStatus = (data.ProviderStatus ?? string.Empty).Trim().ToLowerInvariant();

        var isSuccess =
            data.IsTerminalSuccess ||
            normalizedProviderStatus is "succeeded" or "success";

        var isFailure =
            data.IsTerminalFailure ||
            normalizedProviderStatus is "failed" or "canceled";

        if (isSuccess)
        {
            var finalAmount = data.Amount ?? entity.FinalRefundAmount ?? entity.EstimatedRefundAmount;
            var estimated = entity.EstimatedRefundAmount;

            var newStatus = estimated > 0m && finalAmount < estimated
                ? ReturnRefundStatus.Partial
                : ReturnRefundStatus.Full;

            return new RefundResolution(
                NewRefundStatus: newStatus,
                MarkAsCompleted: true,
                MarkAsFailed: false,
                MarkAsPendingEvent: false,
                FinalRefundAmount: finalAmount
            );
        }

        if (isFailure)
        {
            if (isAlreadyTerminal && entity.RefundStatus is ReturnRefundStatus.Full or ReturnRefundStatus.Partial)
            {
                return new RefundResolution(
                    NewRefundStatus: entity.RefundStatus,
                    MarkAsCompleted: false,
                    MarkAsFailed: false,
                    MarkAsPendingEvent: false,
                    FinalRefundAmount: entity.FinalRefundAmount
                );
            }

            return new RefundResolution(
                NewRefundStatus: ReturnRefundStatus.Failed,
                MarkAsCompleted: false,
                MarkAsFailed: true,
                MarkAsPendingEvent: false,
                FinalRefundAmount: entity.FinalRefundAmount
            );
        }

        if (isAlreadyTerminal)
        {
            return new RefundResolution(
                NewRefundStatus: entity.RefundStatus,
                MarkAsCompleted: false,
                MarkAsFailed: false,
                MarkAsPendingEvent: false,
                FinalRefundAmount: entity.FinalRefundAmount
            );
        }

        return new RefundResolution(
            NewRefundStatus: ReturnRefundStatus.Pending,
            MarkAsCompleted: false,
            MarkAsFailed: false,
            MarkAsPendingEvent: true,
            FinalRefundAmount: entity.FinalRefundAmount
        );
    }

    private async Task TrySendRefundSucceededEmailAsync(Guid completedReturnId)
    {
        var returnEntity = await _db.ReturnRequests
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == completedReturnId);

        if (returnEntity is null)
            return;

        var orderForEmail = await _db.Orders
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == returnEntity.OrderId);

        if (orderForEmail is null || string.IsNullOrWhiteSpace(orderForEmail.CustomerEmail))
            return;

        try
        {
            await _emailSender.SendRefundSucceededAsync(
                orderForEmail.CustomerEmail,
                orderForEmail.Id,
                returnEntity.Id,
                returnEntity.FinalRefundAmount ?? 0m,
                returnEntity.Currency);
        }
        catch
        {
        }
    }

    private async Task RestockReturnedItemAsync(ReturnRequest entity)
    {
        foreach (var line in entity.Lines)
        {
            //var quantityToRestock = line.QuantityReceived
            //    ?? line.QuantityApproved
            //    ?? line.QuantityRequested;
            int quantityToRestock;

            if (line.QuantityReceived.HasValue && line.QuantityReceived.Value > 0)
                quantityToRestock = line.QuantityReceived.Value;
            else if (line.QuantityApproved.HasValue && line.QuantityApproved.Value > 0)
                quantityToRestock = line.QuantityApproved.Value;
            else
                quantityToRestock = line.QuantityRequested;

            if (quantityToRestock <= 0)
                continue;

            var inventory = await _db.InventoryItems
                .FirstOrDefaultAsync(i => i.ProductVariantId == line.ProductVariantId);

            if (inventory is null)
            {
                _db.InventoryItems.Add(new InventoryItem
                {
                    Id = Guid.NewGuid(),
                    ProductVariantId = line.ProductVariantId,
                    Quantity = quantityToRestock,
                    CreatedAt = DateTime.UtcNow,
                });

                continue;
            }
            inventory.Quantity += quantityToRestock;
            inventory.UpdatedAt = DateTime.UtcNow;
        }
    }

    private async Task CloseAndClearCartAsync(Order order)
    {
        var cartIds = new HashSet<Guid>();

        if (order.CartId.HasValue)
            cartIds.Add(order.CartId.Value);

        if (order.UserId.HasValue)
        {
            var activeUserCartIds = await _db.Carts
                .Where(c => c.UserId == order.UserId.Value && !c.IsCheckedOut)
                .Select(c => c.Id)
                .ToListAsync();

            foreach (var id in activeUserCartIds)
                cartIds.Add(id);
        }

        if (cartIds.Count == 0)
            return;

        var carts = await _db.Carts
            .Include(c => c.Items)
            .Where(c => cartIds.Contains(c.Id))
            .ToListAsync();

        foreach (var cart in carts)
        {
            if (cart.Items.Count > 0)
            {
                _db.CartItems.RemoveRange(cart.Items);
                cart.Items.Clear();
            }

            cart.UpdatedAt = DateTime.UtcNow;
        }
    }

    private async Task MarkWebhookProcessedAsync(string eventId, string eventType)
    {
        _db.ProcessedWebhookEvents.Add(new ProcessedWebhookEvent
        {
            Id = Guid.NewGuid(),
            StripeEventId = eventId,
            EventType = eventType,
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();
    }
}