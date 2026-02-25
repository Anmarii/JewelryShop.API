namespace JewelryShop.API.Entities;

public enum StockReservationStatus
{
    Reserved = 0,
    Converted = 1,
    Released = 2
}

public class OrderStockReservation : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public Guid ProductVariantId { get; set; }
    public ProductVariant ProductVariant { get; set; } = null!;

    public int Quantity { get; set; }
    public DateTime ReservedUntil { get; set; }
    public StockReservationStatus Status { get; set; } = StockReservationStatus.Reserved;
}

