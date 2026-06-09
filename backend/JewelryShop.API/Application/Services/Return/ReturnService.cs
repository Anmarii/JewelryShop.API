using System.Linq.Expressions;
using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Payments;
using JewelryShop.API.Application.DTOs.Returns;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Application.Services.Payments;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Application.Services.Returns;

public class ReturnService : IReturnService
{
    private readonly AppDbContext _db;
    private readonly IStripeRefundClient _stripeRefundClient;

    public ReturnService(AppDbContext db, IStripeRefundClient stripeRefundClient)
    {
        _db = db;
        _stripeRefundClient = stripeRefundClient;
    }

    public async Task<ReturnRequestDetailsDto> CreateReturnRequestAsync(Guid userId, Guid orderId, CreateReturnRequestDto request)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order is null)
            throw new ReturnValidationException("Order was not found for current user.");

        if (order.PaymentStatus is not (PaymentStatus.Paid or PaymentStatus.PartiallyRefunded))
            throw new ReturnValidationException("Nie można zgłosić zwrotu dla zamówienia bez zrealizowanej płatności.");

        if (!order.PaidAt.HasValue)
            throw new ReturnValidationException("Nie można zgłosić zwrotu, ponieważ płatność nie została jeszcze zaksięgowana.");
        if (order.FulfillmentStatus != FulfillmentStatus.Delivered)
            throw new ReturnValidationException("Zwrot można zgłosić dopiero po dostarczeniu zamówienia.");
        var deliveredAt = await _db.Shipments
            .AsNoTracking()
            .Where(s => s.OrderId == order.Id && s.DeliveredAt.HasValue)
            .OrderByDescending(s => s.DeliveredAt)
            .Select(s => s.DeliveredAt)
            .FirstOrDefaultAsync();

        if (!deliveredAt.HasValue)
            throw new ReturnValidationException("Zwrot można zgosić po dostarczeniu przesyłki");
        var now = DateTime.UtcNow;
        var returnWindowEndsAt = deliveredAt.Value.AddDays(30);
        if (now > returnWindowEndsAt)
            throw new ReturnValidationException("Termin zwrotu minął. Zwrot można zgłosić do 30 dni od dostarczenia zamówienia.");

        var activeStatuses = new[]
        {
            ReturnStatus.Requested,
            ReturnStatus.Approved,
            ReturnStatus.InTransit,
            ReturnStatus.Received,
            ReturnStatus.Inspected,
            ReturnStatus.Completed,
        };

        var alreadyRequestedByItem = await _db.ReturnRequestLines
            .AsNoTracking()
            .Where(l => l.ReturnRequest.OrderId == order.Id
                        && activeStatuses.Contains(l.ReturnRequest.Status))
            .GroupBy(l => l.OrderItemId)
            .Select(g => new
            {
                OrderItemId = g.Key,
                Quantity = g.Sum(x => x.QuantityRequested)
            })
            .ToDictionaryAsync(x => x.OrderItemId, x => x.Quantity);

        var requestedInPayloadByItem = request.Lines
            .GroupBy(x => x.OrderItemId)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.QuantityRequested));

        foreach (var (orderItemId, requestedQty) in requestedInPayloadByItem)
        {
            var orderItem = order.Items.FirstOrDefault(i => i.Id == orderItemId)
                ?? throw new ReturnValidationException($"Order item '{orderItemId}' was not found in order.");

            alreadyRequestedByItem.TryGetValue(orderItemId, out var alreadyRequestedQty);
            var remainingQty = orderItem.Quantity - alreadyRequestedQty;

            if (requestedQty > remainingQty)
                throw new ReturnValidationException(
                    $"Order item '{orderItemId}' exceeds remaining returnable quantity. Remaining: {Math.Max(remainingQty, 0)}.");
        }

        var returnRequest = new ReturnRequest
        {
            Id = Guid.NewGuid(),
            OrderId = order.Id,
            UserId = userId,
            RmaNumber = $"RMA-{DateTime.UtcNow:yyyy}-{Random.Shared.Next(100000, 999999)}",
            Status = ReturnStatus.Requested,
            Reason = request.Reason.Trim(),
            CustomerComment = request.CustomerComment?.Trim(),
            RequestedAt = now,
            Currency = order.Currency,
            RefundStatus = ReturnRefundStatus.None,
            CreatedAt = now,
        };

        foreach (var line in request.Lines)
        {
            var orderItem = order.Items.FirstOrDefault(i => i.Id == line.OrderItemId)
                ?? throw new ReturnValidationException($"Order item '{line.OrderItemId}' was not found in order.");

            if (line.QuantityRequested < 1 || line.QuantityRequested > orderItem.Quantity)
                throw new ReturnValidationException($"Invalid quantity for order item '{line.OrderItemId}'.");

            Enum.TryParse<ReturnReasonCode>(line.ReasonCode, true, out var reasonCode);
            var refundValue = Math.Round(orderItem.UnitPriceSnapshot * line.QuantityRequested, 2);

            returnRequest.Lines.Add(new ReturnRequestLine
            {
                Id = Guid.NewGuid(),
                OrderItemId = orderItem.Id,
                ProductVariantId = orderItem.ProductVariantId,
                QuantityRequested = line.QuantityRequested,
                UnitPriceSnapshot = orderItem.UnitPriceSnapshot,
                LineRefundAmount = refundValue,
                ReasonCode = reasonCode,
                CustomerNote = line.CustomerNote?.Trim(),
                CreatedAt = now,
            });
        }

        returnRequest.EstimatedRefundAmount = returnRequest.Lines.Sum(l => l.LineRefundAmount ?? 0m);

        returnRequest.Events.Add(new ReturnRequestEvent
        {
            Id = Guid.NewGuid(),
            Type = ReturnEventType.Created,
            Message = "Return request created by customer.",
            Actor = "customer",
            CreatedAt = now,
        });

        _db.Add(returnRequest);
        await _db.SaveChangesAsync();

        return await GetRequiredDetails(returnRequest.Id);
    }

    public async Task<PagedResponse<ReturnRequestListItemDto>> GetMyReturnsAsync(Guid userId, int page, int pageSize)
    {
        page = page < 1 ? 1 : page;
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = _db.ReturnRequests.AsNoTracking()
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.RequestedAt);

        var total = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(ReturnListProjection)
            .ToListAsync();

        return new PagedResponse<ReturnRequestListItemDto>
        {
            Page = page,
            PageSize = pageSize,
            TotalItems = total,
            Items = items,
        };
    }

    public async Task<ReturnRequestDetailsDto?> GetMyReturnByIdAsync(Guid userId, Guid returnId)
    {
        var details = await ProjectDetails(_db.ReturnRequests.AsNoTracking().Where(r => r.Id == returnId && r.UserId == userId))
            .FirstOrDefaultAsync();

        return details;
    }

    public async Task<PagedResponse<ReturnRequestListItemDto>> GetAdminReturnsAsync(int page, int pageSize, string? status, string? search)
    {
        page = page < 1 ? 1 : page;
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.ReturnRequests.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<ReturnStatus>(status, true, out var parsed))
            query = query.Where(r => r.Status == parsed);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            var loweredTerm = term.ToLower();
            query = query.Where(r =>
                r.RmaNumber.ToLower().Contains(loweredTerm)
                || r.Order.OrderNumber.ToLower().Contains(loweredTerm)
                || (r.Order.CustomerName != null && r.Order.CustomerName.ToLower().Contains(loweredTerm))
                || r.Order.CustomerEmail.ToLower().Contains(loweredTerm));
        }

        query = query.OrderByDescending(r => r.RequestedAt);
        var total = await query.CountAsync();
        var items = await query.Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(ReturnListProjection)
            .ToListAsync();

        return new PagedResponse<ReturnRequestListItemDto>
        {
            Page = page,
            PageSize = pageSize,
            TotalItems = total,
            Items = items,
        };
    }

    public async Task<ReturnRequestDetailsDto?> GetAdminReturnByIdAsync(Guid returnId)
    {
        return await ProjectDetails(_db.ReturnRequests.AsNoTracking().Where(r => r.Id == returnId)).FirstOrDefaultAsync();
    }

    public async Task<ReturnRequestDetailsDto> UpdateStatusAsync(Guid returnId, UpdateReturnStatusDto request, string actor)
    {
        if (!Enum.TryParse<ReturnStatus>(request.Status, true, out var status))
            throw new ReturnValidationException("Invalid return status.");
        var entity = await _db.ReturnRequests
            .FirstOrDefaultAsync(r => r.Id == returnId)
            ?? throw new ReturnNotFoundException(returnId);

        if (!IsAllowedTransition(entity.Status, status))
            throw new ReturnValidationException($"Transition from '{entity.Status}' to '{status}' is not allowed.");
        var now = DateTime.UtcNow;
        entity.Status = status;
        entity.UpdatedAt = now;
        if (status == ReturnStatus.Approved)
            entity.ApprovedAt ??= now;
        if (status == ReturnStatus.Received)
            entity.ReceivedAt ??= now;
        if (status is ReturnStatus.Completed or ReturnStatus.Rejected or ReturnStatus.Cancelled)
            entity.ClosedAt ??= now;

        _db.ReturnRequestEvents.Add(new ReturnRequestEvent
        {
            Id = Guid.NewGuid(),
            ReturnRequestId = returnId,
            Type = status switch
            {
                ReturnStatus.Approved => ReturnEventType.Approved,
                ReturnStatus.Rejected => ReturnEventType.Rejected,
                ReturnStatus.InTransit => ReturnEventType.LabelGenerated,
                ReturnStatus.Received => ReturnEventType.PackageReceived,
                ReturnStatus.Inspected => ReturnEventType.InspectionPassed,
                ReturnStatus.Completed => ReturnEventType.Closed,
                ReturnStatus.Cancelled => ReturnEventType.Closed,
                _ => ReturnEventType.Created,
            },
            Message = request.Comment?.Trim() ?? $"Status changed to {status}.",
            Actor = actor,
            CreatedAt = now,
        });

        await _db.SaveChangesAsync();
        return await GetRequiredDetails(returnId);
    }

    public async Task<ReturnRequestDetailsDto> InspectLineAsync(Guid returnId, InspectReturnLineDto request, string actor)
    {
        var entity = await _db.ReturnRequests
            .Include(r => r.Lines)
            .Include(r => r.Events)
            .FirstOrDefaultAsync(r => r.Id == returnId)
            ?? throw new ReturnNotFoundException(returnId);

        var line = entity.Lines.FirstOrDefault(l => l.Id == request.LineId)
            ?? throw new ReturnValidationException("Return line not found.");

        line.QuantityApproved = request.QuantityApproved;
        line.QuantityReceived = request.QuantityReceived;
        line.LineRefundAmount = request.LineRefundAmount;
        if (Enum.TryParse<ReturnItemCondition>(request.Condition, true, out var condition))
            line.Condition = condition;
        line.InspectionNote = request.InspectionNote?.Trim();
        line.UpdatedAt = DateTime.UtcNow;

        entity.FinalRefundAmount = entity.Lines.Sum(x => x.LineRefundAmount ?? 0m);
        entity.Status = ReturnStatus.Inspected;
        entity.UpdatedAt = DateTime.UtcNow;

        entity.Events.Add(new ReturnRequestEvent
        {
            Id = Guid.NewGuid(),
            ReturnRequestId = entity.Id,
            Type = ReturnEventType.InspectionPassed,
            Message = $"Line {line.Id} inspected.",
            Actor = actor,
            CreatedAt = DateTime.UtcNow,
        });

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            _db.ChangeTracker.Clear();

            var returnStillExists = await _db.ReturnRequests
                .AsNoTracking()
                .AnyAsync(r => r.Id == returnId);

            if (!returnStillExists)
                throw new ReturnNotFoundException(returnId);

            var lineStillExists = await _db.ReturnRequestLines
                .AsNoTracking()
                .AnyAsync(l => l.ReturnRequestId == returnId && l.Id == request.LineId);

            if (!lineStillExists)
                throw new ReturnValidationException("Return line not found.");

            return await GetRequiredDetails(returnId);
        }

        return await GetRequiredDetails(returnId);
    }

    public async Task<ReturnRequestDetailsDto> TriggerRefundAsync(Guid returnId, TriggerRefundDto request, string actor)
    {
        var entity = await _db.ReturnRequests
            .Include(r => r.Events)
            .FirstOrDefaultAsync(r => r.Id == returnId)
            ?? throw new ReturnNotFoundException(returnId);

        if (entity.RefundStatus is ReturnRefundStatus.Pending or ReturnRefundStatus.Full or ReturnRefundStatus.Partial)
            throw new ReturnValidationException("Refund has already been requested or completed for this return.");

        if (entity.Status is ReturnStatus.Cancelled or ReturnStatus.Rejected or ReturnStatus.Completed)
            throw new ReturnValidationException("Refund cannot be triggered for cancelled, rejected or completed returns.");

        if (entity.Status != ReturnStatus.Inspected)
            throw new ReturnValidationException("Refund can be triggered only after inspection is completed.");

        var order = await _db.Orders
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == entity.OrderId)
            ?? throw new ReturnValidationException("Order for this return was not found.");

        if (order.PaymentStatus is not (PaymentStatus.Paid or PaymentStatus.PartiallyRefunded))
            throw new ReturnValidationException("Refund can be triggered only for paid orders.");

        var payment = await _db.Payments
            .Where(p => p.OrderId == entity.OrderId && p.Provider == PaymentProvider.Stripe)
            .OrderByDescending(p => p.PaidAt ?? p.CreatedAt)
            .ThenByDescending(p => p.CreatedAt)
            .FirstOrDefaultAsync();

        if (payment is null)
            throw new ReturnValidationException("Stripe payment record was not found for this order.");

        var providerPaymentId = payment.ProviderPaymentId;
        if (string.IsNullOrWhiteSpace(providerPaymentId) && !string.IsNullOrWhiteSpace(payment.ProviderSessionId))
        {
            providerPaymentId = await _stripeRefundClient.TryGetPaymentIntentIdFromSessionAsync(payment.ProviderSessionId);
            if (!string.IsNullOrWhiteSpace(providerPaymentId))
            {
                payment.ProviderPaymentId = providerPaymentId;
                payment.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync();
            }
        }

        if (string.IsNullOrWhiteSpace(providerPaymentId))
            throw new ReturnValidationException("Missing Stripe payment identifier for refund. Complete payment webhook first or ensure checkout session has PaymentIntent.");

        var amount = request.FinalRefundAmount ?? entity.FinalRefundAmount ?? entity.EstimatedRefundAmount;

        if (amount <= 0)
            throw new ReturnValidationException("Refund amount must be greater than zero.");

        var refundResponse = await _stripeRefundClient.RefundAsync(new RefundPaymentRequest
        {
            ProviderPaymentId = providerPaymentId,
            Amount = amount,
            Currency = entity.Currency,
            Reason = "requested_by_customer",
            Metadata = new Dictionary<string, string>
            {
                ["orderId"] = entity.OrderId.ToString(),
                ["returnRequestId"] = entity.Id.ToString()
            }
        });

        entity.FinalRefundAmount = amount;
        entity.ProviderRefundId = refundResponse.RefundId;
        entity.ProviderRefundStatus = refundResponse.Status;
        entity.RefundStatus = ReturnRefundStatus.Pending;
        if (entity.Status != ReturnStatus.Inspected)
            entity.Status = ReturnStatus.Received;
        entity.ReceivedAt ??= DateTime.UtcNow;
        entity.UpdatedAt = DateTime.UtcNow;

        entity.Events.Add(new ReturnRequestEvent
        {
            Id = Guid.NewGuid(),
            ReturnRequestId = entity.Id,
            Type = ReturnEventType.RefundRequested,
            Message = request.Comment?.Trim() ?? $"Refund requested in Stripe. RefundId={refundResponse.RefundId}, amount={amount:0.00} {entity.Currency}.",
            Actor = actor,
            CreatedAt = DateTime.UtcNow,
        });

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            _db.ChangeTracker.Clear();

            var current = await _db.ReturnRequests
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == returnId)
                ?? throw new ReturnNotFoundException(returnId);

            if (current.RefundStatus is ReturnRefundStatus.Pending or ReturnRefundStatus.Full or ReturnRefundStatus.Partial
                || string.Equals(current.ProviderRefundId, refundResponse.RefundId, StringComparison.Ordinal)
                || !string.IsNullOrWhiteSpace(current.ProviderRefundId)
                || !string.IsNullOrWhiteSpace(current.ProviderRefundStatus))
            {
                return await GetRequiredDetails(returnId);
            }

            var reconcileAt = DateTime.UtcNow;
            await _db.ReturnRequests
                .Where(r => r.Id == returnId && r.RefundStatus == ReturnRefundStatus.None && r.ProviderRefundId == null)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(r => r.FinalRefundAmount, amount)
                    .SetProperty(r => r.ProviderRefundId, refundResponse.RefundId)
                    .SetProperty(r => r.ProviderRefundStatus, refundResponse.Status)
                    .SetProperty(r => r.RefundStatus, ReturnRefundStatus.Pending)
                    .SetProperty(r => r.ReceivedAt, r => r.ReceivedAt ?? reconcileAt)
                    .SetProperty(r => r.UpdatedAt, reconcileAt));

            return await GetRequiredDetails(returnId);
        }

        return await GetRequiredDetails(returnId);
    }

    public async Task CancelByCustomerAsync(Guid userId, Guid returnId)
    {
        var entity = await _db.ReturnRequests.Include(r => r.Events)
            .FirstOrDefaultAsync(r => r.Id == returnId && r.UserId == userId)
            ?? throw new ReturnNotFoundException(returnId);

        if (entity.Status is ReturnStatus.Completed or ReturnStatus.Rejected)
            throw new ReturnValidationException("This return cannot be cancelled anymore.");

        entity.Status = ReturnStatus.Cancelled;
        entity.ClosedAt = DateTime.UtcNow;
        entity.UpdatedAt = DateTime.UtcNow;

        entity.Events.Add(new ReturnRequestEvent
        {
            Id = Guid.NewGuid(),
            ReturnRequestId = entity.Id,
            Type = ReturnEventType.Closed,
            Message = "Return request cancelled by customer.",
            Actor = "customer",
            CreatedAt = DateTime.UtcNow,
        });

        await _db.SaveChangesAsync();
    }

    private static readonly Expression<Func<ReturnRequest, ReturnRequestListItemDto>> ReturnListProjection = r => new ReturnRequestListItemDto
    {
        Id = r.Id,
        OrderId = r.OrderId,
        RmaNumber = r.RmaNumber,
        CustomerName = r.Order.CustomerName ?? r.Order.BillingAddress.FullName,
        CustomerEmail = r.Order.CustomerEmail,
        Status = r.Status.ToString(),
        RefundStatus = r.RefundStatus.ToString(),
        EstimatedRefundAmount = r.EstimatedRefundAmount,
        FinalRefundAmount = r.FinalRefundAmount,
        TotalItemsQuantity = r.Lines.Sum(l => l.QuantityRequested),
        ProviderRefundId = r.ProviderRefundId,
        ProviderRefundStatus = r.ProviderRefundStatus,
        RequestedAt = r.RequestedAt,
    };

    private IQueryable<ReturnRequestDetailsDto> ProjectDetails(IQueryable<ReturnRequest> query)
    {
        return query.Select(r => new ReturnRequestDetailsDto
        {
            Id = r.Id,
            OrderId = r.OrderId,
            RmaNumber = r.RmaNumber,
            CustomerName = r.Order.CustomerName ?? r.Order.BillingAddress.FullName,
            CustomerEmail = r.Order.CustomerEmail,
            Status = r.Status.ToString(),
            RefundStatus = r.RefundStatus.ToString(),
            Reason = r.Reason,
            CustomerComment = r.CustomerComment,
            Currency = r.Currency,
            EstimatedRefundAmount = r.EstimatedRefundAmount,
            FinalRefundAmount = r.FinalRefundAmount,
            TotalItemsQuantity = r.Lines.Sum(l => l.QuantityRequested),
            ProviderRefundId = r.ProviderRefundId,
            ProviderRefundStatus = r.ProviderRefundStatus,
            RequestedAt = r.RequestedAt,
            ApprovedAt = r.ApprovedAt,
            ReceivedAt = r.ReceivedAt,
            ClosedAt = r.ClosedAt,
            Lines = r.Lines.Select(l => new ReturnRequestLineDto
            {
                Id = l.Id,
                OrderItemId = l.OrderItemId,
                ProductVariantId = l.ProductVariantId,
                ProductNameSnapshot = l.OrderItem.ProductNameSnapshot,
                SkuSnapshot = l.OrderItem.SkuSnapshot,
                MainImageUrl = l.ProductVariant.Product.Images
                    .OrderBy(img => img.IsMain ? 0 : 1)
                    .ThenBy(img => img.SortOrder)
                    .Select(img => img.Url)
                    .FirstOrDefault(),
                QuantityRequested = l.QuantityRequested,
                QuantityApproved = l.QuantityApproved,
                QuantityReceived = l.QuantityReceived,
                UnitPriceSnapshot = l.UnitPriceSnapshot,
                LineRefundAmount = l.LineRefundAmount,
                ReasonCode = l.ReasonCode.ToString(),
                Condition = l.Condition.HasValue ? l.Condition.Value.ToString() : null,
                CustomerNote = l.CustomerNote,
                InspectionNote = l.InspectionNote,
            }).ToList(),
            Events = r.Events.OrderByDescending(e => e.CreatedAt).Select(e => new ReturnRequestEventDto
            {
                Id = e.Id,
                Type = e.Type.ToString(),
                Message = e.Message,
                Actor = e.Actor,
                CreatedAt = e.CreatedAt,
            }).ToList(),
            Shipments = r.Shipments.Select(s => new ReturnShipmentDto
            {
                Id = s.Id,
                Carrier = s.Carrier,
                TrackingNumber = s.TrackingNumber,
                TrackingUrl = s.TrackingUrl,
                LabelUrl = s.LabelUrl,
                Status = s.Status.ToString(),
            }).ToList(),
        });
    }

    private async Task<ReturnRequestDetailsDto> GetRequiredDetails(Guid returnId)
    {
        return await ProjectDetails(_db.ReturnRequests.AsNoTracking().Where(r => r.Id == returnId)).FirstAsync();
    }

    private static bool IsAllowedTransition(ReturnStatus current, ReturnStatus next)
    {
        if (current == next)
            return true;

        return current switch
        {
            ReturnStatus.Requested => next is ReturnStatus.Approved or ReturnStatus.Rejected or ReturnStatus.Cancelled,
            ReturnStatus.Approved => next is ReturnStatus.InTransit or ReturnStatus.Rejected or ReturnStatus.Cancelled,
            ReturnStatus.InTransit => next is ReturnStatus.Received or ReturnStatus.Cancelled,
            ReturnStatus.Received => next is ReturnStatus.Inspected or ReturnStatus.Cancelled,
            ReturnStatus.Inspected => next is ReturnStatus.Completed or ReturnStatus.Cancelled,
            ReturnStatus.Completed => false,
            ReturnStatus.Rejected => false,
            ReturnStatus.Cancelled => false,
            _ => false,
        };
    }
}