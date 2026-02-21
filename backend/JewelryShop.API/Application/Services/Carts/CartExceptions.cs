namespace JewelryShop.API.Application.Services.Carts;

public class CartNotFoundException : Exception
{
    public Guid CartId { get; }
    public CartNotFoundException(Guid cartId) : base($"Cart not found: {cartId}")
    {
        CartId = cartId;
    }
}

public class CartItemNotFoundException : Exception
{
    public Guid CartId { get; }
    public Guid ProductVariantId { get; }

    public CartItemNotFoundException(Guid cartId, Guid productVariantId)
        : base($"Cart item not found. Cart: {cartId}, Variant: {productVariantId}")
    {
        CartId = cartId;
        ProductVariantId = productVariantId;
    }
}

public class VariantNotFoundException : Exception
{
    public Guid VariantId { get; }
    public VariantNotFoundException(Guid variantId) : base($"Variant not found: {variantId}")
    {
        VariantId = variantId;
    }
}

public class InactiveProductException : Exception
{
    public InactiveProductException(string message) : base(message) { }
}

public class NotEnoughStockException : Exception
{
    public Guid VariantId { get; }
    public int Requested { get; }
    public int Available { get; }
    public int CurrentInCart { get; }
    public int MaxAdditional { get; }

    public NotEnoughStockException(Guid variantId, int requested, int available, int currentInCart)
        : base($"Not enough stock for variant {variantId}. Requested: {requested}, available: {available}.")
    {
        VariantId = variantId;
        Requested = requested;
        Available = available;
        CurrentInCart = currentInCart;
        MaxAdditional = Math.Max(0, available - currentInCart);
    }
}

public class InvalidQuantityException : Exception
{
    public InvalidQuantityException(string message) : base(message) { }
}

public class CartConcurrencyException : Exception
{
    public Guid CartId { get; }

    public CartConcurrencyException(Guid cartId, string? message = null)
        : base(message ?? $"Cart was modified concurrently: {cartId}")
    {
        CartId = cartId;
    }
}
