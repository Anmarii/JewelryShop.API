namespace JewelryShop.API.Application.DTOs;

public class ProductListItemResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Description { get; set; }

    public decimal Price { get; set; }
    public int Quantity { get; set; }

    public string? MainImageUrl { get; set; }
}

