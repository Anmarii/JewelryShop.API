using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Application.Services.Carts;

public sealed class CartService : ICartService
{
    private readonly AppDbContext _db;

    public CartService(AppDbContext db) => _db = db;

    // =========================
    // Public API
    // =========================

    public async Task<CartResponse> CreateCartAsync()
    {
        var cart = new Cart
        {
            Id = Guid.NewGuid(),
            CreatedAt = DateTime.UtcNow
        };

        _db.Carts.Add(cart);
        await _db.SaveChangesAsync();

        // Od razu zwracamy DTO z lekkiego zapytania (albo prosty pusty response)
        return new CartResponse
        {
            Id = cart.Id,
            Items = new List<CartItemResponse>(),
            Total = 0m,
            TotalQuantity = 0
        };
    }

    public async Task<CartResponse> GetCartAsync(Guid cartId)
    {
        // GET nie powinien modyfikować DB (sanitize). Zrobimy tylko lekki read.
        var dto = await GetCartDtoAsync(cartId);
        if (dto is null)
            throw new CartNotFoundException(cartId);

        return dto;
    }

    public async Task<CartResponse> AddItemAsync(Guid cartId, AddCartItemRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        // 1) load cart for write: tylko Items (bez Variant/Product/Images/Inventory)
        var cart = await LoadCartForWriteAsync(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        // 2) rules data: minimalny query po variantId (product active + stock + price)
        var vr = await GetVariantRulesAsync(request.ProductVariantId);
        if (vr is null)
            throw new VariantNotFoundException(request.ProductVariantId);

        if (!vr.IsProductActive)
            throw new InactiveProductException("Product is inactive.");

        // 3) stock rule: current in cart + add <= stock
        var currentInCart = cart.Items.FirstOrDefault(i => i.ProductVariantId == request.ProductVariantId)?.Quantity ?? 0;
        var requested = currentInCart + request.Quantity;

        if (requested > vr.AvailableQuantity)
            throw new NotEnoughStockException(
                variantId: request.ProductVariantId,
                requested: requested,
                available: vr.AvailableQuantity,
                currentInCart: currentInCart
            );

        var existing = cart.Items.FirstOrDefault(i => i.ProductVariantId == request.ProductVariantId);

        if (existing is null)
        {
            var newItem = new CartItem
            {
                Id = Guid.NewGuid(),
                CartId = cart.Id,
                ProductVariantId = request.ProductVariantId,
                Quantity = request.Quantity,
                UnitPrice = vr.Price,
                CreatedAt = DateTime.UtcNow
            };

            _db.CartItems.Add(newItem);
            cart.Items.Add(newItem);
        }
        else
        {
            existing.Quantity = requested;
            existing.UpdatedAt = DateTime.UtcNow;
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        // 4) lekki read DTO po zapisie
        return (await GetCartDtoAsync(cartId)) ?? throw new CartNotFoundException(cartId);
    }

    public async Task<CartResponse> UpdateItemQuantityAsync(Guid cartId, Guid productVariantId, UpdateCartItemQuantityRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        var cart = await LoadCartForWriteAsync(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        var vr = await GetVariantRulesAsync(productVariantId);
        if (vr is null)
            throw new VariantNotFoundException(productVariantId);

        if (!vr.IsProductActive)
            throw new InactiveProductException("Product is inactive.");

        if (request.Quantity > vr.AvailableQuantity)
            throw new NotEnoughStockException(
                variantId: productVariantId,
                requested: request.Quantity,
                available: vr.AvailableQuantity,
                currentInCart: item.Quantity
            );

        item.Quantity = request.Quantity;
        item.UpdatedAt = DateTime.UtcNow;
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return (await GetCartDtoAsync(cartId)) ?? throw new CartNotFoundException(cartId);
    }

    public async Task<CartResponse> RemoveItemAsync(Guid cartId, Guid productVariantId)
    {
        var cart = await LoadCartForWriteAsync(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        cart.Items.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return (await GetCartDtoAsync(cartId)) ?? throw new CartNotFoundException(cartId);
    }

    public async Task DeleteCartAsync(Guid cartId)
    {
        // usuń cart + items (zakładam cascade). Jeśli nie masz cascade, usuń items ręcznie.
        var cart = await _db.Carts.FirstOrDefaultAsync(c => c.Id == cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        _db.Carts.Remove(cart);
        await _db.SaveChangesAsync();
    }

    public async Task<ValidateCartResponse> ValidateCartAsync(Guid cartId)
    {
        // 1) szybkie sprawdzenie czy koszyk istnieje (opcjonalnie, ale czytelne)
        var cartExists = await _db.Carts.AsNoTracking().AnyAsync(c => c.Id == cartId);
        if (!cartExists)
            throw new CartNotFoundException(cartId);

        // 2) Jeden SELECT z LEFT JOINami, wszystko co potrzebne do walidacji
        var rows = await (
            from ci in _db.CartItems.AsNoTracking()
            where ci.CartId == cartId
            join v in _db.ProductVariants.AsNoTracking() on ci.ProductVariantId equals v.Id into vj
            from v in vj.DefaultIfEmpty()

            join p in _db.Products.AsNoTracking() on v.ProductId equals p.Id into pj
            from p in pj.DefaultIfEmpty()

            join inv in _db.InventoryItems.AsNoTracking() on v.Id equals inv.ProductVariantId into invj
            from inv in invj.DefaultIfEmpty()

                // main image: subquery w SELECT (wciąż w 1 SQL; zwykle OUTER APPLY / correlated subquery)
            select new
            {
                ci.ProductVariantId,
                RequestedQuantity = ci.Quantity,
                PriceAtAdd = ci.UnitPrice,
                CreatedAt = ci.CreatedAt,

                VariantExists = v != null,

                IsProductActive = (p != null) && p.IsActive,
                CurrentUnitPrice = v != null ? v.Price : 0m,
                AvailableQuantity = inv != null ? inv.Quantity : 0,

                // jeśli chcesz – możesz też zwracać nazwę/sku do komunikatów
                Sku = v != null ? v.Sku : null,
                ProductName = p != null ? p.Name : null,
                ProductSlug = p != null ? p.Slug : null,

                MainImageUrl = (p != null)
                    ? _db.ProductImages
                        .AsNoTracking()
                        .Where(img => img.ProductId == p.Id)
                        .OrderByDescending(img => img.IsMain)   // IsMain najpierw
                        .ThenBy(img => img.SortOrder)
                        .Select(img => img.Url)
                        .FirstOrDefault()
                    : null
            }
        )
        .OrderBy(x => x.CreatedAt)
        .ToListAsync();

        var response = new ValidateCartResponse { CartId = cartId };

        foreach (var x in rows)
        {
            var priceAtAdd = x.PriceAtAdd > 0m ? x.PriceAtAdd : (decimal?)null;
            var priceChanged = priceAtAdd.HasValue && priceAtAdd.Value != x.CurrentUnitPrice;

            var itemResult = new CartValidationItemResult
            {
                ProductVariantId = x.ProductVariantId,
                RequestedQuantity = x.RequestedQuantity,
                AvailableQuantity = x.AvailableQuantity,
                IsProductActive = x.IsProductActive,
                CurrentUnitPrice = x.CurrentUnitPrice,
                PriceAtAdd = priceAtAdd,
                PriceChanged = priceChanged
            };

            // 1) variant missing
            if (!x.VariantExists)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "VARIANT_NOT_FOUND",
                    Message = "Wariant produktu nie istnieje. Pozycja powinna zostać usunięta z koszyka."
                });

                response.Items.Add(itemResult);
                continue;
            }

            // 2) product inactive
            if (!x.IsProductActive)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "INACTIVE_PRODUCT",
                    Message = "Produkt jest nieaktywny. Pozycja nie może być kupiona."
                });
            }

            // 3) stock
            if (x.AvailableQuantity <= 0)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "OUT_OF_STOCK",
                    Message = "Brak produktu na stanie. Pozycja nie może być kupiona."
                });
            }
            else if (x.RequestedQuantity > x.AvailableQuantity)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "QTY_EXCEEDS_STOCK",
                    Message = "Ilość w koszyku przekracza dostępny stan. Należy zmniejszyć ilość.",
                    SuggestedQuantity = x.AvailableQuantity
                });
            }

            // 4) price changed (warning)
            if (priceChanged)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "PRICE_CHANGED",
                    Message = "Cena produktu uległa zmianie od momentu dodania do koszyka."
                });
            }

            response.Items.Add(itemResult);
        }

        // blokery checkout
        bool hasBlockingErrors = response.Items.Any(x =>
            x.Issues.Any(i =>
                i.Code is "VARIANT_NOT_FOUND" or "INACTIVE_PRODUCT" or "OUT_OF_STOCK" or "QTY_EXCEEDS_STOCK"));

        bool hasWarnings = response.Items.Any(x => x.Issues.Any(i => i.Code is "PRICE_CHANGED"));

        response.IsValid = !hasBlockingErrors;
        response.HasWarnings = hasWarnings;

        return response;
    }
    // =========================
    // Queries (Light)
    // =========================

    private Task<Cart?> LoadCartForWriteAsync(Guid cartId)
        => _db.Carts
            .Include(c => c.Items) // TYLKO items, nic więcej
            .FirstOrDefaultAsync(c => c.Id == cartId);

    private sealed record VariantRules(
        bool IsProductActive,
        int AvailableQuantity,
        decimal Price
    );

    private Task<VariantRules?> GetVariantRulesAsync(Guid variantId)
        => _db.ProductVariants
            .AsNoTracking()
            .Where(v => v.Id == variantId)
            .Select(v => new VariantRules(
    v.Product.IsActive,
    v.InventoryItem != null ? v.InventoryItem.Quantity : 0,
    v.Price
            ))
            .FirstOrDefaultAsync();

    // =========================
    // Cart DTO projection (the key!)
    // =========================

    private Task<CartResponse?> GetCartDtoAsync(Guid cartId)
    {
        return _db.Carts
            .AsNoTracking()
            .Where(c => c.Id == cartId)
            .Select(c => new CartResponse
            {
                Id = c.Id,
                Items = c.Items
                    .OrderBy(i => i.CreatedAt)
                    .Select(i => new CartItemResponse
                    {
                        ProductVariantId = i.ProductVariantId,

                        ProductName = i.ProductVariant!.Product.Name,
                        ProductSlug = i.ProductVariant.Product.Slug,

                        MainImageUrl = i.ProductVariant.Product.Images
                            .OrderBy(img => img.SortOrder)
                            .Select(img => img.Url)
                            .FirstOrDefault(),

                        Sku = i.ProductVariant.Sku,

                        Quantity = i.Quantity,
                        AvailableQuantity = i.ProductVariant.InventoryItem != null ? i.ProductVariant.InventoryItem.Quantity : 0,
                        IsActive = i.ProductVariant.Product.IsActive,

                        // u Ciebie w UI "snapshot" jest livePrice. Nazwa jest myląca, ale zostawiamy:
                        UnitPrice = i.ProductVariant.Price,
                        LineTotal = i.ProductVariant.Price * i.Quantity
                    })
                    .ToList(),

                Total = c.Items.Sum(i => i.ProductVariant!.Price * i.Quantity),
                TotalQuantity = c.Items.Sum(i => i.Quantity)
            })
            .FirstOrDefaultAsync();
    }
}