using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Email;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;
using System.Data;
using System.Security.Cryptography;

namespace JewelryShop.API.Application.Services.Orders;

public sealed class OrderService : IOrderService
{
    private readonly AppDbContext _db;
    private readonly ICartService _cartService;
    private readonly IEmailSender _emailSender;

    public OrderService(AppDbContext db, ICartService cartService, IEmailSender emailSender)
    {
        _db = db;
        _cartService = cartService;
        _emailSender = emailSender;
    }

    public async Task<OrderDetailsResponse?> GetOrderPublicAsync(Guid orderId, string token)
    {
        if (string.IsNullOrWhiteSpace(token))
            return null;

        var order = await LoadOrderQuery().FirstOrDefaultAsync(o => o.Id == orderId);
        if (order is null)
            return null;

        if (!CryptographicOperations.FixedTimeEquals(
                System.Text.Encoding.UTF8.GetBytes(order.PublicToken),
                System.Text.Encoding.UTF8.GetBytes(token)))
            return null;

        if (DateTime.UtcNow > order.PublicTokenExpiresAt)
            return null;

        return await MapOrderAsync(order);
    }

    public async Task<OrderDetailsResponse> CheckoutAsync(Guid? userId, Guid? cartIdFromCookie, CheckoutOrderRequest request)
    {
        var email = (request.CustomerEmail ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email))
            throw new ArgumentException("CustomerEmail is required.");

        if (string.IsNullOrWhiteSpace(request.ShippingMethodCode))
            throw new ArgumentException("ShippingMethodCode is required.");

