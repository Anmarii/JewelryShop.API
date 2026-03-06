namespace JewelryShop.API.Application.DTOs.Orders;

public class OrderStatusHistoryResponse
{
    public Guid Id { get; set; }
    public string Field { get; set; } = string.Empty;
    public string? OldValue { get; set; }
    public string NewValue { get; set; } = string.Empty;
    public string? Comment { get; set; }
    public string? ChangedBy { get; set; }
    public DateTime CreatedAt { get; set; }
}