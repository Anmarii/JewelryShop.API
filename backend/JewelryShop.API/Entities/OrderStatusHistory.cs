using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class OrderStatusHistory : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    [MaxLength(64)]
    public string Field { get; set; } = null!;

    [MaxLength(64)]
    public string? OldValue { get; set; }

    [MaxLength(64)]
    public string NewValue { get; set; } = null!;

    [MaxLength(512)]
    public string? Comment { get; set; }

    [MaxLength(128)]
    public string? ChangedBy { get; set; }
}