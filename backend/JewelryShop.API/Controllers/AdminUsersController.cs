using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Auth;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/admin/users")]
[Authorize(Roles = AuthRoles.Admin)]
public class AdminUsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminUsersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateAdminUserRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email)) return BadRequest(new { message = "Email is required." });
        if (string.IsNullOrWhiteSpace(request.Password)) return BadRequest(new { message = "Password is required." });
        if (string.IsNullOrWhiteSpace(request.DisplayName)) return BadRequest(new { message = "DisplayName is required." });

        if (!string.Equals(request.Role, AuthRoles.Admin, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Admin endpoint can only create Admin users." });
        }

        var exists = await _db.Users.AnyAsync(u => u.Email == email);
        if (exists) return Conflict(new { message = "Email already exists." });

        var (hash, salt) = PasswordHasher.HashPassword(request.Password);

        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            Email = email,
            DisplayName = request.DisplayName.Trim(),
            PasswordHash = hash,
            PasswordSalt = salt,
            CreatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.Email,
            user.DisplayName,
            role = AuthRoles.Admin
        });
    }
}
