using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Products;

public class CreateProductRequest
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = null!;
    public string? NameDe {  get; set; }

    [MaxLength(4000)]
    public string? Description { get; set; }
    public string? DescriptionDe { get; set; }

    [MaxLength(320)]
    public string? MetaDescription { get; set; }
    public string? MetaDescriptionDe { get; set; }

    public bool IsActive { get; set; } = true;
}