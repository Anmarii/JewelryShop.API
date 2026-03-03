using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities
{
    public class ProductVariant : BaseEntity
    {
        public Guid ProductId { get; set; }
        public Product Product { get; set; } = null!;

        public string? Size { get; set; }
        public string? Material { get; set; }
        public string? Color { get; set; }

        [MaxLength(128)]
        public string Sku { get; set; } = null!;

        public decimal Price { get; set; }

        public InventoryItem? InventoryItem { get; set; } 

    }
}
