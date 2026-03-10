using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class Order : BaseEntity
{
    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;
    public FulfillmentStatus FulfillmentStatus { get; set; } = FulfillmentStatus.Unfulfilled;

    [MaxLength(64)]
    public string OrderNumber { get; set; } = null!;

    [MaxLength(3)]
    public string Currency { get; set; } = "EUR";

    public decimal SubtotalAmount { get; set; }
    public decimal ShippingAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public int TotalQuantity { get; set; }

    public Guid? CartId { get; set; }

    public Guid? UserId { get; set; }
    public AppUser? User { get; set; }

    [MaxLength(256)]
    public string CustomerEmail { get; set; } = null!;

    [MaxLength(128)]
    public string? CustomerName { get; set; }

    [MaxLength(64)]
    public string? ShippingMethodCode { get; set; }

    [MaxLength(128)]
    public string? ShippingMethodName { get; set; }

    [MaxLength(64)]
    public string? ShippingCarrier { get; set; }

    public DateTime? PaidAt { get; set; }

    public OrderAddress BillingAddress { get; set; } = new();
    public OrderAddress ShippingAddress { get; set; } = new();

    [MaxLength(64)]
    public string PublicToken { get; set; } = null!;

    public DateTime PublicTokenExpiresAt { get; set; }

    public DateTime? ClaimEmailSentAt { get; set; }

    public List<OrderItem> Items { get; set; } = new();
    public List<OrderStockReservation> StockReservations { get; set; } = new();
    public List<OrderStatusHistory> StatusHistory { get; set; } = new();
    public List<Shipment> Shipments { get; set; } = new();
    public List<ReturnRequest> ReturnRequests { get; set; } = new();
}