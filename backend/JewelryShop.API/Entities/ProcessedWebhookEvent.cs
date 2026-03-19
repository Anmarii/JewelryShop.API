using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class ProcessedWebhookEvent : BaseEntity
{
    [MaxLength(128)]
    public string StripeEventId { get; set; } = null!;

    [MaxLength(64)]
    public string EventType { get; set; }
        = null!;

}

