namespace JewelryShop.API.Application.Auth;

public class AuthOptions
{
    public const string SectionName = "Auth";

    public string JwtKey { get; set; } = string.Empty;
    public string Issuer { get; set; } = "JewelryShop.API";
    public string Audience { get; set; } = "JewelryShop.Web";
    public int AccessTokenMinutes { get; set; } = 120;
    public string CookieName { get; set; } = "auth_token";

    public List<AuthUserOption> Users { get; set; } = new();
}

public class AuthUserOption
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Role { get; set; } = AuthRoles.Customer;
    public string DisplayName { get; set; } = string.Empty;
}

public static class AuthRoles
{
    public const string Admin = "Admin";
    public const string Customer = "Customer";
}

