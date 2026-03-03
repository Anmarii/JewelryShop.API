namespace JewelryShop.API.Entities;

public enum PaymentStatus
{
    Created = 0,
    RequiresAction = 1,
    Succeeded = 2,
    Failed = 3,
    Cancelled = 4,
    Refunded = 5
}