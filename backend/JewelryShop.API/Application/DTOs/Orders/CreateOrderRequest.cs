using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Orders;

public class CreateOrderRequest
{
    [Required]
    public Guid CartId { get; set; }

    [Required]
    [MaxLength(200)]
    public string CustomerName { get; set; } = null!;

    [MaxLength(200)]
    [EmailAddress]
    public string? CustomerEmail { get; set; }

    [MaxLength(30)]
    public string? CustomerPhone { get; set; }

    [MaxLength(500)]
    public string? ShippingAddress { get; set; }

    [MaxLength(1000)]
    public string? Notes { get; set; }
}
