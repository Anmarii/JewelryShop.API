using JewelryShop.API.Entities;
using System.ComponentModel.DataAnnotations;

public class OrderItem : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public Guid ProductVariantId { get; set; }
    public ProductVariant ProductVariant { get; set; } = null!;

    [MaxLength(128)]
    public string ProductNameSnapshot { get; set; } = null!;

    [MaxLength(64)]
    public string SkuSnapshot { get; set; } = null!;

    // np. "Size: 6 | Material: Silver | Color: Gold"
    [MaxLength(256)]
    public string VariantAttributesSnapshot { get; set; } = null!;

    public int Quantity { get; set; }

    public decimal UnitPriceSnapshot { get; set; }
    public decimal LineTotalSnapshot { get; set; }
}
