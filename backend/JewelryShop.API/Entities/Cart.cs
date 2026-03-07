namespace JewelryShop.API.Entities
{
    public class Cart : BaseEntity
    {
        public Guid? UserId { get; set; }
        public AppUser? User { get; set; }

        public bool IsCheckedOut { get; set; } = false;

        public List<CartItem> Items { get; set; } = new();
    }
}