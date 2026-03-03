using System.ComponentModel.DataAnnotations;
using JewelryShop.API.Entities;

namespace JewelryShop.API.Application.DTOs.Payments;

public class StartPaymentRequest
{
    [Required]
    public Guid OrderId { get; set; }

    [Required]
    public PaymentProvider Provider { get; set; } = PaymentProvider.Stripe;
}
