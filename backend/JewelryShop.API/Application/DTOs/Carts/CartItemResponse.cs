public class CartItemResponse
{
    public Guid ProductVariantId { get; set; }

    public string? ProductName { get; set; }
    public string? ProductSlug { get; set; }
    public string? MainImageUrl { get; set; }

    public string? SkuSnapshot { get; set; }

    public int Quantity { get; set; }
    public int AvailableQuantity { get; set; }
    public bool IsActive { get; set; }

    public decimal UnitPriceSnapshot { get; set; }
    public decimal LineTotalSnapshot { get; set; }
}


