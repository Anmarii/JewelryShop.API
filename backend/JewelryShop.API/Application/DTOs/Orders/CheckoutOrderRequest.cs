namespace JewelryShop.API.Application.DTOs.Orders;

public class CheckoutOrderRequest
{
    public Guid? CartId { get; set; }
    public string CustomerEmail { get; set; } = null!;
    public string? CustomerName { get; set; }
    public string ShippingMethodCode { get; set; } = null!;
    public bool UseDefaultAddress { get; set; }
    public bool SaveAsDefaultAddress { get; set; }
    public OrderAddressDto? BillingAddress { get; set; }
    public OrderAddressDto? ShippingAddress { get; set; }
}