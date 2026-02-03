namespace JewelryShop.API.Application.DTOs.Products;

public class ProductVariantResponse
{
    public Guid Id { get; set; }
    public string? Sku { get; set; }
    public decimal Price { get; set; }
    public string? Size { get; set; }
    public string? Material { get; set; }
    public string? Color { get; set; }
    public int Quantity { get; set; }
}
