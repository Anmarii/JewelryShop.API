using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities
{
    public class Product : BaseEntity
    {
        public string Name { get; set; } = null!;
        public string? NameDe { get; set; } = null!;
        public string Slug { get; set; } = null!;
        public string? Description { get; set; }
        public string? DescriptionDe { get; set; }
        [MaxLength(320)]
        public string? MetaDescription { get; set; }
        [MaxLength(320)]
        public string? MetaDescriptionDe { get; set; }

        public bool IsActive { get; set; } = true;

        // Nawigacje
        public List<ProductVariant> Variants { get; set; } = new();
        public List<ProductImage> Images { get; set; } = new();

        public List<ProductCollection> ProductCollections { get; set; } = new();
    }
}