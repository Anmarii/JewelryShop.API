namespace JewelryShop.API.Application.DTOs.Orders;

public class ShippingMethodResponse
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int? EstimatedDaysMin { get; set; }
    public int? EstimatedDaysMax { get; set; }
    public string? Carrier { get; set; }
    public bool SupportsPickupPoint { get; set; }
}