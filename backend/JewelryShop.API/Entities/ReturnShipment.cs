using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class ReturnShipment : BaseEntity
{
    public Guid ReturnRequestId { get; set; }
    public ReturnRequest ReturnRequest { get; set; } = null!;

    [MaxLength(64)]
    public string Carrier { get; set; } = "unknown";

    [MaxLength(64)]
    public string? TrackingNumber { get; set; }

    [MaxLength(512)]
    public string? TrackingUrl { get; set; }

    [MaxLength(512)]
    public string? LabelUrl { get; set; }

    public ReturnShipmentStatus Status { get; set; } = ReturnShipmentStatus.AwaitingLabel;
}
