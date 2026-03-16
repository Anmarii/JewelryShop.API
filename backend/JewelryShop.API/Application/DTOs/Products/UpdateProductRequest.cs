using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Products;

public class UpdateProductRequest
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = null!;

    [MaxLength(2000)]
    public string? Description { get; set; }

    [MaxLength(320)]
    public string? MetaDescription { get; set; }

    public bool IsActive { get; set; }
}