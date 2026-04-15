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
            UserId = null,
            IsCheckedOut = false,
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
        var dto = await GetCartDtoAsync(cartId);
        if (dto is null)
            throw new CartNotFoundException(cartId);

        return dto;
    }

    public async Task<CartResponse> AddItemAsync(Guid cartId, AddCartItemRequest request)
    {
        if (request.Quantity < 1)
            throw new InvalidQuantityException("Quantity must be at least 1.");

        var cart = await LoadCartForWriteAsync(cartId);
        if (cart is null)
            throw new CartNotFoundException(cartId);

        var vr = await GetVariantRulesAsync(request.ProductVariantId);
        if (vr is null)
            throw new VariantNotFoundException(request.ProductVariantId);

        if (!vr.IsProductActive)
            throw new InactiveProductException("Product is inactive.");

        var currentInCart = cart.Items
            .FirstOrDefault(i => i.ProductVariantId == request.ProductVariantId)?.Quantity ?? 0;

        var requested = currentInCart + request.Quantity;

        if (requested > vr.AvailableQuantity)
        {
            throw new NotEnoughStockException(
                variantId: request.ProductVariantId,
                requested: requested,
                available: vr.AvailableQuantity,
                currentInCart: currentInCart
            );
        }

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
        {
            throw new NotEnoughStockException(
                variantId: productVariantId,
                requested: request.Quantity,
                available: vr.AvailableQuantity,
                currentInCart: item.Quantity
            );
        }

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
        _db.CartItems.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return (await GetCartDtoAsync(cartId)) ?? throw new CartNotFoundException(cartId);
    }

    public async Task DeleteCartAsync(Guid cartId)
    {
        var cart = await _db.Carts
            .FirstOrDefaultAsync(c => c.Id == cartId && !c.IsCheckedOut);

        if (cart is null)
            throw new CartNotFoundException(cartId);

        _db.Carts.Remove(cart);
        await _db.SaveChangesAsync();
    }

    public async Task<ValidateCartResponse> ValidateCartAsync(Guid cartId)
    {
        var cartExists = await _db.Carts
            .AsNoTracking()
            .AnyAsync(c => c.Id == cartId && !c.IsCheckedOut);

        if (!cartExists)
            throw new CartNotFoundException(cartId);

        var rows = await (
            from ci in _db.CartItems.AsNoTracking()
            where ci.CartId == cartId

            join v in _db.ProductVariants.AsNoTracking()
                on ci.ProductVariantId equals v.Id into vj
            from v in vj.DefaultIfEmpty()

            join p in _db.Products.AsNoTracking()
                on v.ProductId equals p.Id into pj
            from p in pj.DefaultIfEmpty()

            join inv in _db.InventoryItems.AsNoTracking()
                on v.Id equals inv.ProductVariantId into invj
            from inv in invj.DefaultIfEmpty()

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

                Sku = v != null ? v.Sku : null,
                ProductName = p != null ? p.Name : null,
                ProductSlug = p != null ? p.Slug : null,

                MainImageUrl = (p != null)
                    ? _db.ProductImages
                        .AsNoTracking()
                        .Where(img => img.ProductId == p.Id)
                        .OrderByDescending(img => img.IsMain)
                        .ThenBy(img => img.SortOrder)
                        .Select(img => img.Url)
                        .FirstOrDefault()
                    : null
            }
        )
        .OrderBy(x => x.CreatedAt)
        .ToListAsync();
        var now = DateTime.UtcNow;
        var variantIds = rows.Select(x => x.ProductVariantId).Distinct().ToList();
        var activeReservationsByVariant = variantIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _db.OrderStockReservations
                .AsNoTracking()
                .Where(r =>
                    variantIds.Contains(r.ProductVariantId) &&
                    r.Status == StockReservationStatus.Reserved &&
                    r.ReservedUntil > now)
                .GroupBy(r => r.ProductVariantId)
                .Select(g => new { VariantId = g.Key, ReservedQuantity = g.Sum(x => x.Quantity) })
                .ToDictionaryAsync(x => x.VariantId, x => x.ReservedQuantity);

        var response = new ValidateCartResponse
        {
            CartId = cartId
        };

        foreach (var x in rows)
        {
            var priceAtAdd = x.PriceAtAdd > 0m ? x.PriceAtAdd : (decimal?)null;
            var priceChanged = priceAtAdd.HasValue && priceAtAdd.Value != x.CurrentUnitPrice;

            var itemResult = new CartValidationItemResult
            {
                ProductVariantId = x.ProductVariantId,
                RequestedQuantity = x.RequestedQuantity,
                AvailableQuantity = Math.Max(
                    0,
                    x.AvailableQuantity - activeReservationsByVariant.GetValueOrDefault(x.ProductVariantId)),
                IsProductActive = x.IsProductActive,
                CurrentUnitPrice = x.CurrentUnitPrice,
                PriceAtAdd = priceAtAdd,
                PriceChanged = priceChanged
            };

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

            if (!x.IsProductActive)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "INACTIVE_PRODUCT",
                    Message = "Produkt jest nieaktywny. Pozycja nie może być kupiona."
                });
            }

            if (itemResult.AvailableQuantity <= 0)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "OUT_OF_STOCK",
                    Message = "Brak produktu na stanie. Pozycja nie może być kupiona."
                });
            }
            else if (x.RequestedQuantity > itemResult.AvailableQuantity)
            {
                itemResult.Issues.Add(new CartValidationIssue
                {
                    Code = "QTY_EXCEEDS_STOCK",
                    Message = "Ilość w koszyku przekracza dostępny stan. Należy zmniejszyć ilość.",
                    SuggestedQuantity = itemResult.AvailableQuantity
                });
            }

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

        bool hasBlockingErrors = response.Items.Any(x =>
            x.Issues.Any(i =>
                i.Code is "VARIANT_NOT_FOUND" or "INACTIVE_PRODUCT" or "OUT_OF_STOCK" or "QTY_EXCEEDS_STOCK"));

        bool hasWarnings = response.Items.Any(x =>
            x.Issues.Any(i => i.Code is "PRICE_CHANGED"));

        response.IsValid = !hasBlockingErrors;
        response.HasWarnings = hasWarnings;

        return response;
    }

    // =========================
    // Current-cart aware API
    // =========================

    public async Task<CartResponse> GetCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie)
    {
        var cart = await ResolveCurrentCartEntityAsync(userId, cartIdFromCookie, createIfMissing: false);
        return (await GetCartDtoAsync(cart.Id)) ?? throw new CartNotFoundException(cart.Id);
    }

    public async Task<CartResponse> AddItemToCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie, AddCartItemRequest request)
    {
        var cart = await ResolveCurrentCartEntityAsync(userId, cartIdFromCookie, createIfMissing: true);
        return await AddItemAsync(cart.Id, request);
    }

    public async Task<CartResponse> UpdateCurrentItemQuantityAsync(
        Guid? userId,
        Guid? cartIdFromCookie,
        Guid productVariantId,
        UpdateCartItemQuantityRequest request)
    {
        var cart = await ResolveCurrentCartEntityAsync(userId, cartIdFromCookie, createIfMissing: false);
        return await UpdateItemQuantityAsync(cart.Id, productVariantId, request);
    }

    public async Task<CartResponse> RemoveCurrentItemAsync(Guid? userId, Guid? cartIdFromCookie, Guid productVariantId)
    {
        var cart = await ResolveCurrentCartEntityAsync(userId, cartIdFromCookie, createIfMissing: false);
        return await RemoveItemAsync(cart.Id, productVariantId);
    }

    public async Task<ValidateCartResponse> ValidateCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie)
    {
        var cart = await ResolveCurrentCartEntityAsync(userId, cartIdFromCookie, createIfMissing: false);
        return await ValidateCartAsync(cart.Id);
    }

    public async Task DeleteCurrentCartAsync(Guid? userId, Guid? cartIdFromCookie)
    {
        var cart = await ResolveCurrentCartEntityAsync(userId, cartIdFromCookie, createIfMissing: false);
        await DeleteCartAsync(cart.Id);
    }

    public async Task<Cart> ResolveCurrentCartEntityAsync(Guid? userId, Guid? cartIdFromCookie, bool createIfMissing)
    {
        Cart? cookieCart = null;
        Cart? userCart = null;

        if (cartIdFromCookie.HasValue)
        {
            cookieCart = await _db.Carts
                .Include(c => c.Items)
                .FirstOrDefaultAsync(c =>
                    c.Id == cartIdFromCookie.Value &&
                    !c.IsCheckedOut);

            if (cookieCart is null && !createIfMissing)
                cookieCart = await TryReopenCheckedOutCartAsync(cartIdFromCookie.Value, userId);
        }

        if (userId.HasValue)
        {
            userCart = await _db.Carts
                .Include(c => c.Items)
                .FirstOrDefaultAsync(c =>
                    c.UserId == userId.Value &&
                    !c.IsCheckedOut);
        }

        // GOŚĆ
        if (!userId.HasValue)
        {
            if (cookieCart is not null && cookieCart.UserId == null)
                return cookieCart;

            if (!createIfMissing)
                throw new CartNotFoundException(cartIdFromCookie ?? Guid.Empty);

            var guestCart = new Cart
            {
                Id = Guid.NewGuid(),
                UserId = null,
                IsCheckedOut = false,
                CreatedAt = DateTime.UtcNow
            };

            _db.Carts.Add(guestCart);
            await _db.SaveChangesAsync();

            return guestCart;
        }

        var userIdValue = userId.Value;

        // USER ZALOGOWANY I MA JUŻ SWÓJ CART
        if (userCart is not null)
        {
            if (cookieCart is not null &&
                cookieCart.Id != userCart.Id &&
                cookieCart.UserId == null)
            {
                MergeCartItems(cookieCart, userCart);
                _db.Carts.Remove(cookieCart);
                await _db.SaveChangesAsync();
            }

            return userCart;
        }

        // USER ZALOGOWANY, NIE MA USER CART, ALE MA GUEST CART
        if (cookieCart is not null && cookieCart.UserId == null)
        {
            cookieCart.UserId = userIdValue;
            cookieCart.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return cookieCart;
        }

        // USER ZALOGOWANY, NIE MA NIC
        if (!createIfMissing)
            throw new CartNotFoundException(cartIdFromCookie ?? Guid.Empty);

        var newUserCart = new Cart
        {
            Id = Guid.NewGuid(),
            UserId = userIdValue,
            IsCheckedOut = false,
            CreatedAt = DateTime.UtcNow
        };

        _db.Carts.Add(newUserCart);
        await _db.SaveChangesAsync();

        return newUserCart;
    }

    private async Task<Cart?> TryReopenCheckedOutCartAsync(Guid cartId, Guid? userId)
    {
        var cart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId && c.IsCheckedOut);

        if (cart is null)
            return null;

        if (userId.HasValue && cart.UserId != userId.Value)
            return null;

        if (!userId.HasValue && cart.UserId is not null)
            return null;

        var canReopen = await _db.Orders.AnyAsync(o =>
            o.CartId == cart.Id &&
            o.Status == OrderStatus.Pending &&
            o.PaymentStatus != PaymentStatus.Paid);

        if (!canReopen)
            return null;

        cart.IsCheckedOut = false;
        cart.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return cart;
    }

    // =========================
    // Queries (Light)
    // =========================

    private Task<Cart?> LoadCartForWriteAsync(Guid cartId)
    {
        return _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == cartId && !c.IsCheckedOut);
    }

    private sealed record VariantRules(
        bool IsProductActive,
        int AvailableQuantity,
        decimal Price
    );

    private Task<VariantRules?> GetVariantRulesAsync(Guid variantId)
    {
        return _db.ProductVariants
            .AsNoTracking()
            .Where(v => v.Id == variantId)
            .Select(v => new VariantRules(
                v.Product.IsActive,
                v.InventoryItem != null ? v.InventoryItem.Quantity : 0,
                v.Price
            ))
            .FirstOrDefaultAsync();
    }

    // =========================
    // Cart DTO projection
    // =========================

    private Task<CartResponse?> GetCartDtoAsync(Guid cartId)
    {
        return _db.Carts
            .AsNoTracking()
            .Where(c => c.Id == cartId && !c.IsCheckedOut)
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
                            .OrderByDescending(img => img.IsMain)
                            .ThenBy(img => img.SortOrder)
                            .Select(img => img.Url)
                            .FirstOrDefault(),
                        Sku = i.ProductVariant.Sku,
                        Quantity = i.Quantity,
                        AvailableQuantity = i.ProductVariant.InventoryItem != null
                            ? i.ProductVariant.InventoryItem.Quantity
                            : 0,
                        IsActive = i.ProductVariant.Product.IsActive,
                        UnitPrice = i.ProductVariant.Price,
                        LineTotal = i.ProductVariant.Price * i.Quantity
                    })
                    .ToList(),
                Total = c.Items.Sum(i => i.ProductVariant!.Price * i.Quantity),
                TotalQuantity = c.Items.Sum(i => i.Quantity)
            })
            .FirstOrDefaultAsync();
    }

    private void MergeCartItems(Cart sourceCart, Cart targetCart)
    {
        foreach (var sourceItem in sourceCart.Items)
        {
            var existingTargetItem = targetCart.Items
                .FirstOrDefault(x => x.ProductVariantId == sourceItem.ProductVariantId);

            if (existingTargetItem is null)
            {
                var newItem = new CartItem
                {
                    Id = Guid.NewGuid(),
                    CartId = targetCart.Id,
                    ProductVariantId = sourceItem.ProductVariantId,
                    Quantity = sourceItem.Quantity,
                    UnitPrice = sourceItem.UnitPrice,
                    CreatedAt = DateTime.UtcNow
                };

                _db.CartItems.Add(newItem);
                targetCart.Items.Add(newItem);
            }
            else
            {
                existingTargetItem.Quantity += sourceItem.Quantity;
                existingTargetItem.UpdatedAt = DateTime.UtcNow;
            }
        }

        targetCart.UpdatedAt = DateTime.UtcNow;
    }
}