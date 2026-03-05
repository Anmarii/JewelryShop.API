using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Auth;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly JwtIssuer _jwt;
    private readonly IConfiguration _config;

    public AuthController(AppDbContext db, JwtIssuer jwt, IConfiguration config)
    {
        _db = db;
        _jwt = jwt;
        _config = config;
    }

    private string CookieName => _config["Auth:CookieName"] ?? "auth_token";

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();

        var exists = await _db.Users.AnyAsync(u => u.Email == email);
        if (exists) return Conflict(new { message = "Email already exists." });

        var (hash, salt) = PasswordHasher.HashPassword(req.Password);

        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            Email = email,
            DisplayName = req.DisplayName.Trim(),
            PasswordHash = hash,
            PasswordSalt = salt,
            CreatedAt = DateTime.UtcNow
        };

        await using var tx = await _db.Database.BeginTransactionAsync();
        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        // ✅ KLUCZ: przypnij stare guest zamówienia po emailu
        await _db.Orders
            .Where(o => o.UserId == null && o.CustomerEmail == email)
            .ExecuteUpdateAsync(s => s.SetProperty(o => o.UserId, user.Id));

        await tx.CommitAsync();

        // auto-login po rejestracji
        var token = _jwt.CreateToken(user.Id, user.Email, role: "Customer");
        SetAuthCookie(token);

        return Ok(new { user.Id, user.Email, user.DisplayName });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null) return Unauthorized(new { message = "Invalid credentials." });

        if (!PasswordHasher.Verify(req.Password, user.PasswordHash, user.PasswordSalt))
            return Unauthorized(new { message = "Invalid credentials." });

        var token = _jwt.CreateToken(user.Id, user.Email, role: "Customer");
        SetAuthCookie(token);

        return Ok(new { user.Id, user.Email, user.DisplayName });
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete(CookieName, new CookieOptions
        {
            Path = "/",
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax
        });

        return NoContent();
    }

    private void SetAuthCookie(string token)
    {
        Response.Cookies.Append(CookieName, token, new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Expires = DateTimeOffset.UtcNow.AddDays(7),
            Path = "/"
        });
    }
}