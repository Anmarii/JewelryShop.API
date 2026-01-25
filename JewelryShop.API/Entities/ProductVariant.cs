namespace JewelryShop.API.Entities
{
    public class ProductVariant : BaseEntity
    {
        public Guid ProductId { get; set; }
        public Product Product { get; set; } = null!;

        public string? Size { get; set; }
        public string? Material { get; set; }
        public string? Color { get; set; }

        public string? Sku { get; set; }

        public decimal Price { get; set; }

        public InventoryItem Inventory { get; set; } = null!;
    }
}
