using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Auth;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace JewelryShop.API.Application.Services.Auth;

public class AuthService : IAuthService
{
    private readonly AuthOptions _options;

    public AuthService(IOptions<AuthOptions> options)
    {
        _options = options.Value;
    }

    public string CookieName => _options.CookieName;
    public int AccessTokenMinutes => _options.AccessTokenMinutes;

    public LoginResponse Authenticate(LoginRequest request)
    {
        var email = request.Email.Trim();
        var user = _options.Users.FirstOrDefault(x =>
            string.Equals(x.Email, email, StringComparison.OrdinalIgnoreCase));

        if (user is null || user.Password != request.Password)
            throw new InvalidOperationException("Invalid email or password.");

        var now = DateTime.UtcNow;
        var expiresAt = now.AddMinutes(_options.AccessTokenMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Email),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Role, user.Role),
            new(ClaimTypes.Name, string.IsNullOrWhiteSpace(user.DisplayName) ? user.Email : user.DisplayName),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.JwtKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            notBefore: now,
            expires: expiresAt,
            signingCredentials: creds);

        var accessToken = new JwtSecurityTokenHandler().WriteToken(token);

        return new LoginResponse
        {
            AccessToken = accessToken,
            ExpiresAtUtc = expiresAt,
            User = new AuthUserResponse
            {
                Email = user.Email,
                Role = user.Role,
                DisplayName = string.IsNullOrWhiteSpace(user.DisplayName) ? user.Email : user.DisplayName
            }
        };
    }

    public AuthUserResponse? GetCurrentUser(ClaimsPrincipal principal)
    {
        if (principal?.Identity?.IsAuthenticated != true)
            return null;

        var email = GetClaimValue(principal, ClaimTypes.Email)
            ?? GetClaimValue(principal, JwtRegisteredClaimNames.Email)
            ?? GetClaimValue(principal, JwtRegisteredClaimNames.Sub);

        if (string.IsNullOrWhiteSpace(email))
            return null;

        return new AuthUserResponse
        {
            Email = email,
            Role = GetClaimValue(principal, ClaimTypes.Role) ?? string.Empty,
            DisplayName = GetClaimValue(principal, ClaimTypes.Name) ?? email
        };
    }

    private static string? GetClaimValue(ClaimsPrincipal principal, string claimType)
    {
        return principal.Claims.FirstOrDefault(c => c.Type == claimType)?.Value;
    }
}

