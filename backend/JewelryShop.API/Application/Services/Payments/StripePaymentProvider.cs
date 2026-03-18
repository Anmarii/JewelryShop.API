using JewelryShop.API.Application.DTOs.Payments;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Application.Email;
using Microsoft.EntityFrameworkCore;
using Stripe;
using Stripe.Checkout;
using System.Data;
using Npgsql;

namespace JewelryShop.API.Application.Services.Payments;

public sealed class StripePaymentProvider : IPaymentProvider
{
    public string Name => "stripe";

    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IEmailSender _emailSender;

    public StripePaymentProvider(AppDbContext db, IConfiguration config, IEmailSender emailSender)
    {
        _db = db;
        _config = config;
        _emailSender = emailSender;
    }

    public async Task<StartPaymentResponse> StartAsync(StartPaymentRequest request)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.StockReservations)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId);

        if (order is null)
            throw new OrderNotFoundException(request.OrderId);

        if (order.Status != OrderStatus.Pending)
            throw new InvalidOrderStatusForPaymentException(order.Id, order.Status.ToString());

        // Walidacja i uzupełnienie rezerwacji stocku przed przekierowaniem do płatności.
        // Dzięki temu klient nie przejdzie do Stripe, jeśli towar nie jest już dostępny.
        var now = DateTime.UtcNow;
        var hasReservationChanges = false;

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

            var effectiveAvailable = available - reservedElsewhere;
            if (effectiveAvailable < item.Quantity)
                throw new NotEnoughStockException(item.ProductVariantId, item.Quantity, effectiveAvailable, 0);

            var reservedForThisOrder = order.StockReservations
                .Where(r => r.ProductVariantId == item.ProductVariantId && r.Status == StockReservationStatus.Reserved)
                .Sum(r => r.Quantity);

            var missingReservationQuantity = item.Quantity - reservedForThisOrder;
            if (missingReservationQuantity <= 0)
                continue;

            _db.OrderStockReservations.Add(new OrderStockReservation
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                ProductVariantId = item.ProductVariantId,
                Quantity = missingReservationQuantity,
                Status = StockReservationStatus.Reserved,
                CreatedAt = now
            });

            hasReservationChanges = true;
        }
        if (hasReservationChanges)
            await _db.SaveChangesAsync();

        // Payment record
        var payment = new Payment
        {
            Id = Guid.NewGuid(),
            OrderId = order.Id,
            Provider = PaymentProvider.Stripe,
            Status = PaymentStatus.Pending,
            Currency = order.Currency,
            Amount = order.TotalAmount,
            CreatedAt = DateTime.UtcNow
        };

        _db.Payments.Add(payment);
        await _db.SaveChangesAsync();

        var frontendBaseUrl = _config["Payments:FrontendBaseUrl"]?.TrimEnd('/') ?? "http://localhost:3000";

        // masz: /checkout/success?orderId=...&token=...
        var successUrl = $"{frontendBaseUrl}/checkout/success?orderId={order.Id}&token={order.PublicToken}";
        var cancelUrl = $"{frontendBaseUrl}/checkout/cancel?orderId={order.Id}&token={order.PublicToken}";

        var currency = (order.Currency ?? "EUR").ToLowerInvariant();

        var lineItems = order.Items.Select(item => new SessionLineItemOptions
        {
            Quantity = item.Quantity,
            PriceData = new SessionLineItemPriceDataOptions
            {
                Currency = currency,
                UnitAmount = (long)Math.Round(item.UnitPriceSnapshot * 100m),
                ProductData = new SessionLineItemPriceDataProductDataOptions
                {
                    Name = item.ProductNameSnapshot,
                    Description = $"{item.SkuSnapshot} | {item.VariantAttributesSnapshot}"
                }
            }
        }).ToList();

        var options = new SessionCreateOptions
        {
            Mode = "payment",
            SuccessUrl = successUrl,
            CancelUrl = cancelUrl,
            LineItems = lineItems,
            AutomaticTax = new SessionAutomaticTaxOptions { Enabled = false },
            Metadata = new Dictionary<string, string>
            {
                ["orderId"] = order.Id.ToString(),
                ["paymentId"] = payment.Id.ToString()
            },
            ClientReferenceId = order.Id.ToString()
        };

        var service = new SessionService();
        var session = await service.CreateAsync(options);

        payment.ProviderSessionId = session.Id;
        payment.RedirectUrl = session.Url;
        payment.Status = PaymentStatus.Authorized;
        payment.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return new StartPaymentResponse { RedirectUrl = session.Url };
    }

    public async Task HandleWebhookAsync(string payload, IDictionary<string, string> headers)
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

        // Idempotencja po eventId
        var alreadyProcessed = await _db.ProcessedWebhookEvents
            .AsNoTracking()
            .AnyAsync(x => x.StripeEventId == eventId);

        if (alreadyProcessed)
            return;

        if (eventType is "refund.created" or "refund.updated" or "refund.succeeded" or "refund.failed" or "charge.refunded" or "charge.refund.updated")
        {
            await ExecuteWithSerializableRetryAsync(() => HandleRefundWebhookAsync(stripeEvent, eventId, eventType));
            return;
        }

        // Interesują nas realne “success” eventy płatności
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

        // Metadata + identyfikatory providera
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

        // Dane do maila po commit (bez calli zewnętrznych w transakcji)
        bool shouldSendEmailAfterCommit = false;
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

            // Payment record (najpierw po paymentId z metadata, potem fallbacki)
            Payment? payment = null;
            if (paymentId != Guid.Empty)
            {
                payment = await _db.Payments.FirstOrDefaultAsync(p => p.Id == paymentId);
            }

            if (payment is null && !string.IsNullOrWhiteSpace(providerSessionId))
            {
                payment = await _db.Payments
                    .FirstOrDefaultAsync(p => p.OrderId == orderId
                        && p.Provider == PaymentProvider.Stripe
                        && p.ProviderSessionId == providerSessionId);
            }

            if (payment is null && !string.IsNullOrWhiteSpace(providerPaymentId))
            {
                payment = await _db.Payments
                    .FirstOrDefaultAsync(p => p.OrderId == orderId
                        && p.Provider == PaymentProvider.Stripe
                        && p.ProviderPaymentId == providerPaymentId);
            }

            if (payment is null)
            {
                payment = await _db.Payments
                    .Where(p => p.OrderId == orderId && p.Provider == PaymentProvider.Stripe)
                    .OrderByDescending(p => p.CreatedAt)
                    .FirstOrDefaultAsync();
            }

            if (payment is null)
            {
                payment = new Payment
                {
                    Id = paymentId != Guid.Empty ? paymentId : Guid.NewGuid(),
                    OrderId = orderId,
                    Provider = PaymentProvider.Stripe,
                    Status = PaymentStatus.Pending,
                    Currency = order.Currency,
                    Amount = order.TotalAmount,
                    ProviderSessionId = providerSessionId,
                    ProviderPaymentId = providerPaymentId,
                    CreatedAt = DateTime.UtcNow,
                };

                _db.Payments.Add(payment);
            }
            else
            {
                if (!string.IsNullOrWhiteSpace(providerSessionId) && string.IsNullOrWhiteSpace(payment.ProviderSessionId))
                    payment.ProviderSessionId = providerSessionId;

                if (!string.IsNullOrWhiteSpace(providerPaymentId) && string.IsNullOrWhiteSpace(payment.ProviderPaymentId))
                    payment.ProviderPaymentId = providerPaymentId;
            }

            // Jeśli order już Paid → tylko upewnij payment i koszyk, oznacz event jako processed
            if (order.PaymentStatus == PaymentStatus.Paid)
            {
                if (payment is not null)
                {
                    payment.Status = PaymentStatus.Paid;
                    payment.UpdatedAt = DateTime.UtcNow;
                }

                await CloseAndClearCartAsync(order.CartId);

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

            // Konwersja rezerwacji do stocku
            var reservations = order.StockReservations
                .Where(r => r.Status == StockReservationStatus.Reserved)
                .ToList();

            foreach (var reservation in reservations)
            {
                var inventory = await _db.InventoryItems
                    .FirstOrDefaultAsync(i => i.ProductVariantId == reservation.ProductVariantId);

                if (inventory is null || inventory.Quantity < reservation.Quantity)
                {
                    order.PaymentStatus = PaymentStatus.Failed;
                    order.UpdatedAt = DateTime.UtcNow;
                    break;
                }

                inventory.Quantity -= reservation.Quantity;
                inventory.UpdatedAt = DateTime.UtcNow;

                reservation.Status = StockReservationStatus.Converted;
                reservation.UpdatedAt = DateTime.UtcNow;
            }

            if (order.PaymentStatus != PaymentStatus.Failed)
            {
                // Tu jest realny moment "Paid"
                order.PaymentStatus = PaymentStatus.Paid;
                order.Status = OrderStatus.Confirmed;
                order.FulfillmentStatus = FulfillmentStatus.Processing;
                order.PaidAt = DateTime.UtcNow;
                order.UpdatedAt = DateTime.UtcNow;

                if (payment is not null)
                {
                    payment.Status = PaymentStatus.Paid;
                    payment.UpdatedAt = DateTime.UtcNow;
                }

                await CloseAndClearCartAsync(order.CartId);

                // Mail wysyłamy po commit, ale tylko jeśli jeszcze nie wysłany
                if (order.ClaimEmailSentAt is null && !string.IsNullOrWhiteSpace(order.CustomerEmail))
                {
                    shouldSendEmailAfterCommit = true;
                    emailTo = order.CustomerEmail;
                    publicToken = order.PublicToken;
                    orderIdForEmail = order.Id;
                }
            }
            else
            {
                // Przy nieudanej płatności zostawiamy koszyk,
                // żeby klient mógł wrócić do koszyka i poprawić pozycje.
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

        // ===== Po commit: operacje zewnętrzne (SMTP/API) =====
        if (shouldSendEmailAfterCommit && emailTo is not null && publicToken is not null && orderIdForEmail != Guid.Empty)
        {
            try
            {
                await _emailSender.SendOrderConfirmationAsync(emailTo, orderIdForEmail, publicToken);

                // zaznacz, że mail poszedł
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
                // Nie blokuj webhooka na błąd maila.
                // W produkcji: log + retry/outbox. Na razie: mail po prostu nie poszedł.
            }
        }
    }

    private static string? ExtractProviderPaymentId(Event stripeEvent)
    {
        if (stripeEvent.Data.Object is PaymentIntent pi)
            return pi.Id;

        if (stripeEvent.Data.Object is Session session)
            return session.PaymentIntentId;

        return null;
    }

    private async Task HandleRefundWebhookAsync(Event stripeEvent, string eventId, string eventType)
    {
        var (refundId, providerPaymentId, providerStatus, amount, _, returnRequestId) = ExtractRefundData(stripeEvent, eventType);
        var shouldSendRefundEmail = false;
        Guid? completedReturnId = null;

        await using var tx = await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            var entity = await _db.ReturnRequests
                .Include(r => r.Events)
                .FirstOrDefaultAsync(r =>
                    (!string.IsNullOrWhiteSpace(refundId) && r.ProviderRefundId == refundId)
                    || (returnRequestId.HasValue && r.Id == returnRequestId.Value));

            if (entity is not null)
            {
                entity.ProviderRefundId ??= refundId;
                entity.ProviderRefundStatus = providerStatus;
                entity.UpdatedAt = DateTime.UtcNow;

                var normalizedProviderStatus = (providerStatus ?? string.Empty).Trim().ToLowerInvariant();
                var isSucceeded = eventType is "refund.succeeded" or "charge.refunded"
                    || normalizedProviderStatus is "succeeded" or "success";
                var isFailed = eventType == "refund.failed"
                    || normalizedProviderStatus is "failed" or "canceled" or "cancelled";

                if (isSucceeded)
                {
                    var refundedAmount = amount ?? entity.FinalRefundAmount ?? entity.EstimatedRefundAmount;
                    var wasAlreadyCompleted = entity.RefundStatus is ReturnRefundStatus.Full or ReturnRefundStatus.Partial;
                    entity.FinalRefundAmount = refundedAmount;
                    entity.RefundStatus = refundedAmount < entity.EstimatedRefundAmount ? ReturnRefundStatus.Partial : ReturnRefundStatus.Full;
                    entity.Status = ReturnStatus.Completed;
                    entity.ClosedAt ??= DateTime.UtcNow;

                    if (!wasAlreadyCompleted)
                    {
                        entity.Events.Add(new ReturnRequestEvent
                        {
                            Id = Guid.NewGuid(),
                            ReturnRequestId = entity.Id,
                            Type = ReturnEventType.RefundCompleted,
                            Message = $"Refund succeeded. RefundId={entity.ProviderRefundId}, status={providerStatus}.",
                            Actor = "stripe-webhook",
                            CreatedAt = DateTime.UtcNow,
                        });
                        shouldSendRefundEmail = true;
                        completedReturnId = entity.Id;
                    }

                    var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == entity.OrderId);
                    if (order is not null)
                    {
                        if (entity.RefundStatus == ReturnRefundStatus.Full)
                            order.PaymentStatus = PaymentStatus.Refunded;
                        else
                            order.PaymentStatus = PaymentStatus.PartiallyRefunded;

                        order.UpdatedAt = DateTime.UtcNow;
                    }
                }
                else if (isFailed)
                {
                    var isAlreadyCompleted = entity.RefundStatus is ReturnRefundStatus.Full or ReturnRefundStatus.Partial;
                    if (!isAlreadyCompleted)
                    {
                        entity.RefundStatus = ReturnRefundStatus.Failed;
                        entity.Events.Add(new ReturnRequestEvent
                        {
                            Id = Guid.NewGuid(),
                            ReturnRequestId = entity.Id,
                            Type = ReturnEventType.RefundCompleted,
                            Message = $"Refund failed. RefundId={entity.ProviderRefundId}, status={providerStatus}.",
                            Actor = "stripe-webhook",
                            CreatedAt = DateTime.UtcNow,
                        });
                    }
                }
                else
                {
                    // refund.created / refund.updated / charge.refund.updated
                    // to są eventy stanu przejściowego i nie oznaczają ani sukcesu, ani porażki.
                    // Jeśli refund jest już zakończony, nie cofamy statusu do Pending.
                    var isTerminal = entity.RefundStatus is ReturnRefundStatus.Full or ReturnRefundStatus.Partial or ReturnRefundStatus.Failed;
                    if (!isTerminal)
                    {
                        entity.RefundStatus = ReturnRefundStatus.Pending;

                        var hasPendingEvent = entity.Events.Any(e =>
                            e.Type == ReturnEventType.RefundRequested
                            && e.Message.Contains(entity.ProviderRefundId ?? string.Empty));

                        if (!hasPendingEvent)
                        {
                            entity.Events.Add(new ReturnRequestEvent
                            {
                                Id = Guid.NewGuid(),
                                ReturnRequestId = entity.Id,
                                Type = ReturnEventType.RefundRequested,
                                Message = $"Refund update received. RefundId={entity.ProviderRefundId}, status={providerStatus}.",
                                Actor = "stripe-webhook",
                                CreatedAt = DateTime.UtcNow,
                            });
                        }
                    }
                }

                if (!string.IsNullOrWhiteSpace(providerPaymentId))
                {
                    var payment = await _db.Payments
                        .Where(p => p.Provider == PaymentProvider.Stripe && p.ProviderPaymentId == providerPaymentId)
                        .OrderByDescending(p => p.CreatedAt)
                        .FirstOrDefaultAsync();

                    if (payment is not null)
                    {
                        payment.Status = entity.RefundStatus == ReturnRefundStatus.Failed
                            ? PaymentStatus.Failed
                            : entity.RefundStatus == ReturnRefundStatus.Pending
                                ? PaymentStatus.Paid
                                : entity.RefundStatus is ReturnRefundStatus.Full
                                    ? PaymentStatus.Refunded
                                    : PaymentStatus.PartiallyRefunded;
                        payment.UpdatedAt = DateTime.UtcNow;
                    }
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
        catch
        {
            await tx.RollbackAsync();
            throw;
        }

        if (shouldSendRefundEmail && completedReturnId.HasValue)
        {
            var returnEntity = await _db.ReturnRequests
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == completedReturnId.Value);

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
                // Brak retry/outbox na tym etapie - webhook nie powinien się wywracać na błędzie SMTP.
            }
        }
    }

    private async Task ExecuteWithSerializableRetryAsync(Func<Task> operation, int maxAttempts = 3)
    {
        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            try
            {
                await operation();
                return;
            }
            catch (Exception ex) when (attempt < maxAttempts && IsRetryableWebhookException(ex))
            {
                await Task.Delay(TimeSpan.FromMilliseconds(50 * attempt));
            }
        }
    }

    private static bool IsRetryableWebhookException(Exception ex)
    {
        if (ex is DbUpdateConcurrencyException)
            return true;

        if (ex is DbUpdateException dbEx && dbEx.InnerException is PostgresException pgEx)
            return pgEx.SqlState is "40001" or "40P01";

        return ex is PostgresException postgres && postgres.SqlState is "40001" or "40P01";
    }

    private static (string? RefundId, string? ProviderPaymentId, string ProviderStatus, decimal? Amount, string? Currency, Guid? ReturnRequestId)
        ExtractRefundData(Event stripeEvent, string eventType)
    {
        if (stripeEvent.Data.Object is Refund refund)
        {
            Guid? returnRequestId = null;
            if (refund.Metadata is not null
                && refund.Metadata.TryGetValue("returnRequestId", out var returnRequestRaw)
                && Guid.TryParse(returnRequestRaw, out var parsedReturnId))
            {
                returnRequestId = parsedReturnId;
            }

            return (
                refund.Id,
                refund.PaymentIntentId,
                refund.Status ?? "unknown",
                Convert.ToDecimal(refund.Amount) / 100m,
                refund.Currency,
                returnRequestId);
        }

        if (stripeEvent.Data.Object is Charge charge)
        {
            var latestRefund = charge.Refunds?.Data?.OrderByDescending(r => r.Created).FirstOrDefault();

            Guid? returnRequestId = null;
            if (latestRefund?.Metadata is not null
                && latestRefund.Metadata.TryGetValue("returnRequestId", out var returnRequestRaw)
                && Guid.TryParse(returnRequestRaw, out var parsedReturnId))
            {
                returnRequestId = parsedReturnId;
            }

            return (
                latestRefund?.Id,
                charge.PaymentIntentId,
                latestRefund?.Status ?? (eventType == "charge.refunded" ? "succeeded" : "unknown"),
                Convert.ToDecimal(charge.AmountRefunded) / 100m,
                charge.Currency,
                returnRequestId);
        }

        throw new StripeWebhookPayloadException($"Unsupported Stripe refund payload: {stripeEvent.Data.Object?.GetType().Name}");
    }

    private async Task CloseAndClearCartAsync(Guid? cartId)
    {
        if (cartId is null) return;

        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId.Value);

        if (cart is null) return;

        if (cart.Items.Count > 0)
        {
            _db.CartItems.RemoveRange(cart.Items);
            cart.Items.Clear();
        }

        cart.UpdatedAt = DateTime.UtcNow;
        // NIE robimy tu SaveChanges — zapis jest kontrolowany przez webhook (transakcja)
    }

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
            Metadata = request.Metadata
        };

        var refund = await service.CreateAsync(createOptions);

        return new RefundPaymentResponse
        {
            RefundId = refund.Id,
            ProviderPaymentId = request.ProviderPaymentId,
            Status = refund.Status ?? "unknown",
            Amount = Convert.ToDecimal(refund.Amount) / 100m,
            Currency = (refund.Currency ?? request.Currency).ToUpperInvariant()
        };
    }
}