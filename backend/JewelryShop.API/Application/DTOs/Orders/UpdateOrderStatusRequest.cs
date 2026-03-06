namespace JewelryShop.API.Application.DTOs.Orders;

public class UpdateOrderStatusRequest
{
    public string? OrderStatus { get; set; }
    public string? PaymentStatus { get; set; }
    public string? FulfillmentStatus { get; set; }
    public string? TrackingNumber { get; set; }
    public string? TrackingUrl { get; set; }
    public string? Carrier { get; set; }
    public string? Comment { get; set; }
}