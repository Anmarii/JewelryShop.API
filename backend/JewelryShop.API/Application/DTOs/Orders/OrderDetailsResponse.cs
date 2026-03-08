namespace JewelryShop.API.Application.DTOs.Orders;

public class OrderDetailsResponse
{
    public Guid Id { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string Status { get; set; } = null!;
    public string PaymentStatus { get; set; } = string.Empty;
    public string FulfillmentStatus { get; set; } = string.Empty;
    public string Currency { get; set; } = null!;
    public decimal SubtotalAmount { get; set; }
    public decimal ShippingAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public int TotalQuantity { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? PaidAt { get; set; }
    public string CustomerEmail { get; set; } = null!;
    public string? CustomerName { get; set; }
    public string? ShippingMethodCode { get; set; }
    public string? ShippingMethodName { get; set; }
    public string? ShippingCarrier { get; set; }
    public bool CanRetryPayment { get; set; }
    public bool CanCancel { get; set; }
    public OrderAddressDto BillingAddress { get; set; } = new();
    public OrderAddressDto ShippingAddress { get; set; } = new();
    public List<OrderShipmentResponse> Shipments { get; set; } = new();
    public List<OrderStatusHistoryResponse> History { get; set; } = new();
    public List<OrderItemResponse> Items { get; set; } = new();
}