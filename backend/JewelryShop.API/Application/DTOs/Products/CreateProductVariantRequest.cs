using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Products;

public class CreateProductVariantRequest
{
    [Required]
    [Range(0, 1_000_000)]
    public decimal Price { get; set; }

    [Range(0, 1_000_000)]
    public int Quantity { get; set; }

    [MaxLength(100)]
    public string? Sku { get; set; }

    [MaxLength(100)]
    public string? Size { get; set; }

    [MaxLength(100)]
    public string? Material { get; set; }

    [MaxLength(100)]
    public string? Color { get; set; }
}