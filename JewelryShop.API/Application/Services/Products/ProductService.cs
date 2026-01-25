using JewelryShop.API.Application.DTOs;
using JewelryShop.API.Application.Services.Products;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Utils;
using Microsoft.EntityFrameworkCore;

public class ProductService : IProductService
{
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db)
    {
        _db = db;
    }
    public List<ProductListItemResponse> GetProducts()
    {
        // Najprościej na start: bierzemy "pierwszy" wariant jako domyślny
        // (później dodamy DefaultVariantId albo flagę IsDefault)
        var products = _db.Products
            .AsNoTracking()
            .Select(p => new ProductListItemResponse
            {
                Id = p.Id,
                Name = p.Name,
                Slug = p.Slug,
                Description = p.Description,

                Price = p.Variants
                    .OrderBy(v => v.CreatedAt)
                    .Select(v => v.Price)
                    .FirstOrDefault(),

                Quantity = p.Variants
                    .OrderBy(v => v.CreatedAt)
                    .Select(v => v.Inventory.Quantity)
                    .FirstOrDefault(),

                MainImageUrl = p.Images
                    .OrderBy(i => i.SortOrder)
                    .Where(i => i.IsMain)
                    .Select(i => i.Url)
                    .FirstOrDefault()
            })
            .OrderByDescending(p => p.Id) // MVP
            .ToList();

        return products;
    }
    public Guid CreateProduct(CreateProductRequest request)
    {
        using var transaction = _db.Database.BeginTransaction();

        var slug = GenerateUniqueSlug(request.Name); 

        // (opcjonalnie później) sprawdzanie unikalności slug
        // teraz MVP – zakładamy unikalność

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

        _db.SaveChanges();
        transaction.Commit();

        return product.Id;
    }
    private string GenerateUniqueSlug(string name)
    {
        var baseSlug = SlugGenerator.Generate(name);
        var slug = baseSlug;
        var counter = 2;

        // UWAGA: AsNoTracking dla wydajności
        while (_db.Products.AsNoTracking().Any(p => p.Slug == slug))
        {
            slug = $"{baseSlug}-{counter}";
            counter++;
        }

        return slug;
    }
    public ProductDetailsResponse? GetProductBySlug(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug))
            return null;

        // Ładujemy to, co potrzebne na kartę produktu
        var product = _db.Products
            .AsNoTracking()
            .Include(p => p.Images)
            .Include(p => p.Variants)
                .ThenInclude(v => v.Inventory)
            .FirstOrDefault(p => p.Slug == slug);

        if (product is null)
            return null;

        // Wybór „domyślnego” wariantu (MVP):
        // jeśli masz jakąś flagę default - użyj jej,
        // a na teraz bierzemy pierwszy po Id.
        var defaultVariant = product.Variants
            .OrderBy(v => v.Id)
            .FirstOrDefault();

        var mainImageUrl = product.Images
            .Where(i => i.IsMain)
            .OrderBy(i => i.SortOrder)
            .Select(i => i.Url)
            .FirstOrDefault();

        var allImages = product.Images
            .OrderBy(i => i.SortOrder)
            .Select(i => i.Url)
            .ToList();

        var variants = product.Variants
            .OrderBy(v => v.Id)
            .Select(v => new ProductVariantResponse
            {
                Id = v.Id,
                Sku = v.Sku,
                Price = v.Price,
                Size = v.Size,
                Material = v.Material,
                Color = v.Color,
                Quantity = v.Inventory != null ? v.Inventory.Quantity : 0
            })
            .ToList();

        return new ProductDetailsResponse
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            Description = product.Description,
            IsActive = product.IsActive,

            MainImageUrl = mainImageUrl,
            ImageUrls = allImages,

            Variants = variants,

            Price = defaultVariant?.Price ?? 0m,
            Quantity = defaultVariant?.Inventory?.Quantity ?? 0
        };
    }
    public ProductDetailsResponse? UpdateProduct(Guid id, UpdateProductRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            throw new ArgumentException("Name is required.");

        var product = _db.Products
            .Include(p => p.Images)
            .Include(p => p.Variants)
                .ThenInclude(v => v.Inventory)
            .FirstOrDefault(p => p.Id == id);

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
            // ZASADA 4B: zawsze regenerujemy slug po zmianie nazwy
            product.Slug = GenerateUniqueSlug(product.Name);
        }

        _db.SaveChanges();

        // Skorzystaj z tej samej mapy co w GetBySlug, żeby response był spójny
        return new ProductDetailsResponse
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            Description = product.Description,
            IsActive = product.IsActive,
            MainImageUrl = product.Images
                .Where(i => i.IsMain)
                .OrderBy(i => i.SortOrder)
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
                    Quantity = v.Inventory != null ? v.Inventory.Quantity : 0
                })
                .ToList(),
            Price = product.Variants.OrderBy(v => v.Id).FirstOrDefault()?.Price ?? 0m,
            Quantity = product.Variants.OrderBy(v => v.Id).FirstOrDefault()?.Inventory?.Quantity ?? 0
        };
    }
}

