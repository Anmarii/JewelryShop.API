namespace JewelryShop.API.Application.DTOs.Returns;

public class CreateReturnRequestDto
{
    public required string Reason { get; init; }
    public string? CustomerComment { get; init; }
    public required List<CreateReturnRequestLineDto> Lines { get; init; } = new();
}

public class CreateReturnRequestLineDto
{
    public Guid OrderItemId { get; init; }
    public int QuantityRequested { get; init; }
    public string ReasonCode { get; init; } = "Other";
    public string? CustomerNote { get; init; }
}

public class ReturnRequestListItemDto
{
    public Guid Id { get; init; }
    public Guid OrderId { get; init; }
    public required string RmaNumber { get; init; }
    public string? CustomerName { get; init; }
    public string? CustomerEmail { get; init; }
    public required string Status { get; init; }
    public required string RefundStatus { get; init; }
    public decimal EstimatedRefundAmount { get; init; }
    public decimal? FinalRefundAmount { get; init; }
    public int TotalItemsQuantity { get; init; }
    public string? ProviderRefundId { get; init; }
    public string? ProviderRefundStatus { get; init; }
    public DateTime RequestedAt { get; init; }
}

public class ReturnRequestDetailsDto
{
    public Guid Id { get; init; }
    public Guid OrderId { get; init; }
    public required string RmaNumber { get; init; }
    public string? CustomerName { get; init; }
    public string? CustomerEmail { get; init; }
    public required string Status { get; init; }
    public required string RefundStatus { get; init; }
    public required string Reason { get; init; }
    public string? CustomerComment { get; init; }
    public string Currency { get; init; } = "EUR";
    public decimal EstimatedRefundAmount { get; init; }
    public decimal? FinalRefundAmount { get; init; }
    public int TotalItemsQuantity { get; init; }
    public string? ProviderRefundId { get; init; }
    public string? ProviderRefundStatus { get; init; }
    public DateTime RequestedAt { get; init; }
    public DateTime? ApprovedAt { get; init; }
    public DateTime? ReceivedAt { get; init; }
    public DateTime? ClosedAt { get; init; }
    public required List<ReturnRequestLineDto> Lines { get; init; } = new();
    public required List<ReturnRequestEventDto> Events { get; init; } = new();
    public required List<ReturnShipmentDto> Shipments { get; init; } = new();
}

public class ReturnRequestLineDto
{
    public Guid Id { get; init; }
    public Guid OrderItemId { get; init; }
    public Guid ProductVariantId { get; init; }
    public string? ProductNameSnapshot { get; init; }
    public string? SkuSnapshot { get; init; }
    public string? MainImageUrl { get; init; }
    public int QuantityRequested { get; init; }
    public int? QuantityApproved { get; init; }
    public int? QuantityReceived { get; init; }
    public decimal UnitPriceSnapshot { get; init; }
    public decimal? LineRefundAmount { get; init; }
    public required string ReasonCode { get; init; }
    public string? Condition { get; init; }
    public string? CustomerNote { get; init; }
    public string? InspectionNote { get; init; }
}

public class ReturnRequestEventDto
{
    public Guid Id { get; init; }
    public string Type { get; init; } = string.Empty;
    public string Message { get; init; } = string.Empty;
    public string? Actor { get; init; }
    public DateTime CreatedAt { get; init; }
}

public class ReturnShipmentDto
{
    public Guid Id { get; init; }
    public string Carrier { get; init; } = string.Empty;
    public string? TrackingNumber { get; init; }
    public string? TrackingUrl { get; init; }
    public string? LabelUrl { get; init; }
    public string Status { get; init; } = string.Empty;
}

public class UpdateReturnStatusDto
{
    public string Status { get; init; } = "Requested";
    public string? Comment { get; init; }
}

public class InspectReturnLineDto
{
    public Guid LineId { get; init; }
    public int QuantityApproved { get; init; }
    public int QuantityReceived { get; init; }
    public decimal LineRefundAmount { get; init; }
    public string? Condition { get; init; }
    public string? InspectionNote { get; init; }
}

public class TriggerRefundDto
{
    public decimal? FinalRefundAmount { get; init; }
    public string? Comment { get; init; }
}