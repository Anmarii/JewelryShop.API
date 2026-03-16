namespace JewelryShop.API.Application.DTOs.Products;

public class CreateProductResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Description { get; set; }
    public string? MetaDescription { get; set; }
    public bool IsActive { get; set; }
}