        var shippingMethod = await _db.ShippingMethods
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Code == request.ShippingMethodCode && x.IsActive);

        if (shippingMethod is null)
            throw new ArgumentException("Invalid shipping method.");

        var now = DateTime.UtcNow;

        AppUser? user = null;
        if (userId.HasValue)
        {
            user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
        }

        var (billingAddress, shippingAddress) = ResolveCheckoutAddresses(request, user);

        var resolvedCart = await _cartService.ResolveCurrentCartEntityAsync(
            userId,
            cartIdFromCookie,
            createIfMissing: false);

        await using var transaction = await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var cart = await _db.Carts
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
            .FirstOrDefaultAsync(c => c.Id == resolvedCart.Id);

        if (cart is null)
            throw new CartNotFoundException(resolvedCart.Id);

        var existingPendingOrder = await FindExistingPendingOrderForCartAsync(cart.Id);

        if (cart.IsCheckedOut)
            throw new InvalidOperationException("Cart has already been checked out.");

        if (cart.Items.Count == 0)
            throw new CartEmptyException(cart.Id);

        decimal subtotal = 0m;
        int qty = 0;

        foreach (var item in cart.Items)
        {
            if (item.ProductVariant is null)
                throw new VariantNotFoundException(item.ProductVariantId);

            if (item.Quantity <= 0)
                throw new InvalidQuantityException($"Invalid quantity: {item.Quantity}");

            var variantData = await _db.ProductVariants
                .AsNoTracking()
                .Where(v => v.Id == item.ProductVariantId)
                .Select(v => new
                {
                    ProductIsActive = v.Product.IsActive,
                    Available = v.InventoryItem != null ? v.InventoryItem.Quantity : 0,
                    ProductName = v.Product.Name,
                    v.Sku,
                    v.Size,
                    v.Material,
                    v.Color
                })
                .FirstOrDefaultAsync();

            if (variantData is null)
                throw new VariantNotFoundException(item.ProductVariantId);

            if (!variantData.ProductIsActive)
                throw new InactiveProductException("Product is inactive.");

            var reservedElsewhere = await _db.OrderStockReservations
                .AsNoTracking()
                .Where(r =>
                    r.ProductVariantId == item.ProductVariantId &&
                    r.Status == StockReservationStatus.Reserved &&
                    r.ReservedUntil > now)
                .SumAsync(r => (int?)r.Quantity) ?? 0;

            var effectiveAvailable = variantData.Available - reservedElsewhere;

            if (item.Quantity > effectiveAvailable)
            {
                throw new NotEnoughStockException(
                    variantId: item.ProductVariantId,
                    requested: item.Quantity,
                    available: effectiveAvailable,
                    currentInCart: item.Quantity
                );
            }

            subtotal += item.UnitPrice * item.Quantity;
            qty += item.Quantity;
        }

        var shippingAmount =
            shippingMethod.FreeShippingThreshold.HasValue &&
            subtotal >= shippingMethod.FreeShippingThreshold.Value
                ? 0m
                : shippingMethod.Price;
        if (existingPendingOrder is not null)
        {
            existingPendingOrder.UserId = userId;
            existingPendingOrder.CustomerEmail = email;
            existingPendingOrder.CustomerName = string.IsNullOrWhiteSpace(request.CustomerName)
                ? null
                : request.CustomerName.Trim();
            existingPendingOrder.ShippingMethodCode = shippingMethod.Code;
            existingPendingOrder.ShippingMethodName = shippingMethod.Name;
            existingPendingOrder.ShippingCarrier = shippingMethod.Carrier;
            existingPendingOrder.SubtotalAmount = subtotal;
            existingPendingOrder.ShippingAmount = shippingAmount;
            existingPendingOrder.TotalAmount = subtotal + shippingAmount;
            existingPendingOrder.TotalQuantity = qty;
            existingPendingOrder.BillingAddress = MapAddress(billingAddress);
            existingPendingOrder.ShippingAddress = MapAddress(shippingAddress);
            existingPendingOrder.UpdatedAt = now;

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();

            return await MapOrderDetailsAsync(existingPendingOrder.Id);
        }
        var order = new Order
        {
            Id = Guid.NewGuid(),
            OrderNumber = GenerateOrderNumber(now),
            Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Pending,
            FulfillmentStatus = FulfillmentStatus.Unfulfilled,
            Currency = "EUR",
            SubtotalAmount = subtotal,
            ShippingAmount = shippingAmount,
            DiscountAmount = 0m,
            TotalAmount = subtotal + shippingAmount,
            TotalQuantity = qty,
            CartId = cart.Id,
            UserId = userId,
            CustomerEmail = email,
            CustomerName = string.IsNullOrWhiteSpace(request.CustomerName) ? null : request.CustomerName.Trim(),
            ShippingMethodCode = shippingMethod.Code,
            ShippingMethodName = shippingMethod.Name,
            ShippingCarrier = shippingMethod.Carrier,
            BillingAddress = MapAddress(billingAddress),
            ShippingAddress = MapAddress(shippingAddress),
            PublicToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)),
            PublicTokenExpiresAt = now.AddDays(14),
            CreatedAt = now,
            UpdatedAt = null
        };

        _db.Orders.Add(order);

        _db.OrderStatusHistory.Add(new OrderStatusHistory
        {
            Id = Guid.NewGuid(),
            OrderId = order.Id,
            Field = nameof(Order.Status),
            OldValue = null,
            NewValue = order.Status.ToString(),
            Comment = "Order created from checkout.",
            ChangedBy = "system",
            CreatedAt = now
        });

        foreach (var ci in cart.Items)
        {
            var variantSnapshot = await _db.ProductVariants
                .AsNoTracking()
                .Where(v => v.Id == ci.ProductVariantId)
                .Select(v => new
                {
                    ProductName = v.Product.Name,
                    v.Sku,
                    v.Size,
                    v.Material,
                    v.Color
                })
                .FirstOrDefaultAsync();

            if (variantSnapshot is null)
                throw new VariantNotFoundException(ci.ProductVariantId);

            _db.OrderItems.Add(new OrderItem
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                ProductVariantId = ci.ProductVariantId,
                Quantity = ci.Quantity,
                UnitPriceSnapshot = ci.UnitPrice,
                LineTotalSnapshot = ci.UnitPrice * ci.Quantity,
                SkuSnapshot = variantSnapshot.Sku,
                ProductNameSnapshot = variantSnapshot.ProductName,
                VariantAttributesSnapshot = $"{variantSnapshot.Size} {variantSnapshot.Material} {variantSnapshot.Color}".Trim(),
                CreatedAt = now
            });

            _db.OrderStockReservations.Add(new OrderStockReservation
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                ProductVariantId = ci.ProductVariantId,
                Quantity = ci.Quantity,
                Status = StockReservationStatus.Reserved,
                ReservedUntil = now.AddMinutes(15),
                CreatedAt = now
            });
        }

        if (user is not null)
        {
            var hasDefaultAddress = HasUserDefaultAddress(user);
            if (request.SaveAsDefaultAddress || !hasDefaultAddress)
            {
                ApplyDefaultAddress(user, shippingAddress);
                user.UpdatedAt = now;
            }
        }

        cart.IsCheckedOut = true;
        cart.UpdatedAt = now;

        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        if (!string.IsNullOrWhiteSpace(order.CustomerEmail))
        {
            try
            {
                await _emailSender.SendOrderPendingPaymentAsync(order.CustomerEmail, order.Id, order.PublicToken);
            }
            catch
            {
            }
        }

        return await MapOrderDetailsAsync(order.Id);
    }

    public async Task<OrderDetailsResponse?> GetOrderForUserAsync(Guid orderId, Guid userId, bool isAdmin)
    {
        var order = await LoadOrderQuery()
            .Where(o => o.Id == orderId && (isAdmin || o.UserId == userId))
            .FirstOrDefaultAsync();

        return order is null ? null : await MapOrderAsync(order);
    }

    private IQueryable<Order> LoadOrderQuery()
    {
        return _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                        .ThenInclude(p => p.Images)
            .Include(o => o.Shipments)
            .Include(o => o.StatusHistory.OrderByDescending(h => h.CreatedAt));
    }

    private async Task<OrderDetailsResponse> MapOrderDetailsAsync(Guid orderId)
    {
        var order = await LoadOrderQuery().FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new OrderNotFoundException(orderId);

        return await MapOrderAsync(order);
    }

    private async Task<Order?> FindExistingPendingOrderForCartAsync(Guid cartId)
    {
        return await _db.Orders
            .AsNoTracking()
            .Where(o => o.CartId == cartId)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync(o =>
                o.Status == OrderStatus.Pending &&
                o.PaymentStatus != PaymentStatus.Paid &&
                o.PaymentStatus != PaymentStatus.Refunded &&
                o.PaymentStatus != PaymentStatus.PartiallyRefunded);
    }

    private static (OrderAddressDto BillingAddress, OrderAddressDto ShippingAddress)
        ResolveCheckoutAddresses(CheckoutOrderRequest request, AppUser? user)
    {
        if (request.UseDefaultAddress)
        {
            if (user is null || !HasUserDefaultAddress(user))
                throw new ArgumentException("Default address is not available for this user.");

            var defaultAddress = MapDefaultAddress(user);
            return (defaultAddress, defaultAddress);
        }

        if (request.BillingAddress is null || request.ShippingAddress is null)
            throw new ArgumentException("BillingAddress and ShippingAddress are required.");

        return (request.BillingAddress, request.ShippingAddress);
    }

    private static bool HasUserDefaultAddress(AppUser user)
    {
        return !string.IsNullOrWhiteSpace(user.DefaultAddressFullName)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressLine1)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressPostalCode)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressCity)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressCountry);
    }

    private static OrderAddressDto MapDefaultAddress(AppUser user)
    {
        return new OrderAddressDto
        {
            FullName = user.DefaultAddressFullName!,
            Company = user.DefaultAddressCompany,
            Line1 = user.DefaultAddressLine1!,
            Line2 = user.DefaultAddressLine2,
            PostalCode = user.DefaultAddressPostalCode!,
            City = user.DefaultAddressCity!,
            Country = user.DefaultAddressCountry!,
            Region = user.DefaultAddressRegion,
            Phone = user.DefaultAddressPhone
        };
    }

    private static void ApplyDefaultAddress(AppUser user, OrderAddressDto address)
    {
        user.DefaultAddressFullName = address.FullName?.Trim();
        user.DefaultAddressCompany = address.Company?.Trim();
        user.DefaultAddressLine1 = address.Line1?.Trim();
        user.DefaultAddressLine2 = address.Line2?.Trim();
        user.DefaultAddressPostalCode = address.PostalCode?.Trim();
        user.DefaultAddressCity = address.City?.Trim();
        user.DefaultAddressCountry = address.Country?.Trim();
        user.DefaultAddressRegion = address.Region?.Trim();
        user.DefaultAddressPhone = address.Phone?.Trim();
    }

    private static OrderAddress MapAddress(OrderAddressDto dto)
    {
        return new OrderAddress
        {
            FullName = dto.FullName,
            Company = dto.Company,
            Line1 = dto.Line1,
            Line2 = dto.Line2,
            PostalCode = dto.PostalCode,
            City = dto.City,
            Country = dto.Country,
            Region = dto.Region,
            Phone = dto.Phone
        };
    }

    private static bool CanRetryPayment(Order order)
    {
        return order.Status == OrderStatus.Pending
            && order.PaymentStatus != PaymentStatus.Paid
            && order.PaymentStatus != PaymentStatus.Refunded
            && order.PaymentStatus != PaymentStatus.PartiallyRefunded;
    }

    private static bool CanCancelOrder(Order order)
    {
        return order.Status == OrderStatus.Pending
            && order.FulfillmentStatus < FulfillmentStatus.Shipped;
    }

    private static OrderAddressDto MapAddressDto(OrderAddress address)
    {
        return new OrderAddressDto
        {
            FullName = address.FullName,
            Company = address.Company,
            Line1 = address.Line1,
            Line2 = address.Line2,
            PostalCode = address.PostalCode,
            City = address.City,
            Country = address.Country,
            Region = address.Region,
            Phone = address.Phone
        };
    }

    private static string GenerateOrderNumber(DateTime now)
    {
        return $"JS-{now:yyyyMMdd}-{RandomNumberGenerator.GetInt32(100000, 999999)}";
    }

    private async Task<OrderDetailsResponse> MapOrderAsync(Order order)
    {
        var activeReturnStatuses = new[]
        {
            ReturnStatus.Requested,
            ReturnStatus.Approved,
            ReturnStatus.InTransit,
            ReturnStatus.Received,
            ReturnStatus.Inspected,
            ReturnStatus.Completed
        };

        var alreadyRequestedByItem = await _db.ReturnRequestLines
            .AsNoTracking()
            .Where(l => l.ReturnRequest.OrderId == order.Id
                        && activeReturnStatuses.Contains(l.ReturnRequest.Status))
            .GroupBy(l => l.OrderItemId)
            .Select(g => new
            {
                OrderItemId = g.Key,
                Quantity = g.Sum(x => x.QuantityRequested)
            })
            .ToDictionaryAsync(x => x.OrderItemId, x => x.Quantity);

        return new OrderDetailsResponse
        {
            Id = order.Id,
            OrderNumber = order.OrderNumber,
            Status = order.Status.ToString(),
            PaymentStatus = order.PaymentStatus.ToString(),
            FulfillmentStatus = order.FulfillmentStatus.ToString(),
            Currency = order.Currency,
            SubtotalAmount = order.SubtotalAmount,
            ShippingAmount = order.ShippingAmount,
            DiscountAmount = order.DiscountAmount,
            TotalAmount = order.TotalAmount,
            TotalQuantity = order.TotalQuantity,
            CreatedAt = order.CreatedAt,
            PaidAt = order.PaidAt,
            CustomerEmail = order.CustomerEmail,
            CustomerName = order.CustomerName,
            ShippingMethodCode = order.ShippingMethodCode,
            ShippingMethodName = order.ShippingMethodName,
            ShippingCarrier = order.ShippingCarrier,
            CanRetryPayment = CanRetryPayment(order),
            CanCancel = CanCancelOrder(order),
            BillingAddress = MapAddressDto(order.BillingAddress),
            ShippingAddress = MapAddressDto(order.ShippingAddress),
            Shipments = order.Shipments.Select(s => new OrderShipmentResponse
            {
                Id = s.Id,
                Carrier = s.Carrier,
                ServiceCode = s.ServiceCode,
                TrackingNumber = s.TrackingNumber,
                TrackingUrl = s.TrackingUrl,
                Status = s.Status.ToString(),
                ShippedAt = s.ShippedAt,
                DeliveredAt = s.DeliveredAt
            }).ToList(),
            History = order.StatusHistory
                .OrderByDescending(h => h.CreatedAt)
                .Select(h => new OrderStatusHistoryResponse
                {
                    Id = h.Id,
                    Field = h.Field,
                    OldValue = h.OldValue,
                    NewValue = h.NewValue,
                    Comment = h.Comment,
                    ChangedBy = h.ChangedBy,
                    CreatedAt = h.CreatedAt
                })
                .ToList(),
            Items = order.Items.Select(i => new OrderItemResponse
            {
                Id = i.Id,
                ProductVariantId = i.ProductVariantId,
                Quantity = i.Quantity,
                RemainingReturnableQuantity = Math.Max(i.Quantity - alreadyRequestedByItem.GetValueOrDefault(i.Id, 0), 0),
                UnitPriceSnapshot = i.UnitPriceSnapshot,
                LineTotalSnapshot = i.LineTotalSnapshot,
                ProductNameSnapshot = i.ProductNameSnapshot,
                SkuSnapshot = i.SkuSnapshot,
                VariantAttributesSnapshot = i.VariantAttributesSnapshot,
                ProductSlug = i.ProductVariant?.Product?.Slug,
                MainImageUrl = i.ProductVariant?.Product?.Images
                    .OrderBy(img => img.IsMain ? 0 : 1)
                    .ThenBy(img => img.SortOrder)
                    .Select(img => img.Url)
                    .FirstOrDefault()
            }).ToList()
        };
    }
}