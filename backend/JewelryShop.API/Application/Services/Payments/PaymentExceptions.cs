namespace JewelryShop.API.Application.Services.Payments;

public class InvalidOrderStatusForPaymentException(Guid orderId, string status)
    : Exception($"Order {orderId} is not eligible for payment. Current status: {status}.");

public class StripeWebhookPayloadException(string message) : Exception(message);
