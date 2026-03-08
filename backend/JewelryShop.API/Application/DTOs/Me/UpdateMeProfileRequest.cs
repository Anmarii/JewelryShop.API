using JewelryShop.API.Application.DTOs.Orders;

namespace JewelryShop.API.Application.DTOs.Me;

public class UpdateMeProfileRequest
{
    public string DisplayName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public OrderAddressDto? DefaultAddress { get; set; }
}