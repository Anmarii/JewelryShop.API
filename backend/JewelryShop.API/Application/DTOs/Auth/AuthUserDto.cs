// backend/JewelryShop.API/Application/Services/Auth/AuthUserDto.cs
namespace JewelryShop.API.Application.DTOs.Auth;

public sealed class AuthUserDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string CustomerNumber { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string AccessToken { get; set; } = string.Empty;
}