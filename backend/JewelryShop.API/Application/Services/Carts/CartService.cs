using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Application.Services.Carts;

public sealed class CartService : ICartService
{
    private readonly AppDbContext _db;

    public CartService(AppDbContext db)
    {
        _db = db;
    }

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
        var cart = await LoadCartForWrite(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        await SanitizeCartAsync(cart);

        // po sanitize możesz mapować z obiektu (tracking) albo zrobić fresh read (AsNoTracking)
        // Najczyściej:
        var fresh = await LoadCartForRead(cartId);
        if (fresh is null)
            throw new CartNotFoundException(cartId);

        return MapCart(fresh);
    }


    public async Task<CartResponse> AddItemAsync(Guid cartId, AddCartItemRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        var cart = await LoadCartForWrite(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var variant = await LoadVariantForCartRules(request.ProductVariantId);
        if (variant is null)
            throw new VariantNotFoundException(request.ProductVariantId);

        EnsureProductActive(variant);

        // stock rule: current in cart + add <= stock
        EnsureStockForAdd(variant, cart, request.ProductVariantId, request.Quantity);

        var existingItem = cart.Items.FirstOrDefault(i => i.ProductVariantId == request.ProductVariantId);

        if (existingItem is null)
        {
            var newItem = new CartItem
            {
                Id = Guid.NewGuid(),
                CartId = cart.Id,
                ProductVariantId = request.ProductVariantId,
                Quantity = request.Quantity,
                UnitPrice = variant.Price,
                CreatedAt = DateTime.UtcNow
            };

            // KLUCZ: DbSet.Add => EF ma stan Added => będzie INSERT
            _db.CartItems.Add(newItem);

            // opcjonalnie, dla spójności obiektowej
            cart.Items.Add(newItem);
        }
        else
        {
            existingItem.Quantity += request.Quantity;
            existingItem.UpdatedAt = DateTime.UtcNow;
        }

        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var fresh = await LoadCartForRead(cartId);
        if (fresh is null)
            throw new CartNotFoundException(cartId);

        return MapCart(fresh);
    }

    public async Task<CartResponse> UpdateItemQuantityAsync(Guid cartId, Guid productVariantId, UpdateCartItemQuantityRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        var cart = await LoadCartForWrite(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        var variant = await LoadVariantForCartRules(productVariantId);
        if (variant is null)
            throw new VariantNotFoundException(productVariantId);

        EnsureProductActive(variant);

        // stock rule: exact quantity <= stock
        EnsureStockForExactQuantity(variant, request.Quantity);

        item.Quantity = request.Quantity;
        item.UpdatedAt = DateTime.UtcNow;
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var fresh = await LoadCartForRead(cartId);
        if (fresh is null)
            throw new CartNotFoundException(cartId);

        return MapCart(fresh);
    }

    public async Task<CartResponse> RemoveItemAsync(Guid cartId, Guid productVariantId)
    {
        var cart = await LoadCartForWrite(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == productVariantId);
        if (item is null)
            throw new CartItemNotFoundException(cartId, productVariantId);

        cart.Items.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var fresh = await LoadCartForRead(cartId);
        if (fresh is null)
            throw new CartNotFoundException(cartId);

        return MapCart(fresh);
    }

    public async Task DeleteCartAsync(Guid cartId)
    {
        var cart = await _db.Carts.FirstOrDefaultAsync(c => c.Id == cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        _db.Carts.Remove(cart);
        await _db.SaveChangesAsync();
    }

    private async Task<bool> SanitizeCartAsync(Cart cart)
    {
        var changed = false;

        // kopiujemy listę, bo będziemy usuwać w trakcie iteracji
        var items = cart.Items.ToList();

        foreach (var item in items)
        {
            var variant = item.ProductVariant;

            // 1) brak wariantu -> usuń pozycję
            if (variant is null)
            {
                _db.CartItems.Remove(item);
                cart.Items.Remove(item);
                changed = true;
                continue;
            }

            // 2) brak produktu lub produkt nieaktywny -> usuń
            var product = variant.Product;
            if (product is null || !product.IsActive)
            {
                _db.CartItems.Remove(item);
                cart.Items.Remove(item);
                changed = true;
                continue;
            }

            // 3) stock
            var available = variant.InventoryItem?.Quantity ?? 0;

            // brak stocku -> usuń
            if (available <= 0)
            {
                _db.CartItems.Remove(item);
                cart.Items.Remove(item);
                changed = true;
                continue;
            }

            // 4) clamp qty
            if (item.Quantity > available)
            {
                item.Quantity = available;
                item.UpdatedAt = DateTime.UtcNow;
                changed = true;
            }

            // (opcjonalnie) jeżeli ktoś ma Quantity <= 0 (błędy danych) -> usuń
            if (item.Quantity <= 0)
            {
                _db.CartItems.Remove(item);
                cart.Items.Remove(item);
                changed = true;
            }
        }

        if (changed)
        {
            cart.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }

        return changed;
    }

    public async Task<ValidateCartResponse> ValidateCartAsync(Guid cartId)
    {
        // Czytamy tracking OFF (walidacja nie zmienia DB)
        var cart = await LoadCartForRead(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var response = new ValidateCartResponse
        {
            CartId = cart.Id
        };

        foreach (var item in cart.Items.OrderBy(i => i.CreatedAt))
        {
            var variant = item.ProductVariant;
            var product = variant?.Product;

            var available = variant?.InventoryItem?.Quantity ?? 0;
            var isActive = product?.IsActive ?? false;

            var currentPrice = variant?.Price ?? 0m;

            // PriceAtAdd: tylko jeśli zapisujesz UnitPrice przy dodaniu (u Ciebie pole jest w CartItem)
            // Jeśli nie chcesz tego używać, zostaw PriceAtAdd = null i PriceChanged = false.
            decimal? priceAtAdd = item.UnitPrice > 0m ? item.UnitPrice : null;
            var priceChanged = priceAtAdd.HasValue && priceAtAdd.Value != currentPrice;

            var itemResult = new CartValidationItemResult
            {
                ProductVariantId = item.ProductVariantId,
                RequestedQuantity = item.Quantity,
                AvailableQuantity = available,
                IsProductActive = isActive,
                CurrentUnitPrice = currentPrice,
                PriceAtAdd = priceAtAdd,
                PriceChanged = priceChanged
            };

            // 1) variant missing (teoretycznie przy Include raczej null, ale zostawiamy regułę)
            if (variant is null)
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
            if (!isActive)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "INACTIVE_PRODUCT",
                    Message = "Produkt jest nieaktywny. Pozycja nie może być kupiona."
                });
            }

            // 3) stock
            if (available <= 0)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "OUT_OF_STOCK",
                    Message = "Brak produktu na stanie. Pozycja nie może być kupiona."
                });
            }
            else if (item.Quantity > available)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "QTY_EXCEEDS_STOCK",
                    Message = "Ilość w koszyku przekracza dostępny stan. Należy zmniejszyć ilość.",
                    SuggestedQuantity = available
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

