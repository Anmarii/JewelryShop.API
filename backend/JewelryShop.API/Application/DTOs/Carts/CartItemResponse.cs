namespace JewelryShop.API.Application.DTOs.Carts;

public class CartItemResponse
{
    public Guid ProductVariantId { get; set; }
    public string? Sku { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }   // LIVE
    public decimal LineTotal { get; set; }
}
