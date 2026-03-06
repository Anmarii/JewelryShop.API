using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Auth;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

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

        await _db.Orders
            .Where(o => o.UserId == null && o.CustomerEmail == email)
            .ExecuteUpdateAsync(s => s.SetProperty(o => o.UserId, user.Id));

        await tx.CommitAsync();

        const string role = AuthRoles.Customer;
        var token = _jwt.CreateToken(user.Id, user.Email, role);
        SetAuthCookie(token);

        return Ok(new { user.Id, user.Email, user.DisplayName, role });
    }

    [HttpPost("register-from-order")]
    public async Task<IActionResult> RegisterFromOrder([FromBody] RegisterFromOrderRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email)) return BadRequest(new { message = "Email is required." });
        if (string.IsNullOrWhiteSpace(req.Password)) return BadRequest(new { message = "Password is required." });
        if (req.OrderId == Guid.Empty) return BadRequest(new { message = "OrderId is required." });
        if (string.IsNullOrWhiteSpace(req.Token)) return BadRequest(new { message = "Token is required." });

        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == req.OrderId);
        if (order is null) return NotFound(new { message = "Order not found." });

        if (!string.Equals(order.CustomerEmail, email, StringComparison.OrdinalIgnoreCase))
            return Forbid();

        if (DateTime.UtcNow > order.PublicTokenExpiresAt)
            return BadRequest(new { message = "Order claim token expired." });

        if (!CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(order.PublicToken),
                Encoding.UTF8.GetBytes(req.Token.Trim())))
        {
            return Forbid();
        }

        var displayName = req.DisplayName?.Trim();

        await using var tx = await _db.Database.BeginTransactionAsync();

        var existingUser = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
        AppUser user;

        var (hash, salt) = PasswordHasher.HashPassword(req.Password);

        if (existingUser is null)
        {
            user = new AppUser
            {
                Id = Guid.NewGuid(),
                Email = email,
                DisplayName = string.IsNullOrWhiteSpace(displayName) ? email : displayName,
                PasswordHash = hash,
                PasswordSalt = salt,
                CreatedAt = DateTime.UtcNow
            };
            _db.Users.Add(user);
            await _db.SaveChangesAsync();
        }
        else
        {
            user = existingUser;
            user.PasswordHash = hash;
            user.PasswordSalt = salt;
            user.UpdatedAt = DateTime.UtcNow;

            if (!string.IsNullOrWhiteSpace(displayName))
            {
                user.DisplayName = displayName;
            }

            await _db.SaveChangesAsync();
        }

        if (order.UserId == null)
        {
            order.UserId = user.Id;
            order.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }

        await tx.CommitAsync();

        const string role = AuthRoles.Customer;
        var jwt = _jwt.CreateToken(user.Id, user.Email, role);
        SetAuthCookie(jwt);

        return Ok(new { user.Id, user.Email, user.DisplayName, role });
    }

    [HttpPost("claim")]
    public Task<IActionResult> Claim([FromBody] RegisterFromOrderRequest req) => RegisterFromOrder(req);

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null) return Unauthorized(new { message = "Invalid credentials." });

        if (!PasswordHasher.Verify(req.Password, user.PasswordHash, user.PasswordSalt))
            return Unauthorized(new { message = "Invalid credentials." });

        var role = IsAdminEmail(user.Email) ? AuthRoles.Admin : AuthRoles.Customer;
        var token = _jwt.CreateToken(user.Id, user.Email, role);

        SetAuthCookie(token);

        return Ok(new
        {
            accessToken = token,
            user.Id,
            user.Email,
            user.DisplayName,
            role
        });
    }

    //[HttpPost("login")]
    //public async Task<IActionResult> Login([FromBody] LoginRequest req)
    //{
    //    var email = req.Email.Trim().ToLowerInvariant();

    //    var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
    //    if (user is null) return Unauthorized(new { message = "Invalid credentials." });

    //    if (!PasswordHasher.Verify(req.Password, user.PasswordHash, user.PasswordSalt))
    //        return Unauthorized(new { message = "Invalid credentials." });

    //    var role = IsAdminEmail(user.Email) ? AuthRoles.Admin : AuthRoles.Customer;
    //    var token = _jwt.CreateToken(user.Id, user.Email, role);
    //    SetAuthCookie(token);

    //    return Ok(new { user.Id, user.Email, user.DisplayName, role });
    //}

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        // Czyści cookie host-only (najczęstszy przypadek)
        ExpireAuthCookie(path: "/", secure: false, domain: null);
        ExpireAuthCookie(path: "/", secure: true, domain: null);

        // Na wypadek historycznego ustawienia cookie z Domain
        var configuredDomain = _config["Auth:CookieDomain"]?.Trim();
        if (!string.IsNullOrWhiteSpace(configuredDomain))
        {
            ExpireAuthCookie(path: "/", secure: false, domain: configuredDomain);
            ExpireAuthCookie(path: "/", secure: true, domain: configuredDomain);
        }

        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user is null) return Unauthorized();

        var role = User.FindFirst(ClaimTypes.Role)?.Value ?? AuthRoles.Customer;

        return Ok(new
        {
            id = user.Id,
            email = user.Email,
            displayName = user.DisplayName,
            role
        });
    }

    private void ExpireAuthCookie(string path, bool secure, string? domain)
    {
        Response.Cookies.Append(CookieName, string.Empty, new CookieOptions
        {
            HttpOnly = true,
            Secure = secure,
            SameSite = SameSiteMode.Lax,
            Expires = DateTimeOffset.UnixEpoch,
            MaxAge = TimeSpan.Zero,
            Path = path,
            Domain = domain
        });
    }

    private bool IsAdminEmail(string email)
    {
        var configuredEmails = _config.GetSection("Auth:AdminEmails").Get<string[]>() ?? Array.Empty<string>();
        return configuredEmails.Any(x => string.Equals(x?.Trim(), email, StringComparison.OrdinalIgnoreCase));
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