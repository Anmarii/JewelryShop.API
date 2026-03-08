using JewelryShop.API.Entities;

namespace JewelryShop.API.Application.DTOs.Payments;

public class RetryOrderPaymentRequest
{
    public PaymentProvider Provider { get; set; } = PaymentProvider.Stripe;
}