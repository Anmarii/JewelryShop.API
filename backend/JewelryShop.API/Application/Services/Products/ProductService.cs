using JewelryShop.API.Application.DTOs.Common;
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
                p.Slug,
                p.Description,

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
            Slug = p.Slug,
            Description = p.Description,
            VariantsCount = p.VariantsCount,
            HasVariants = p.VariantsCount > 1,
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
                SortOrder = c.SortOrder
            })
            .ToListAsync();
    }

    // =========================
    // CREATE PRODUCT
    // =========================
    public async Task<CreateProductResponse> CreateProductAsync(CreateProductRequest request)
    {
        var slugSource = string.IsNullOrWhiteSpace(request.Slug)
            ? request.Name
            : request.Slug;

        var slug = await GenerateUniqueSlugAsync(slugSource!);

        var product = new Product
        {
            Name = request.Name.Trim(),
            Slug = slug,
            Description = request.Description?.Trim(),
            MetaDescription = request.MetaDescription?.Trim(),
            IsActive = request.IsActive
        };

        var variant = new ProductVariant
        {
            Product = product,
            Sku = string.IsNullOrWhiteSpace(request.Variant.Sku) ? null : request.Variant.Sku.Trim(),
            Price = request.Variant.Price,
            Size = request.Variant.Size?.Trim(),
            Material = request.Variant.Material?.Trim(),
            Color = request.Variant.Color?.Trim()
        };

        var inventory = new InventoryItem
        {
            ProductVariant = variant,
            Quantity = request.Variant.Quantity
        };

        _db.Products.Add(product);
        _db.ProductVariants.Add(variant);
        _db.InventoryItems.Add(inventory);

        await _db.SaveChangesAsync();

        return new CreateProductResponse
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            Description = product.Description,
            Price = variant.Price,
            Quantity = inventory.Quantity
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
        product.Description = request.Description;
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
        var productExists = await _db.Products.AnyAsync(p => p.Id == productId);
        if (!productExists) return null;

        // SKU unikalny (jeśli nie podany)
        var sku = string.IsNullOrWhiteSpace(request.Sku)
            ? $"SKU-{Guid.NewGuid():N}".ToUpperInvariant()
            : request.Sku.Trim();

        var skuExists = await _db.ProductVariants.AnyAsync(v => v.Sku == sku);
        if (skuExists)
        {
            throw new InvalidOperationException("Variant with this SKU already exists.");
        }

        var variant = new ProductVariant
        {
            ProductId = productId,
            Sku = sku,
            Size = request.Size,
            Material = request.Material,
            Color = request.Color,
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
            Slug = product.Slug,
            Description = product.Description,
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