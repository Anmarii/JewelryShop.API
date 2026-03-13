using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class Collection : BaseEntity
{
    [MaxLength(128)]
    public string Name { get; set; } = null!;

    [MaxLength(160)]
    public string Slug { get; set; } = null!;

    [MaxLength(512)]
    public string? Description { get; set; }

    [MaxLength(160)]
    public string? HeroTitle { get; set; }

    [MaxLength(512)]
    public string? HeroSubtitle { get; set; }

    [MaxLength(1024)]
    public string? HeroImageUrl { get; set; }

    [MaxLength(64)]
    public string? HeroPrimaryCtaLabel { get; set; }

    [MaxLength(512)]
    public string? HeroPrimaryCtaUrl { get; set; }

    [MaxLength(64)]
    public string? HeroSecondaryCtaLabel { get; set; }

    [MaxLength(512)]
    public string? HeroSecondaryCtaUrl { get; set; }

    [MaxLength(160)]
    public string? IntroTitle { get; set; }

    [MaxLength(2048)]
    public string? IntroText { get; set; }

    [MaxLength(160)]
    public string? SeoTitle { get; set; }

    [MaxLength(320)]
    public string? SeoDescription { get; set; }

    public bool IsActive { get; set; } = true;

    public int SortOrder { get; set; } = 0;

    public List<ProductCollection> ProductCollections { get; set; } = new();
    public List<CollectionSection> Sections { get; set; } = new();
    public List<CollectionMedia> Media { get; set; } = new();
}