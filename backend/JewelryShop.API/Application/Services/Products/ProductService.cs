using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Collections;
using JewelryShop.API.Application.DTOs.Products;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Utils;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Application.Services.Products;

public class ProductService : IProductService
{
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db)
    {
        _db = db;
    }

    // =========================
    // LISTA PRODUKTÓW – PAGINACJA (+ opcjonalny filtr kolekcji)
    // =========================
    public async Task<PagedResponse<ProductListItemResponse>> GetProductsAsync(int page, int pageSize, string? collectionSlug = null)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 12;
        if (pageSize > 50) pageSize = 50;

        IQueryable<Product> baseQuery = _db.Products.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(collectionSlug))
        {
            var slug = collectionSlug.Trim().ToLowerInvariant();

            baseQuery = baseQuery.Where(p =>
                p.ProductCollections.Any(pc =>
                    pc.Collection.IsActive && pc.Collection.Slug == slug));
        }

        var totalItems = await baseQuery.CountAsync();

        var items = await baseQuery
            .OrderByDescending(p => p.CreatedAt)
            .ThenByDescending(p => p.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.NameDe,
                p.Slug,
                p.Description,
                p.DescriptionDe,

                VariantsCount = p.Variants.Count(),
                MinPrice = p.Variants.Select(v => (decimal?)v.Price).Min() ?? 0m,
                MaxPrice = p.Variants.Select(v => (decimal?)v.Price).Max() ?? 0m,

                TotalQuantity = p.Variants
                    .Select(v => (int?)(v.InventoryItem != null ? v.InventoryItem.Quantity : 0))
                    .Sum() ?? 0,

                MainImageUrl = p.Images
                    .OrderByDescending(i => i.IsMain)
                    .ThenBy(i => i.SortOrder)
                    .Select(i => i.Url)
                    .FirstOrDefault()
            })
            .ToListAsync();

        var responseItems = items.Select(p => new ProductListItemResponse
        {
            Id = p.Id,
            Name = p.Name,
            NameDe = p.NameDe,
            Slug = p.Slug,
            Description = p.Description,
            DescriptionDe = p.DescriptionDe,
            VariantsCount = p.VariantsCount,
            HasVariants = p.VariantsCount > 0,
            MinPrice = p.MinPrice,
            MaxPrice = p.MaxPrice,
            TotalQuantity = p.TotalQuantity,
            MainImageUrl = p.MainImageUrl
        }).ToList();

        return new PagedResponse<ProductListItemResponse>
        {
            Items = responseItems,
            Page = page,
            PageSize = pageSize,
            TotalItems = totalItems
        };
    }

    // =========================
    // LISTA KOLEKCJI (public)
    // =========================
    public async Task<List<CollectionListItemResponse>> GetCollectionsAsync()
    {
        return await _db.Collections.AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.SortOrder)
            .ThenBy(c => c.Name)
            .Select(c => new CollectionListItemResponse
            {
                Id = c.Id,
                Name = c.Name,
                Slug = c.Slug,
                Description = c.Description,
                SortOrder = c.SortOrder,
                IsActive = c.IsActive
            })
            .ToListAsync();
    }

    public async Task<PagedResponse<CollectionListItemResponse>> GetAdminCollectionsAsync(int page, int pageSize, string? search = null, bool? isActive = null)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Collections.AsNoTracking().AsQueryable();

        if (isActive.HasValue)
            query = query.Where(c => c.IsActive == isActive.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var lowered = search.Trim().ToLower();
            query = query.Where(c =>
                c.Name.ToLower().Contains(lowered)
                || c.Slug.ToLower().Contains(lowered)
                || (c.Description != null && c.Description.ToLower().Contains(lowered)));
        }

        query = query
            .OrderBy(c => c.SortOrder)
            .ThenBy(c => c.Name);

        var totalItems = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => new CollectionListItemResponse
            {
                Id = c.Id,
                Name = c.Name,
                Slug = c.Slug,
                Description = c.Description,
                SortOrder = c.SortOrder,
                IsActive = c.IsActive
            })
            .ToListAsync();

        return new PagedResponse<CollectionListItemResponse>
        {
            Page = page,
            PageSize = pageSize,
            TotalItems = totalItems,
            Items = items
        };
    }

    public async Task<CollectionDetailsResponse?> GetCollectionBySlugAsync(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug))
            return null;

        var normalizedSlug = slug.Trim().ToLowerInvariant();

        var entity = await _db.Collections
            .AsNoTracking()
            .Include(c => c.Sections)
            .Include(c => c.Media)
            .Include(c => c.ProductCollections)
                .ThenInclude(pc => pc.Product)
                    .ThenInclude(p => p.Images)
            .Include(c => c.ProductCollections)
                .ThenInclude(pc => pc.Product)
                    .ThenInclude(p => p.Variants)
                        .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(c => c.IsActive && c.Slug == normalizedSlug);

        if (entity is null)
            return null;


        return MapCollectionToDetails(entity);
    }

    public async Task<CollectionDetailsResponse?> GetCollectionByIdAsync(Guid id)
    {
        var entity = await _db.Collections
            .AsNoTracking()
            .Include(c => c.Sections)
            .Include(c => c.Media)
            .Include(c => c.ProductCollections)
                .ThenInclude(pc => pc.Product)
                    .ThenInclude(p => p.Images)
            .Include(c => c.ProductCollections)
                .ThenInclude(pc => pc.Product)
                    .ThenInclude(p => p.Variants)
                        .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (entity is null)
            return null;

        return MapCollectionToDetails(entity);
    }

    public async Task<CollectionDetailsResponse> CreateCollectionAsync(CreateCollectionRequest request)
    {
        var slugSource = string.IsNullOrWhiteSpace(request.Slug) ? request.Name : request.Slug;
        var slug = await GenerateUniqueCollectionSlugAsync(slugSource!);

        var entity = new Collection
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            Slug = slug,
            Description = request.Description?.Trim(),
            HeroTitle = request.HeroTitle?.Trim(),
            HeroSubtitle = request.HeroSubtitle?.Trim(),
            HeroImageUrl = request.HeroImageUrl?.Trim(),
            HeroPrimaryCtaLabel = request.HeroPrimaryCtaLabel?.Trim(),
            HeroPrimaryCtaUrl = request.HeroPrimaryCtaUrl?.Trim(),
            HeroSecondaryCtaLabel = request.HeroSecondaryCtaLabel?.Trim(),
            HeroSecondaryCtaUrl = request.HeroSecondaryCtaUrl?.Trim(),
            IntroTitle = request.IntroTitle?.Trim(),
            IntroText = request.IntroText?.Trim(),
            SeoTitle = request.SeoTitle?.Trim(),
            SeoDescription = request.SeoDescription?.Trim(),
            IsActive = request.IsActive,
            SortOrder = request.SortOrder,
            CreatedAt = DateTime.UtcNow
        };

        _db.Collections.Add(entity);
        await _db.SaveChangesAsync();

        return (await GetCollectionByIdAsync(entity.Id))!;
    }

    public async Task<CollectionDetailsResponse?> UpdateCollectionAsync(Guid id, UpdateCollectionRequest request)
    {
        var entity = await _db.Collections.FirstOrDefaultAsync(c => c.Id == id);
        if (entity is null)
            return null;

        entity.Name = request.Name.Trim();

        var requestedSlug = string.IsNullOrWhiteSpace(request.Slug) ? entity.Name : request.Slug!;
        var normalizedSlug = SlugGenerator.Generate(requestedSlug);
        if (!string.Equals(entity.Slug, normalizedSlug, StringComparison.OrdinalIgnoreCase))
        {
            entity.Slug = await GenerateUniqueCollectionSlugAsync(requestedSlug, entity.Id);
        }

        entity.Description = request.Description?.Trim();
        entity.HeroTitle = request.HeroTitle?.Trim();
        entity.HeroSubtitle = request.HeroSubtitle?.Trim();
        entity.HeroImageUrl = request.HeroImageUrl?.Trim();
        entity.HeroPrimaryCtaLabel = request.HeroPrimaryCtaLabel?.Trim();
        entity.HeroPrimaryCtaUrl = request.HeroPrimaryCtaUrl?.Trim();
        entity.HeroSecondaryCtaLabel = request.HeroSecondaryCtaLabel?.Trim();
        entity.HeroSecondaryCtaUrl = request.HeroSecondaryCtaUrl?.Trim();
        entity.IntroTitle = request.IntroTitle?.Trim();
        entity.IntroText = request.IntroText?.Trim();
        entity.SeoTitle = request.SeoTitle?.Trim();
        entity.SeoDescription = request.SeoDescription?.Trim();
        entity.IsActive = request.IsActive;
        entity.SortOrder = request.SortOrder;
        entity.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return await GetCollectionByIdAsync(id);
    }

    public async Task<bool> DeleteCollectionAsync(Guid id)
    {
        var entity = await _db.Collections.FirstOrDefaultAsync(c => c.Id == id);
        if (entity is null)
            return false;

        _db.Collections.Remove(entity);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<CollectionDetailsResponse?> ReplaceCollectionProductsAsync(Guid id, ReplaceCollectionProductsRequest request)
    {
        var entity = await _db.Collections.Include(c => c.ProductCollections).FirstOrDefaultAsync(c => c.Id == id);
        if (entity is null)
            return null;

        var productIds = request.Products.Select(x => x.ProductId).Distinct().ToList();
        var existingProductsCount = await _db.Products.CountAsync(p => productIds.Contains(p.Id));
        if (existingProductsCount != productIds.Count)
            throw new InvalidOperationException("One or more products do not exist.");

        _db.ProductCollections.RemoveRange(entity.ProductCollections);

        var newLinks = request.Products.Select(x => new ProductCollection
        {
            ProductId = x.ProductId,
            CollectionId = entity.Id,
            SortOrder = x.SortOrder
        });

        _db.ProductCollections.AddRange(newLinks);
        entity.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return await GetCollectionByIdAsync(id);
    }

    public async Task<CollectionDetailsResponse?> ReplaceCollectionSectionsAsync(Guid id, ReplaceCollectionSectionsRequest request)
    {
        var entity = await _db.Collections.Include(c => c.Sections).FirstOrDefaultAsync(c => c.Id == id);
        if (entity is null)
            return null;

        _db.CollectionSections.RemoveRange(entity.Sections);

        var items = request.Sections.Select(x => new CollectionSection
        {
            Id = Guid.NewGuid(),
            CollectionId = id,
            Title = x.Title.Trim(),
            Content = x.Content.Trim(),
            ImageUrl = x.ImageUrl?.Trim(),
            Layout = string.IsNullOrWhiteSpace(x.Layout) ? "image-left" : x.Layout.Trim(),
            SortOrder = x.SortOrder,
            CreatedAt = DateTime.UtcNow
        });

        _db.CollectionSections.AddRange(items);
        entity.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return await GetCollectionByIdAsync(id);
    }

    public async Task<CollectionDetailsResponse?> ReplaceCollectionMediaAsync(Guid id, ReplaceCollectionMediaRequest request)
    {
        var entity = await _db.Collections.Include(c => c.Media).FirstOrDefaultAsync(c => c.Id == id);
        if (entity is null)
            return null;

        _db.CollectionMedia.RemoveRange(entity.Media);

        var items = request.Media.Select(x => new CollectionMedia
        {
            Id = Guid.NewGuid(),
            CollectionId = id,
            ImageUrl = x.ImageUrl.Trim(),
            AltText = x.AltText?.Trim(),
            Caption = x.Caption?.Trim(),
            SortOrder = x.SortOrder,
            CreatedAt = DateTime.UtcNow
        });

        _db.CollectionMedia.AddRange(items);
        entity.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return await GetCollectionByIdAsync(id);
    }

    private static CollectionDetailsResponse MapCollectionToDetails(Collection entity)
    {
        var sections = entity.Sections
            .OrderBy(x => x.SortOrder)
            .ThenBy(x => x.CreatedAt)
            .Select(x => new CollectionSectionResponse
            {
                Id = x.Id,
                Title = x.Title,
                Content = x.Content,
                ImageUrl = x.ImageUrl,
                Layout = x.Layout,
                SortOrder = x.SortOrder
            })
            .ToList();

        var gallery = entity.Media
            .OrderBy(x => x.SortOrder)
            .ThenBy(x => x.CreatedAt)
            .Select(x => new CollectionMediaResponse
            {
                Id = x.Id,
                ImageUrl = x.ImageUrl,
                AltText = x.AltText,
                Caption = x.Caption,
                SortOrder = x.SortOrder
            })
            .ToList();

        var products = entity.ProductCollections
            .OrderBy(x => x.SortOrder)
            .ThenBy(x => x.Product.Name)
            .Select(x =>
            {
                var variants = x.Product.Variants;

                return new CollectionProductResponse
                {
                    Id = x.Product.Id,
                    Name = x.Product.Name,
                    Slug = x.Product.Slug,
                    Description = x.Product.Description,
                    MainImageUrl = x.Product.Images
                        .OrderByDescending(i => i.IsMain)
                        .ThenBy(i => i.SortOrder)
                        .Select(i => i.Url)
                        .FirstOrDefault(),
                    MinPrice = variants.Select(v => (decimal?)v.Price).Min() ?? 0m,
                    MaxPrice = variants.Select(v => (decimal?)v.Price).Max() ?? 0m,
                    TotalQuantity = variants.Select(v => (int?)(v.InventoryItem != null ? v.InventoryItem.Quantity : 0)).Sum() ?? 0,
                    SortOrder = x.SortOrder
                };
            })
            .ToList();

        return new CollectionDetailsResponse
        {
            Id = entity.Id,
            Name = entity.Name,
            Slug = entity.Slug,
            Description = entity.Description,
            HeroTitle = entity.HeroTitle,
            HeroSubtitle = entity.HeroSubtitle,
            HeroImageUrl = entity.HeroImageUrl,
            HeroPrimaryCtaLabel = entity.HeroPrimaryCtaLabel,
            HeroPrimaryCtaUrl = entity.HeroPrimaryCtaUrl,
            HeroSecondaryCtaLabel = entity.HeroSecondaryCtaLabel,
            HeroSecondaryCtaUrl = entity.HeroSecondaryCtaUrl,
            IntroTitle = entity.IntroTitle,
            IntroText = entity.IntroText,
            SeoTitle = entity.SeoTitle,
            SeoDescription = entity.SeoDescription,
            IsActive = entity.IsActive,
            SortOrder = entity.SortOrder,
            Sections = sections,
            Gallery = gallery,
            Products = products
        };
    }

    private async Task<string> GenerateUniqueCollectionSlugAsync(string source, Guid? excludeId = null)
    {
        var baseSlug = SlugGenerator.Generate(source);
        var slug = baseSlug;
        var suffix = 2;

        while (await _db.Collections.AnyAsync(c => c.Slug == slug && (!excludeId.HasValue || c.Id != excludeId.Value)))
        {
            slug = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return slug;
    }

    // =========================
    // CREATE PRODUCT
    // =========================
    public async Task<CreateProductResponse> CreateProductAsync(CreateProductRequest request)
    {
        var slug = await GenerateUniqueSlugAsync(request.Name);

        var product = new Product
        {
            Name = request.Name.Trim(),
            NameDe = request.NameDe.Trim(),
            Slug = slug,
            Description = request.Description?.Trim(),
            DescriptionDe = request.DescriptionDe?.Trim(),
            MetaDescription = request.MetaDescription?.Trim(),
            MetaDescriptionDe = request.MetaDescriptionDe?.Trim(),
            IsActive = request.IsActive
        };

        _db.Products.Add(product);
        await _db.SaveChangesAsync();

        return new CreateProductResponse
        {
            Id = product.Id,
            Name = product.Name,
            NameDe = product.NameDe,
            Slug = product.Slug,
            Description = product.Description,
            DescriptionDe = product.DescriptionDe,
            MetaDescription = product.MetaDescription,
            MetaDescriptionDe = product.MetaDescriptionDe,
            IsActive = product.IsActive
        };
    }

    // =========================
    // GET PRODUCT BY SLUG
    // =========================
    public async Task<ProductDetailsResponse?> GetProductBySlugAsync(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug))
            return null;

        var product = await _db.Products
            .AsNoTracking()
            .Include(p => p.Images)
            .Include(p => p.Variants)
                .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(p => p.Slug == slug);

        if (product is null)
            return null;

        return MapToDetailsResponse(product);
    }

    public async Task<ProductDetailsResponse?> GetProductByIdAsync(Guid id)
    {
        var product = await _db.Products
            .AsNoTracking()
            .Include(p => p.Images)
            .Include(p => p.Variants)
                .ThenInclude(v => v.InventoryItem)
                            .FirstOrDefaultAsync(p => p.Id == id);

        if (product is null)
            return null;

        return MapToDetailsResponse(product);
    }

    // =========================
    // UPDATE PRODUCT
    // =========================
    public async Task<ProductDetailsResponse?> UpdateProductAsync(Guid id, UpdateProductRequest request)
    {
        var product = await _db.Products
            .Include(p => p.Images)
            .Include(p => p.Variants)
                .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (product is null)
            return null;

        var newName = request.Name.Trim();
        var nameChanged = !string.Equals(product.Name, newName, StringComparison.Ordinal);

        product.Name = newName;
        product.NameDe = request.NameDe?.Trim();
        product.Description = request.Description?.Trim();
        product.DescriptionDe = request.DescriptionDe?.Trim();
        product.MetaDescription = request.MetaDescription?.Trim();
        product.MetaDescriptionDe = request.MetaDescriptionDe?.Trim();
        product.IsActive = request.IsActive;
        product.UpdatedAt = DateTime.UtcNow;

        if (nameChanged)
        {
            product.Slug = await GenerateUniqueSlugAsync(product.Name);
        }

        await _db.SaveChangesAsync();

        return MapToDetailsResponse(product);
    }

    // =========================
    // CREATE VARIANT
    // =========================
    public async Task<ProductVariantResponse?> CreateVariantAsync(Guid productId, CreateProductVariantRequest request)
    {
        var existingVariants = await _db.ProductVariants.CountAsync(v => v.ProductId == productId);
        var productExists = await _db.Products.AnyAsync(p => p.Id == productId);
        if (!productExists) return null;
        if (existingVariants >= 1) throw new InvalidOperationException("Product can have only one variant.");
        var sku = $"SKU-{Guid.NewGuid():N}".ToUpperInvariant();

        var skuExists = await _db.ProductVariants.AnyAsync(v => v.Sku == sku);
        if (skuExists)
        {
            throw new InvalidOperationException("Variant with this SKU already exists.");
        }

        var variant = new ProductVariant
        {
            ProductId = productId,
            Sku = sku,
            Size = request.Size?.Trim(),
            Material = request.Material?.Trim(),
            Color = request.Color?.Trim(),
            Price = request.Price
        };

        var inventory = new InventoryItem
        {
            ProductVariant = variant,
            Quantity = request.Quantity
        };

        _db.ProductVariants.Add(variant);
        _db.InventoryItems.Add(inventory);

        await _db.SaveChangesAsync();

        return new ProductVariantResponse
        {
            Id = variant.Id,
            ProductId = variant.ProductId,
            Sku = variant.Sku,
            Size = variant.Size,
            Material = variant.Material,
            Color = variant.Color,
            Price = variant.Price,
            Quantity = inventory.Quantity
        };
    }

    // =========================
    // UPDATE VARIANT
    // =========================
    public async Task<ProductVariantResponse?> UpdateVariantAsync(Guid variantId, UpdateProductVariantRequest request)
    {
        var variant = await _db.ProductVariants
            .Include(v => v.InventoryItem)
            .FirstOrDefaultAsync(v => v.Id == variantId);

        if (variant is null) return null;

        if (!string.IsNullOrWhiteSpace(request.Sku))
        {
            var newSku = request.Sku.Trim();

            if (!string.Equals(variant.Sku, newSku, StringComparison.Ordinal))
            {
                var skuTaken = await _db.ProductVariants
                    .AnyAsync(v => v.Sku == newSku && v.Id != variantId);

                if (skuTaken)
                    throw new InvalidOperationException("Variant with this SKU already exists.");

                variant.Sku = newSku;
            }
        }

        variant.Size = request.Size;
        variant.Material = request.Material;
        variant.Color = request.Color;
        variant.Price = request.Price;
        variant.UpdatedAt = DateTime.UtcNow;

        if (variant.InventoryItem is null)
        {
            variant.InventoryItem = new InventoryItem
            {
                ProductVariantId = variant.Id,
                Quantity = 0
            };
            _db.InventoryItems.Add(variant.InventoryItem);
        }

        variant.InventoryItem.Quantity = request.Quantity;

        await _db.SaveChangesAsync();

        return new ProductVariantResponse
        {
            Id = variant.Id,
            ProductId = variant.ProductId,
            Sku = variant.Sku,
            Size = variant.Size,
            Material = variant.Material,
            Color = variant.Color,
            Price = variant.Price,
            Quantity = variant.InventoryItem.Quantity
        };
    }

    // =========================
    // UPDATE INVENTORY
    // =========================
    public async Task<ProductVariantResponse?> UpdateInventoryAsync(Guid variantId, UpdateInventoryRequest request)
    {
        if (request.Quantity < 0)
            throw new ArgumentException("Quantity cannot be negative.");

        var variant = await _db.ProductVariants
            .Include(v => v.InventoryItem)
            .FirstOrDefaultAsync(v => v.Id == variantId);

        if (variant is null) return null;

        if (variant.InventoryItem is null)
        {
            variant.InventoryItem = new InventoryItem
            {
                ProductVariantId = variant.Id,
                Quantity = request.Quantity
            };
            _db.InventoryItems.Add(variant.InventoryItem);
        }
        else
        {
            variant.InventoryItem.Quantity = request.Quantity;
        }

        variant.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return new ProductVariantResponse
        {
            Id = variant.Id,
            ProductId = variant.ProductId,
            Sku = variant.Sku,
            Size = variant.Size,
            Material = variant.Material,
            Color = variant.Color,
            Price = variant.Price,
            Quantity = variant.InventoryItem.Quantity
        };
    }
    public async Task<bool> DeleteProductAsync(Guid id)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id);
        if (product is null) return false;

        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteVariantAsync(Guid variantId)
    {
        var variant = await _db.ProductVariants
            .Include(v => v.InventoryItem)
            .FirstOrDefaultAsync(v => v.Id == variantId);
        if (variant is null) return false;

        if (variant.InventoryItem is not null)
            _db.InventoryItems.Remove(variant.InventoryItem);

        _db.ProductVariants.Remove(variant);
        await _db.SaveChangesAsync();
        return true;
    }

    // =========================
    // HELPERS
    // =========================
    private async Task<string> GenerateUniqueSlugAsync(string name)
    {
        var baseSlug = SlugGenerator.Generate(name);

        var slug = baseSlug;
        var suffix = 2;

        while (await _db.Products.AnyAsync(p => p.Slug == slug))
        {
            slug = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return slug;
    }

    private static ProductDetailsResponse MapToDetailsResponse(Product product)
    {
        var variants = product.Variants
            .OrderBy(v => v.CreatedAt)
            .Select(v => new ProductVariantResponse
            {
                Id = v.Id,
                ProductId = v.ProductId,
                Sku = v.Sku,
                Size = v.Size,
                Material = v.Material,
                Color = v.Color,
                Price = v.Price,
                Quantity = v.InventoryItem?.Quantity ?? 0
            })
            .ToList();

        return new ProductDetailsResponse
        {
            Id = product.Id,
            Name = product.Name,
            NameDe = product.NameDe,
            Slug = product.Slug,
            Description = product.Description,
            DescriptionDe = product.DescriptionDe,
            MetaDescription = product.MetaDescription,
            MetaDescriptionDe = product.MetaDescriptionDe,
            IsActive = product.IsActive,
            Images = product.Images
                .OrderByDescending(i => i.IsMain)
                .ThenBy(i => i.SortOrder)
                .Select(i => i.Url)
                .ToList(),
            Variants = variants
        };
    }
}