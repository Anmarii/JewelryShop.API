using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Orders;

public class CheckoutOrderRequest
{
    [Required]
    public Guid CartId { get; set; }
}
