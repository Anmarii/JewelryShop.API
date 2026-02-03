namespace JewelryShop.API.Application.DTOs.Products;

public class ProductDetailsResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Description { get; set; }
    public bool IsActive { get; set; }

    public string? MainImageUrl { get; set; }
    public List<string> ImageUrls { get; set; } = new();

    // Dla frontu: łatwo pokazać warianty
    public List<ProductVariantResponse> Variants { get; set; } = new();

    // Dla MVP wygoda: cena/ilość „domyślna”
    public decimal Price { get; set; }
    public int Quantity { get; set; }
}
