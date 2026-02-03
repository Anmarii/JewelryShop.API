namespace JewelryShop.API.Entities
{
    public class Cart : BaseEntity
    {
        public List<CartItem> Items { get; set; } = new();
    }
}
