using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class ReturnRequestEvent : BaseEntity
{
    public Guid ReturnRequestId { get; set; }
    public ReturnRequest ReturnRequest { get; set; } = null!;

    public ReturnEventType Type { get; set; }

    [MaxLength(256)]
    public string Message { get; set; } = null!;

    [MaxLength(64)]
    public string? Actor { get; set; }
}
