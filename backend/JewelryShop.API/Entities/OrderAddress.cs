using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class OrderAddress
{
    [MaxLength(128)]
    public string FullName { get; set; } = null!;

    [MaxLength(128)]
    public string? Company { get; set; }

    [MaxLength(128)]
    public string Line1 { get; set; } = null!;

    [MaxLength(128)]
    public string? Line2 { get; set; }

    [MaxLength(64)]
    public string PostalCode { get; set; } = null!;

    [MaxLength(128)]
    public string City { get; set; } = null!;

    [MaxLength(128)]
    public string Country { get; set; } = "PL";

    [MaxLength(128)]
    public string? Region { get; set; }

    [MaxLength(32)]
    public string? Phone { get; set; }
}