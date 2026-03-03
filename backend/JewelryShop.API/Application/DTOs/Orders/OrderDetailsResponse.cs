namespace JewelryShop.API.Application.DTOs.Orders;

public class OrderDetailsResponse
{
    public Guid Id { get; set; }
    public string Status { get; set; } = null!;
    public string Currency { get; set; } = null!;
    public decimal TotalAmount { get; set; }
    public int TotalQuantity { get; set; }
    public DateTime CreatedAt { get; set; }
    public string CustomerEmail { get; set; } = null!;
    public string? CustomerName { get; set; }
    public List<OrderItemResponse> Items { get; set; } = new();
}
