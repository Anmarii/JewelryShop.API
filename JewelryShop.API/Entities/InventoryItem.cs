namespace JewelryShop.API.Entities
{
    public class InventoryItem : BaseEntity
    {
        public Guid ProductVariantId { get; set; }
        public ProductVariant ProductVariant { get; set; } = null!;

        public int Quantity { get; set; } = 0;
    }
}

