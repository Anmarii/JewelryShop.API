using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class ReturnRequest : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public Guid? UserId { get; set; }
    public AppUser? User { get; set; }

    [MaxLength(64)]
    public string RmaNumber { get; set; } = null!;

    public ReturnStatus Status { get; set; } = ReturnStatus.Requested;

    [MaxLength(512)]
    public string Reason { get; set; } = null!;

    [MaxLength(1024)]
    public string? CustomerComment { get; set; }

    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ApprovedAt { get; set; }
    public DateTime? ReceivedAt { get; set; }
    public DateTime? ClosedAt { get; set; }

    [MaxLength(3)]
    public string Currency { get; set; } = "EUR";

    public decimal EstimatedRefundAmount { get; set; }
    public decimal? FinalRefundAmount { get; set; }
    public ReturnRefundStatus RefundStatus { get; set; } = ReturnRefundStatus.None;

    [MaxLength(128)]
    public string? ProviderRefundId { get; set; }

    [MaxLength(64)]
    public string? ProviderRefundStatus { get; set; }

    public List<ReturnRequestLine> Lines { get; set; } = new();
    public List<ReturnRequestEvent> Events { get; set; } = new();
    public List<ReturnShipment> Shipments { get; set; } = new();
}