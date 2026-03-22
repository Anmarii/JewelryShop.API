namespace JewelryShop.API.Application.DTOs.Orders;

public sealed class CheckoutPrefillResponse
{
    public Guid? PendingOrderId { get; set; }
    public string CustomerEmail { get; set; } = string.Empty;
    public string? CustomerName { get; set; }
    public string ShippingMethodCode { get; set; } = string.Empty;
    public OrderAddressDto ShippingAddress { get; set; } = new();
    public OrderAddressDto BillingAddress { get; set; } = new();
}