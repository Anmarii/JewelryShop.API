using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Orders;

public class CreateStripeCheckoutSessionRequest
{
    [Required]
    public Guid OrderId { get; set; }
}

