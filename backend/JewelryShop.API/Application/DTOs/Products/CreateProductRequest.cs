using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Products;

public class CreateProductRequest
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = null!;

    [MaxLength(200)]
    public string? Slug { get; set; }

    [MaxLength(4000)]
    public string? Description { get; set; }

    [MaxLength(320)]
    public string? MetaDescription { get; set; }

    public bool IsActive { get; set; } = true;

    [Required]
    public CreateProductVariantRequest Variant { get; set; } = new();
}