        // blokery checkout: brak aktywności, brak stocku, qty>stock, variant missing
        bool hasBlockingErrors = response.Items.Any(x =>
            x.Issues.Any(i =>
                i.Code is "VARIANT_NOT_FOUND" or "INACTIVE_PRODUCT" or "OUT_OF_STOCK" or "QTY_EXCEEDS_STOCK"
            ));

        bool hasWarnings = response.Items.Any(x =>
            x.Issues.Any(i => i.Code is "PRICE_CHANGED"));

        response.IsValid = !hasBlockingErrors;
        response.HasWarnings = hasWarnings;

        return response;
        
    }



    // =========================
    // Queries
    // =========================

    private async Task<Cart?> LoadCartForRead(Guid cartId)
    {
        return await _db.Carts
            .AsNoTracking()
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                        .ThenInclude(p => p.Images)
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(c => c.Id == cartId);
    }

    private async Task<Cart?> LoadCartForWrite(Guid cartId)
    {
        return await _db.Carts
            // NIE AsNoTracking()
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                        .ThenInclude(p => p.Images)
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.InventoryItem)
            .FirstOrDefaultAsync(c => c.Id == cartId);
    }


    private async Task<ProductVariant?> LoadVariantForCartRules(Guid variantId)
    {
        return await _db.ProductVariants
            .AsNoTracking()
            .Include(v => v.Product)
            .Include(v => v.InventoryItem)
            .FirstOrDefaultAsync(v => v.Id == variantId);
    }

    // =========================
    // Business rules
    // =========================

    private static void EnsureProductActive(ProductVariant variant)
    {
        if (variant.Product is null || !variant.Product.IsActive)
            throw new InactiveProductException("Product is inactive.");
    }

    private static int GetStock(ProductVariant variant)
        => variant.InventoryItem?.Quantity ?? 0;

    private static void EnsureStockForExactQuantity(ProductVariant variant, int requestedQuantity)
    {
        var available = GetStock(variant);

        if (requestedQuantity > available)
            throw new NotEnoughStockException(
                variantId: variant.Id,
                requested: requestedQuantity,
                available: available,
                currentInCart: 0
            );
    }

    private static void EnsureStockForAdd(ProductVariant variant, Cart cart, Guid variantId, int addQuantity)
    {
        var available = GetStock(variant);

        var currentInCart = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId)?.Quantity ?? 0;
        var requested = currentInCart + addQuantity;

        if (requested > available)
            throw new NotEnoughStockException(
                variantId: variantId,
                requested: requested,
                available: available,
                currentInCart: currentInCart
            );
    }

    // =========================
    // Mapping
    // =========================

    private CartResponse MapCart(Cart cart)
    {
        var items = cart.Items.Select(item =>
        {
            var variant = item.ProductVariant;
            var product = variant?.Product;

            var livePrice = variant?.Price ?? 0m;
            var quantity = item.Quantity;
            var lineTotal = livePrice * quantity;

            var mainImage = product?.Images?
                .OrderBy(i => i.SortOrder)
                .FirstOrDefault(i => i.IsMain)
                ?? product?.Images?.OrderBy(i => i.SortOrder).FirstOrDefault();

            return new CartItemResponse
            {
                ProductVariantId = item.ProductVariantId,

                ProductName = product?.Name,
                ProductSlug = product?.Slug,
                MainImageUrl = mainImage?.Url,

                SkuSnapshot = variant?.Sku,

                Quantity = quantity,
                AvailableQuantity = variant?.InventoryItem?.Quantity ?? 0,
                IsActive = product?.IsActive ?? false,

                UnitPriceSnapshot = livePrice,
                LineTotalSnapshot = lineTotal
            };
        }).ToList();

        var total = items.Sum(i => i.LineTotalSnapshot);
        var totalQuantity = items.Sum(i => i.Quantity);

        return new CartResponse
        {
            Id = cart.Id,
            Items = items,
            Total = total,
            TotalQuantity = totalQuantity
        };
    }

}


