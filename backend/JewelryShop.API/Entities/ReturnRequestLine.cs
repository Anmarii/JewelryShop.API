using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class ReturnRequestLine : BaseEntity
{
    public Guid ReturnRequestId { get; set; }
    public ReturnRequest ReturnRequest { get; set; } = null!;

    public Guid OrderItemId { get; set; }
    public OrderItem OrderItem { get; set; } = null!;

    public Guid ProductVariantId { get; set; }
    public ProductVariant ProductVariant { get; set; } = null!;

    public int QuantityRequested { get; set; }
    public int? QuantityApproved { get; set; }
    public int? QuantityReceived { get; set; }

    public decimal UnitPriceSnapshot { get; set; }
    public decimal? LineRefundAmount { get; set; }

    public ReturnReasonCode ReasonCode { get; set; }
    public ReturnItemCondition? Condition { get; set; }

    [MaxLength(512)]
    public string? CustomerNote { get; set; }

    [MaxLength(512)]
    public string? InspectionNote { get; set; }
}
