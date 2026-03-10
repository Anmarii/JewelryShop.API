namespace JewelryShop.API.Entities;

public enum ReturnShipmentStatus
{
    AwaitingLabel = 0,
    LabelGenerated = 1,
    InTransit = 2,
    Delivered = 3,
    Lost = 4
}
