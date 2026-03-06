namespace JewelryShop.API.Application.DTOs.Orders;

public class OrderAddressDto
{
    public string FullName { get; set; } = null!;
    public string? Company { get; set; }
    public string Line1 { get; set; } = null!;
    public string? Line2 { get; set; }
    public string PostalCode { get; set; } = null!;
    public string City { get; set; } = null!;
    public string Country { get; set; } = "PL";
    public string? Region { get; set; }
    public string? Phone { get; set; }
}