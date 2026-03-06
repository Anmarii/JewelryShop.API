using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class Shipment : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    [MaxLength(64)]
    public string Carrier { get; set; } = null!;

    [MaxLength(64)]
    public string? ServiceCode { get; set; }

    [MaxLength(128)]
    public string? TrackingNumber { get; set; }

    [MaxLength(512)]
    public string? TrackingUrl { get; set; }

    public ShipmentStatus Status { get; set; } = ShipmentStatus.Pending;

    [MaxLength(512)]
    public string? LabelUrl { get; set; }

    public DateTime? ShippedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
}