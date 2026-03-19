namespace JewelryShop.API.Application.DTOs.Collections;

public sealed class CollectionDetailsResponse
{
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Slug { get; init; }
    public string? Description { get; init; }

    public string? HeroTitle { get; init; }
    public string? HeroSubtitle { get; init; }
    public string? HeroImageUrl { get; init; }
    public string? HeroPrimaryCtaLabel { get; init; }
    public string? HeroPrimaryCtaUrl { get; init; }
    public string? HeroSecondaryCtaLabel { get; init; }
    public string? HeroSecondaryCtaUrl { get; init; }

    public string? IntroTitle { get; init; }
    public string? IntroText { get; init; }

    public string? SeoTitle { get; init; }
    public string? SeoDescription { get; init; }
    public bool IsActive { get; init; }
    public int SortOrder { get; init; }

    public required IReadOnlyList<CollectionSectionResponse> Sections { get; init; }
    public required IReadOnlyList<CollectionMediaResponse> Gallery { get; init; }
    public required IReadOnlyList<CollectionProductResponse> Products { get; init; }
}

public sealed class CollectionSectionResponse
{
    public Guid Id { get; init; }
    public required string Title { get; init; }
    public required string Content { get; init; }
    public string? ImageUrl { get; init; }
    public required string Layout { get; init; }
    public int SortOrder { get; init; }
}

public sealed class CollectionMediaResponse
{
    public Guid Id { get; init; }
    public required string ImageUrl { get; init; }
    public string? AltText { get; init; }
    public string? Caption { get; init; }
    public int SortOrder { get; init; }
}

public sealed class CollectionProductResponse
{
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Slug { get; init; }
    public string? Description { get; init; }
    public string? MainImageUrl { get; init; }
    public decimal MinPrice { get; init; }
    public decimal MaxPrice { get; init; }
    public int TotalQuantity { get; init; }
    public int SortOrder { get; init; }
}