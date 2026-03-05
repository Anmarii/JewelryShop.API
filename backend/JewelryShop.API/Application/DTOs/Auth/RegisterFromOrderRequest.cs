namespace JewelryShop.API.Application.DTOs.Auth;

public class RegisterFromOrderRequest
{
    public Guid OrderId { get; set; }
    public string Token { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string? DisplayName { get; set; }
}
