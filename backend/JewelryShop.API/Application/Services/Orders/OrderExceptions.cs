namespace JewelryShop.API.Application.Services.Orders;

public class OrderNotFoundException(Guid orderId) : Exception($"Order {orderId} not found.");

public class CartEmptyException(Guid cartId) : Exception($"Cart {cartId} is empty.");
