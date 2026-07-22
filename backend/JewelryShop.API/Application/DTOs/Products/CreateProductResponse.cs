namespace JewelryShop.API.Application.DTOs.Products;

public class CreateProductResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string NameDe { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Description { get; set; }
    public string? DescriptionDe { get; set; }
    public string? MetaDescription { get; set; }
    public string? MetaDescriptionDe { get; set; }
    public bool IsActive { get; set; }
}