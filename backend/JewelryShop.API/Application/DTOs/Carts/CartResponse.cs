namespace JewelryShop.API.Application.DTOs.Carts;

public class CartResponse
{
    public Guid Id { get; set; }
    public List<CartItemResponse> Items { get; set; } = new();
    public decimal Total { get; set; }
    public int TotalQuantity { get; set; }
}
