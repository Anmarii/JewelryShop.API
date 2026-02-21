namespace JewelryShop.API.Entities;

public enum OrderStatus
{
    PendingPayment =0,
    Paid = 1,
    Shipped = 2,
    Completed = 3,
    Cancelled = 4,
    PaymentHold = 5,
    ManualReview = 6
}
