using JewelryShop.API.Application.DTOs.Orders;

namespace JewelryShop.API.Application.DTOs.Me;

public class MeProfileResponse
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string CustomerNumber { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public OrderAddressDto? DefaultAddress { get; set; }
}