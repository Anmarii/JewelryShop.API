using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class ShippingMethod : BaseEntity
{
    [MaxLength(64)]
    public string Code { get; set; } = null!;

    [MaxLength(128)]
    public string Name { get; set; } = null!;

    [MaxLength(512)]
    public string? Description { get; set; }

    public decimal Price { get; set; }
    public bool IsActive { get; set; } = true;
    public int? EstimatedDaysMin { get; set; }
    public int? EstimatedDaysMax { get; set; }

    [MaxLength(64)]
    public string? Carrier { get; set; }

    public bool SupportsPickupPoint { get; set; }
    public decimal? FreeShippingThreshold { get; set; }

    [MaxLength(512)]
    public string? AllowedCountries { get; set; }
}