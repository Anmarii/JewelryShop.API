namespace JewelryShop.API.Entities
{
    public class ProductImage : BaseEntity
    {
        public Guid ProductId { get; set; }
        public Product Product { get; set; } = null!;

        public string Url { get; set; } = null!;

        public int SortOrder { get; set; } = 0;
        public bool IsMain { get; set; } = false;
    }
}

