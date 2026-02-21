namespace JewelryShop.API.Application.Services.Orders;

public class OrderNotFoundException(Guid orderId) : Exception($"Order {orderId} not found.");

public class CartEmptyException(Guid cartId) : Exception($"Cart {cartId} is empty.");

//public class NotEnoughStockException : Exception
//{
//    public Guid VariantId { get; }
//    public int Requested { get; }
//    public int Available { get; }

    //public NotEnoughStockException(Guid variantId, int requested, int available)
    //    : base($"Not enough stock for variant {variantId}. Requested: {requested}, available: {available}.")
    //{
    //    VariantId = variantId;
    //    Requested = requested;
    //    Available = available;
    //}

