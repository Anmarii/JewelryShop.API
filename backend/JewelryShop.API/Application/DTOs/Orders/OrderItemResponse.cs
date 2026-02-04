namespace JewelryShop.API.Application.DTOs.Orders;

public class OrderItemResponse
{
    public Guid ProductVariantId { get; set; }
    public string SkuSnapshot { get; set; } = null!;

    public int Quantity { get; set; }

    public decimal UnitPriceSnapshot { get; set; }

    public decimal LineTotalSnapshot { get; set; }
}
