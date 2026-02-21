using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class Order : BaseEntity
{
    public OrderStatus Status { get; set; } = OrderStatus.PendingPayment;
    [MaxLength(3)]
    public string Currency { get; set; } = "EUR";
    public decimal TotalAmount { get; set; }
    public int TotalQuantity { get; set; }

    public Guid? CartId { get; set; }

    public List<OrderItem> Items { get; set; } = new();
    public List<OrderStockReservation> StockReservations { get; set; } = new();
}
