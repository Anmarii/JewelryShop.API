using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Products;
using JewelryShop.API.Application.Services.Products;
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
    // LISTA PRODUKTÓW – PAGINACJA
    // =========================
    public async Task<PagedResponse<ProductListItemResponse>> GetProductsAsync(int page, int pageSize)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 12;
        if (pageSize > 50) pageSize = 50;

        var baseQuery = _db.Products.AsNoTracking();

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
    // CREATE PRODUCT
    // =========================
    public async Task<CreateProductResponse> CreateProductAsync(CreateProductRequest request)
    {
        await using var transaction = await _db.Database.BeginTransactionAsync();

        var slug = await GenerateUniqueSlugAsync(request.Name);

        var product = new Product
        {
            Name = request.Name,
            Slug = slug,
            Description = request.Description,
            IsActive = true
        };

        var variant = new ProductVariant
        {
            Price = request.Price,
            Sku = Guid.NewGuid().ToString(), // MVP
            Product = product
        };

        var inventory = new InventoryItem
        {
            Quantity = request.Quantity,
            ProductVariant = variant
        };

        _db.Products.Add(product);
        _db.ProductVariants.Add(variant);
        _db.InventoryItems.Add(inventory);

        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        return new CreateProductResponse
        {
            Id = product.Id,
            Slug = product.Slug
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

    public async Task<ProductVariantResponse?> CreateVariantAsync(Guid productId, CreateProductVariantRequest request)
    {
        // produkt musi istnieć
        var productExists = await _db.Products.AsNoTracking().AnyAsync(p => p.Id == productId);
        if (!productExists)
            return null;

        var variant = new ProductVariant
        {
            ProductId = productId,
            Price = request.Price,
            Sku = string.IsNullOrWhiteSpace(request.Sku) ? Guid.NewGuid().ToString() : request.Sku.Trim(),
            Size = request.Size,
            Material = request.Material,
            Color = request.Color,
            CreatedAt = DateTime.UtcNow
        };

        var inventory = new InventoryItem
        {
            ProductVariant = variant,
            Quantity = request.Quantity,
            CreatedAt = DateTime.UtcNow
        };

        _db.ProductVariants.Add(variant);
        _db.InventoryItems.Add(inventory);

        await _db.SaveChangesAsync();

        return new ProductVariantResponse
        {
            Id = variant.Id,
            Sku = variant.Sku,
            Price = variant.Price,
            Size = variant.Size,
            Material = variant.Material,
            Color = variant.Color,
            Quantity = inventory.Quantity
        };
    }

    public async Task<ProductVariantResponse?> UpdateVariantAsync(Guid variantId, UpdateProductVariantRequest request)
    {
        var variant = await _db.ProductVariants
            .Include(v => v.InventoryItem)
            .FirstOrDefaultAsync(v => v.Id == variantId);

        if (variant is null)
            return null;

        if (!string.IsNullOrWhiteSpace(request.Sku))
            variant.Sku = request.Sku.Trim();

        variant.Price = request.Price;
        variant.Size = request.Size;
        variant.Material = request.Material;
        variant.Color = request.Color;
        variant.UpdatedAt = DateTime.UtcNow;

        // zabezpieczenie jeśli kiedyś inventory było null
        if (variant.InventoryItem is null)
        {
            variant.InventoryItem = new InventoryItem
            {
                ProductVariantId = variant.Id,
                Quantity = 0,
                CreatedAt = DateTime.UtcNow
            };
            _db.InventoryItems.Add(variant.InventoryItem);
        }

        await _db.SaveChangesAsync();

        return new ProductVariantResponse
        {
            Id = variant.Id,
            Sku = variant.Sku,
            Price = variant.Price,
            Size = variant.Size,
            Material = variant.Material,
            Color = variant.Color,
            Quantity = variant.InventoryItem.Quantity
        };
    }

    public async Task<ProductVariantResponse?> UpdateInventoryAsync(Guid variantId, UpdateInventoryRequest request)
    {
        var variant = await _db.ProductVariants
            .Include(v => v.InventoryItem)
            .FirstOrDefaultAsync(v => v.Id == variantId);

        if (variant is null)
            return null;

        if (variant.InventoryItem is null)
        {
            variant.InventoryItem = new InventoryItem
            {
                ProductVariantId = variant.Id,
                Quantity = request.Quantity,
                CreatedAt = DateTime.UtcNow
            };
            _db.InventoryItems.Add(variant.InventoryItem);
        }
        else
        {
            variant.InventoryItem.Quantity = request.Quantity;
            variant.InventoryItem.UpdatedAt = DateTime.UtcNow;
        }

        variant.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return new ProductVariantResponse
        {
            Id = variant.Id,
            Sku = variant.Sku,
            Price = variant.Price,
            Size = variant.Size,
            Material = variant.Material,
            Color = variant.Color,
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
        var counter = 2;

        while (await _db.Products.AsNoTracking().AnyAsync(p => p.Slug == slug))
        {
            slug = $"{baseSlug}-{counter}";
            counter++;
        }

        return slug;
    }

    private static ProductDetailsResponse MapToDetailsResponse(Product product)
    {
        var defaultVariant = product.Variants
            .OrderBy(v => v.Id)
            .FirstOrDefault();

        return new ProductDetailsResponse
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            Description = product.Description,
            IsActive = product.IsActive,

            MainImageUrl = product.Images
                .OrderByDescending(i => i.IsMain)
                .ThenBy(i => i.SortOrder)
                .Select(i => i.Url)
                .FirstOrDefault(),

            ImageUrls = product.Images
                .OrderBy(i => i.SortOrder)
                .Select(i => i.Url)
                .ToList(),

            Variants = product.Variants
                .OrderBy(v => v.Id)
                .Select(v => new ProductVariantResponse
                {
                    Id = v.Id,
                    Sku = v.Sku,
                    Price = v.Price,
                    Size = v.Size,
                    Material = v.Material,
                    Color = v.Color,
                    Quantity = v.InventoryItem != null ? v.InventoryItem.Quantity : 0
                })
                .ToList(),

            Price = defaultVariant?.Price ?? 0m,
            Quantity = defaultVariant?.InventoryItem?.Quantity ?? 0
        };
    }
}
