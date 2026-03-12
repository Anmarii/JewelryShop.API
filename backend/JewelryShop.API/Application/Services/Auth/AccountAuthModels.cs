namespace JewelryShop.API.Application.Services.Auth;

public sealed class AccountAuthResult
{
    public Guid Id { get; init; }
    public string Email { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string CustomerNumber { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
    public string AccessToken { get; init; } = string.Empty;
}

public sealed class AccountMeResult
{
    public Guid Id { get; init; }
    public string Email { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string CustomerNumber { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
}