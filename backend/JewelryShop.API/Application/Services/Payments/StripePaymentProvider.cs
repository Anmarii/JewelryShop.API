using JewelryShop.API.Application.DTOs.Payments;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Stripe;
using Stripe.Checkout;
using System.Data;

namespace JewelryShop.API.Application.Services.Payments;

public class StripePaymentProvider : IPaymentProvider
{
    public string Name => "stripe";

    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public StripePaymentProvider(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public async Task<StartPaymentResponse> StartAsync(StartPaymentRequest request)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.StockReservations)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId);

        if (order is null)
            throw new OrderNotFoundException(request.OrderId);

        if (order.Status != OrderStatus.PendingPayment)
            throw new InvalidOrderStatusForPaymentException(order.Id, order.Status.ToString());

        // 1) Rezerwacje stocku jeśli brak aktywnych (Twoja logika - przeniesiona prawie 1:1)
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

                var effectiveAvailable = available - reservedElsewhere;

                if (effectiveAvailable < item.Quantity)
                    throw new NotEnoughStockException(item.ProductVariantId, item.Quantity, effectiveAvailable, 0);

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

        // 2) Utwórz Payment w DB (rekord próby płatności)
        var payment = new Payment
        {
            Id = Guid.NewGuid(),
            OrderId = order.Id,
            Provider = PaymentProvider.Stripe,
            Status = PaymentStatus.Created,
            Currency = order.Currency,
            Amount = order.TotalAmount,
            CreatedAt = DateTime.UtcNow
        };
        _db.Payments.Add(payment);
        await _db.SaveChangesAsync();

        // 3) Stripe Checkout Session
        var frontendBaseUrl = _config["Payments:FrontendBaseUrl"]?.TrimEnd('/') ?? "http://localhost:3000";
        var successUrl = $"{frontendBaseUrl}/checkout/success?orderId={order.Id}";
        var cancelUrl = $"{frontendBaseUrl}/checkout/cancel?orderId={order.Id}";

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

            // Klarna przez Stripe: zwykle wystarczy włączyć metodę w Stripe Dashboard.
            // Najbezpieczniej: pozwól Stripe dobrać metody automatycznie.
            AutomaticTax = new SessionAutomaticTaxOptions { Enabled = false },

            Metadata = new Dictionary<string, string>
            {
                ["orderId"] = order.Id.ToString(),
                ["paymentId"] = payment.Id.ToString()
            },

            ClientReferenceId = order.Id.ToString()
        };

        // Jeśli chcesz wymusić konkretne metody (np. card + klarna), można dodać:
        // options.PaymentMethodTypes = new List<string> { "card", "klarna" };
        // Ale wtedy musisz mieć Klarna aktywne i spełnione warunki. Na start lepiej auto.

        var service = new SessionService();
        var session = await service.CreateAsync(options);

        

        payment.ProviderSessionId = session.Id;
        payment.RedirectUrl = session.Url;
        payment.Status = PaymentStatus.RequiresAction;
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

        // Idempotencja (masz tabelę ProcessedWebhookEvents)
        var alreadyProcessed = await _db.ProcessedWebhookEvents
            .AsNoTracking()
            .AnyAsync(x => x.StripeEventId == eventId);

        if (alreadyProcessed)
            return;

        // Interesują nas realne “success” eventy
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

        // Wyciągnij metadata z obiektu
        string? orderIdRaw = null;
        string? paymentIdRaw = null;

        if (stripeEvent.Data.Object is Session s)
        {
            s.Metadata?.TryGetValue("orderId", out orderIdRaw);
            s.Metadata?.TryGetValue("paymentId", out paymentIdRaw);
        }
        else if (stripeEvent.Data.Object is PaymentIntent pi)
        {
            pi.Metadata?.TryGetValue("orderId", out orderIdRaw);
            pi.Metadata?.TryGetValue("paymentId", out paymentIdRaw);
        }

        if (!Guid.TryParse(orderIdRaw, out var orderId))
            throw new StripeWebhookPayloadException("Missing/invalid orderId in Stripe metadata.");

        Guid.TryParse(paymentIdRaw, out var paymentId);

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

            // Payment record (jeśli paymentId znane)
            Payment? payment = null;
            if (paymentId != Guid.Empty)
            {
                payment = await _db.Payments.FirstOrDefaultAsync(p => p.Id == paymentId);
            }

            // Jeśli order już Paid, tylko oznacz event jako processed
            if (order.Status == OrderStatus.Paid)
            {
                if (payment is not null)
                {
                    payment.Status = PaymentStatus.Succeeded;
                    payment.UpdatedAt = DateTime.UtcNow;
                }

                await CloseAndClearCartAsync(order.CartId, order.Id);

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

            // Konwersja rezerwacji do stocku (Twoja logika)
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

            var shouldCloseCart = false;
            if (order.Status == OrderStatus.PaymentHold)
            {
                shouldCloseCart = true;
            }
            else 
            {
                order.Status = OrderStatus.Paid;
                order.UpdatedAt = DateTime.UtcNow;
                shouldCloseCart = true;
            
                if (payment is not null)
            {
                payment.Status = PaymentStatus.Succeeded;
                payment.UpdatedAt = DateTime.UtcNow;
            }
            }

            if (shouldCloseCart)
            {
                await CloseAndClearCartAsync(order.CartId, order.Id);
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
    private async Task CloseAndClearCartAsync(Guid? cartId, Guid orderId)
    {
        if (cartId is null) return;

        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId.Value);

        if (cart is null) return;

        if (cart.Items.Count > 0)
        {
            _db.CartItems.RemoveRange(cart.Items); // pewne, niezależnie od zachowania trackingu
            cart.Items.Clear();
        }

        cart.UpdatedAt = DateTime.UtcNow;

        // Opcjonalnie: jeśli dodasz IsCheckedOut/CheckedOutAt/ConvertedOrderId,
        // ustawisz je tu. Na razie nie masz tych pól, więc pomijamy.
    }
}
