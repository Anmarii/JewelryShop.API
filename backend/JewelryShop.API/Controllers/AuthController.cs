using JewelryShop.API.Application.DTOs.Auth;
using JewelryShop.API.Application.Services.Auth;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAccountAuthService _authService;
    private readonly IConfiguration _config;

    public AuthController(IAccountAuthService authService, IConfiguration config)
    {
        _authService = authService;
        _config = config;
    }

    private string CookieName => _config["Auth:CookieName"] ?? "auth_token";

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req, CancellationToken ct)
    {
        try
        {
            var result = await _authService.RegisterAsync(req, ct);
            SetAuthCookie(result.AccessToken);

            return Ok(new
            {
                result.Id,
                result.Email,
                result.DisplayName,
                result.CustomerNumber,
                role = result.Role
            });
        }
        catch (InvalidOperationException ex) when (ex.Message == "Email already exists.")
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("register-from-order")]
    public async Task<IActionResult> RegisterFromOrder([FromBody] RegisterFromOrderRequest req, CancellationToken ct)
    {
        try
        {
            var result = await _authService.RegisterFromOrderAsync(req, ct);
            SetAuthCookie(result.AccessToken);

            return Ok(new
            {
                result.Id,
                result.Email,
                result.DisplayName,
                result.CustomerNumber,
                role = result.Role
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("claim")]
    public Task<IActionResult> Claim([FromBody] RegisterFromOrderRequest req, CancellationToken ct)
        => RegisterFromOrder(req, ct);

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req, CancellationToken ct)
    {
        try
        {
            var result = await _authService.LoginAsync(req, ct);
            SetAuthCookie(result.AccessToken);

            return Ok(new
            {
                accessToken = result.AccessToken,
                result.Id,
                result.Email,
                result.DisplayName,
                result.CustomerNumber,
                role = result.Role
            });
        }
        catch (UnauthorizedAccessException)
        {
            return Unauthorized(new { message = "Invalid credentials." });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        ExpireAuthCookie(path: "/", secure: false, domain: null);
        ExpireAuthCookie(path: "/", secure: true, domain: null);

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
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var me = await _authService.GetMeAsync(userId.Value, ct);
        if (me is null) return Unauthorized();

        return Ok(new
        {
            id = me.Id,
            email = me.Email,
            displayName = me.DisplayName,
            customerNumber = me.CustomerNumber,
            role = me.Role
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