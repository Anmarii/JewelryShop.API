namespace JewelryShop.API.Application.DTOs.Products
{
    public class CreateProductResponse
    {
        public Guid Id { get; set; }
        public string Slug { get; set; } = null!;
    }
}
