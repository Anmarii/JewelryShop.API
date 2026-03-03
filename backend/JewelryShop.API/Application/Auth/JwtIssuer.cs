using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace JewelryShop.API.Application.Auth;

public sealed class JwtIssuer
{
    private readonly IConfiguration _config;

    public JwtIssuer(IConfiguration config)
    {
        _config = config;
    }

    public string CreateToken(Guid userId, string email, string role = "Customer")
    {
        var key = _config["Auth:JwtKey"]!;
        var issuer = _config["Auth:Issuer"]!;
        var audience = _config["Auth:Audience"]!;
        var minutes = int.Parse(_config["Auth:AccessTokenMinutes"] ?? "240");

        var claims = new List<Claim>
        {
            new("sub", userId.ToString()),
            new(ClaimTypes.Email, email),
            new(ClaimTypes.Role, role)
        };

        var creds = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(minutes),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
