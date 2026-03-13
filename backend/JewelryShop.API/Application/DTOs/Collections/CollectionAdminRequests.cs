namespace JewelryShop.API.Application.DTOs.Collections;

public sealed class CreateCollectionRequest
{
    public required string Name { get; init; }
    public string? Slug { get; init; }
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

    public bool IsActive { get; init; } = true;
    public int SortOrder { get; init; } = 0;
}

public sealed class UpdateCollectionRequest
{
    public required string Name { get; init; }
    public string? Slug { get; init; }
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

    public bool IsActive { get; init; } = true;
    public int SortOrder { get; init; } = 0;
}

public sealed class ReplaceCollectionProductsRequest
{
    public required IReadOnlyList<CollectionProductAssignmentInput> Products { get; init; } = [];
}

public sealed class CollectionProductAssignmentInput
{
    public Guid ProductId { get; init; }
    public int SortOrder { get; init; } = 0;
}

public sealed class ReplaceCollectionSectionsRequest
{
    public required IReadOnlyList<CollectionSectionInput> Sections { get; init; } = [];
}

public sealed class CollectionSectionInput
{
    public string Title { get; init; } = string.Empty;
    public string Content { get; init; } = string.Empty;
    public string? ImageUrl { get; init; }
    public string Layout { get; init; } = "image-left";
    public int SortOrder { get; init; } = 0;
}

public sealed class ReplaceCollectionMediaRequest
{
    public required IReadOnlyList<CollectionMediaInput> Media { get; init; } = [];
}

public sealed class CollectionMediaInput
{
    public string ImageUrl { get; init; } = string.Empty;
    public string? AltText { get; init; }
    public string? Caption { get; init; }
    public int SortOrder { get; init; } = 0;
}