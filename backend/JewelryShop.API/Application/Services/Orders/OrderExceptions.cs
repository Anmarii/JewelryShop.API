namespace JewelryShop.API.Application.Services.Orders;

public class OrderNotFoundException(Guid orderId) : Exception($"Order {orderId} not found.");

public class CartEmptyException(Guid cartId) : Exception($"Cart {cartId} is empty.");

public class OrderStatusChangeNotAllowedException(Guid orderId, string currentStatus, string requestedStatus)
    :Exception($"Order{orderId} cannot change status from {currentStatus} to {requestedStatus}");
