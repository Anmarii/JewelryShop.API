namespace JewelryShop.API.Application.DTOs.Orders;

public class OrderItemResponse
{
    public Guid Id { get; set; }                 // ✅ żeby React miał stabilny key
    public Guid ProductVariantId { get; set; }

    public string ProductNameSnapshot { get; set; } = null!;
    public string VariantAttributesSnapshot { get; set; } = null!;
    public string SkuSnapshot { get; set; } = null!;

    public string? ProductSlug { get; set; }
    public string? MainImageUrl { get; set; }

    public int Quantity { get; set; }
    public int RemainingReturnableQuantity {  get; set; }
    public decimal UnitPriceSnapshot { get; set; }
    public decimal LineTotalSnapshot { get; set; }
}