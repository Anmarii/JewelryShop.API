namespace JewelryShop.API.Application.DTOs.Carts;

public sealed class ValidateCartResponse
{
    public Guid CartId { get; set; }

    // Czy można przejść do checkout (brak błędów blokujących)
    public bool IsValid { get; set; }

    // Czy są jakiekolwiek zmiany wymagające uwagi (np. price changed)
    public bool HasWarnings { get; set; }

    public List<CartValidationItemResult> Items { get; set; } = new();
}

public sealed class CartValidationItemResult
{
    public Guid ProductVariantId { get; set; }
    public string? ProductName { get; set; }
    public string? ProductSlug { get; set; }
    public string? MainImageUrl { get; set; }
    public string? Sku { get; set; }
    public int RequestedQuantity { get; set; }
    public int AvailableQuantity { get; set; }

    public bool IsProductActive { get; set; }

    public decimal CurrentUnitPrice { get; set; }   // live price z wariantu
    public decimal? PriceAtAdd { get; set; }        // z CartItem.UnitPrice (jeśli używasz)
    public bool PriceChanged { get; set; }

    public List<CartValidationIssue> Issues { get; set; } = new();
}

public sealed class CartValidationIssue
{
    // np. "VARIANT_NOT_FOUND", "INACTIVE_PRODUCT", "OUT_OF_STOCK", "QTY_EXCEEDS_STOCK", "PRICE_CHANGED"
    public string Code { get; set; } = "";
    public string Message { get; set; } = "";

    // np. sugerowana ilość gdy trzeba przyciąć
    public int? SuggestedQuantity { get; set; }
}
