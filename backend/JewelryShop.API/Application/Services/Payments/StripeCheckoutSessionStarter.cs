using JewelryShop.API.Application.DTOs.Payments;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using Stripe.Checkout;

namespace JewelryShop.API.Application.Services.Payments;

public sealed class StripeCheckoutSessionStarter
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public StripeCheckoutSessionStarter(AppDbContext db, IConfiguration config)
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

        if (order.Status != OrderStatus.Pending)
            throw new InvalidOrderStatusForPaymentException(order.Id, order.Status.ToString());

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
                            && r.ReservedUntil > now
                            && r.OrderId != order.Id)
                .SumAsync(r => (int?)r.Quantity) ?? 0;

            var effectiveAvailable = available - reservedElsewhere;
            if (effectiveAvailable < item.Quantity)
                throw new NotEnoughStockException(item.ProductVariantId, item.Quantity, effectiveAvailable, 0);

            var existingReservation = order.StockReservations
          .FirstOrDefault(r =>
        r.ProductVariantId == item.ProductVariantId &&
        r.Status == StockReservationStatus.Reserved &&
        r.ReservedUntil > now);

            var reservedForThisOrder =
                existingReservation is not null
                && existingReservation.Status == StockReservationStatus.Reserved
                && existingReservation.ReservedUntil > now
                    ? existingReservation.Quantity
                    : 0;

            var missingReservationQuantity = item.Quantity - reservedForThisOrder;
            if (missingReservationQuantity <= 0)
                continue;

            if (existingReservation is not null)
            {
                existingReservation.Quantity = item.Quantity;
                existingReservation.Status = StockReservationStatus.Reserved;
                existingReservation.ReservedUntil = now.AddMinutes(15);
                existingReservation.UpdatedAt = now;
            }
            else
            {
                _db.OrderStockReservations.Add(new OrderStockReservation
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    ProductVariantId = item.ProductVariantId,
                    Quantity = item.Quantity,
                    Status = StockReservationStatus.Reserved,
                    ReservedUntil = now.AddMinutes(15),
                    UpdatedAt = now,
                    CreatedAt = now
                });
            }


            hasReservationChanges = true;
        }

        if (hasReservationChanges)
            await _db.SaveChangesAsync();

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

        if (order.ShippingAmount > 0m)
        {
            lineItems.Add(new SessionLineItemOptions
            {
                Quantity = 1,
                PriceData = new SessionLineItemPriceDataOptions
                {
                    Currency = currency,
                    UnitAmount = (long)Math.Round(order.ShippingAmount * 100m),
                    ProductData = new SessionLineItemPriceDataProductDataOptions
                    {
                        Name = string.IsNullOrWhiteSpace(order.ShippingMethodName)
                            ? "Koszt dostawy"
                            : $"Dostawa: {order.ShippingMethodName}",
                        Description = order.ShippingCarrier
                    }
                }
            });
        } 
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
}
