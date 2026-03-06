namespace JewelryShop.API.Entities;

public enum FulfillmentStatus
{
    Unfulfilled = 0,
    Processing = 1,
    Packed = 2,
    ReadyToShip = 3,
    Shipped = 4,
    Delivered = 5,
    Returned = 6
}