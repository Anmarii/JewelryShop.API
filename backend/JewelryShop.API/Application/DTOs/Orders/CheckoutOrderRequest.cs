using System.ComponentModel.DataAnnotations;

    namespace JewelryShop.API.Application.DTOs.Orders;

public class CheckoutOrderRequest
{
    public string CustomerEmail { get; set; } = null!;
    public string? CustomerName { get; set; }
}

