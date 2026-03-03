public class MyOrderListItemResponse
{
    public Guid Id { get; set; }
    public string Status { get; set; } = null!;
    public string Currency { get; set; } = null!;
    public decimal TotalAmount { get; set; }
    public int TotalQuantity { get; set; }
    public DateTime CreatedAt { get; set; }
}
