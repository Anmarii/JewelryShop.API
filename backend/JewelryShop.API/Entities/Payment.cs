namespace JewelryShop.API.Entities;

public class Payment : BaseEntity
{
    public Guid OrderId { get; set; }

    public PaymentProvider Provider { get; set; }
    public PaymentMethod Method { get; set; } = PaymentMethod.Card; // albo Unknown jeśli dodasz

    public PaymentStatus Status { get; set; } = PaymentStatus.Created;

    public decimal Amount { get; set; }
    public string Currency { get; set; } = "EUR";

    // Stripe Checkout Session (cs_...)
    public string? ProviderSessionId { get; set; }

    // Stripe PaymentIntent (pi_...) – ustawisz w webhooku gdy dostaniesz
    public string? ProviderPaymentId { get; set; }

    // URL do przekierowania usera na stronę providera (session.Url)
    public string? RedirectUrl { get; set; }

    public DateTime? PaidAt { get; set; }
}