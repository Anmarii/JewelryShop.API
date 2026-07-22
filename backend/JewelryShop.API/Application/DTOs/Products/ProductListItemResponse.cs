namespace JewelryShop.API.Application.DTOs.Products;

public class ProductListItemResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string NameDe { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Description { get; set; }
    public string? DescriptionDe { get; set; }

    public decimal MinPrice { get; set; }
    public decimal MaxPrice { get; set; }
    public int TotalQuantity { get; set; }

    public int VariantsCount { get; set; }
    public bool HasVariants { get; set; }

    public string? MainImageUrl { get; set; }
}



