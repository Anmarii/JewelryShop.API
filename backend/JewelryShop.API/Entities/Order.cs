using JewelryShop.API.Entities;
using System.ComponentModel.DataAnnotations;

public class Order : BaseEntity
{
    public OrderStatus Status { get; set; } = OrderStatus.PendingPayment;

    [MaxLength(3)]
    public string Currency { get; set; } = "EUR";

    public decimal TotalAmount { get; set; }
    public int TotalQuantity { get; set; }

    public Guid? CartId { get; set; }

    // ✅ NOWE: kto jest właścicielem zamówienia (nullable dla guest)
    public Guid? UserId { get; set; }
    public AppUser? User { get; set; }

    // ✅ NOWE: snapshot danych klienta (minimum email!)
    [MaxLength(256)]
    public string CustomerEmail { get; set; } = null!;

    [MaxLength(128)]
    public string? CustomerName { get; set; }

    // publiczny token do podglądu zamówienia (dla guest)
    [MaxLength(64)]
    public string PublicToken { get; set; } = null!;

    public DateTime PublicTokenExpiresAt { get; set; }

    // opcjonalnie: czy email z linkiem wysłany
    public DateTime? ClaimEmailSentAt { get; set; }

    public List<OrderItem> Items { get; set; } = new();
    public List<OrderStockReservation> StockReservations { get; set; } = new();
}