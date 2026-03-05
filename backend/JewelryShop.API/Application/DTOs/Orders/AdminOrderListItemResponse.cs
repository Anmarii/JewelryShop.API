namespace JewelryShop.API.Application.DTOs.Orders;

public class AdminOrderListItemResponse
{
    public Guid Id { get; set; }
    public string Status { get; set; } = string.Empty;
    public string Currency { get; set; } = "EUR";
    public decimal TotalAmount { get; set; }
    public int TotalQuantity { get; set; }
    public DateTime CreatedAt { get; set; }
    public string CustomerEmail { get; set; } = string.Empty;
    public string? CustomerName { get; set; }
}