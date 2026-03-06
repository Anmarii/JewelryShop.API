namespace JewelryShop.API.Application.DTOs.Orders;

public class OrderShipmentResponse
{
    public Guid Id { get; set; }
    public string Carrier { get; set; } = string.Empty;
    public string? ServiceCode { get; set; }
    public string? TrackingNumber { get; set; }
    public string? TrackingUrl { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? ShippedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
}