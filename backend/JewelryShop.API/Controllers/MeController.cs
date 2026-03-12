using JewelryShop.API.Application.DTOs.Me;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/me")]
public class MeController : ControllerBase
{
    private readonly AppDbContext _db;

    public MeController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    [Authorize]
    public async Task<ActionResult<MeProfileResponse>> Get()
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user is null) return Unauthorized();

        return Ok(MapProfile(user));
    }

    [HttpPut("profile")]
    [Authorize]
    public async Task<ActionResult<MeProfileResponse>> UpsertProfile([FromBody] UpdateMeProfileRequest request)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user is null) return Unauthorized();

        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var displayName = (request.DisplayName ?? string.Empty).Trim();

        if (string.IsNullOrWhiteSpace(email))
            return BadRequest(new { message = "Email is required." });

        if (string.IsNullOrWhiteSpace(displayName))
            return BadRequest(new { message = "DisplayName is required." });

        var emailTaken = await _db.Users.AnyAsync(u => u.Id != user.Id && u.Email == email);
        if (emailTaken)
            return Conflict(new { message = "Email already exists." });

        user.Email = email;
        user.DisplayName = displayName;
        user.DefaultAddressPhone = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim();

        if (request.DefaultAddress is not null)
        {
            ApplyDefaultAddress(user, request.DefaultAddress);
        }
        else
        {
            ClearDefaultAddress(user);
        }

        user.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(MapProfile(user));
    }


    [HttpDelete]
    [Authorize]
    public async Task<IActionResult> DeleteAccount()
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user is null) return Unauthorized();

        var orders = await _db.Orders.Where(o => o.UserId == userId.Value).ToListAsync();
        foreach (var order in orders)
        {
            order.UserId = null;
            order.UpdatedAt = DateTime.UtcNow;
        }

        var returns = await _db.ReturnRequests.Where(r => r.UserId == userId.Value).ToListAsync();
        foreach (var item in returns)
        {
            item.UserId = null;
            item.UpdatedAt = DateTime.UtcNow;
        }

        var carts = await _db.Carts.Where(c => c.UserId == userId.Value).ToListAsync();
        foreach (var cart in carts)
        {
            cart.UserId = null;
            cart.UpdatedAt = DateTime.UtcNow;
        }

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    [HttpPut("default-address")]
    [Authorize]
    public async Task<IActionResult> UpsertDefaultAddress([FromBody] OrderAddressDto request)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user is null) return Unauthorized();

        ApplyDefaultAddress(user, request);
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(new { defaultAddress = MapDefaultAddress(user) });
    }

    private static MeProfileResponse MapProfile(AppUser user)
    {
        return new MeProfileResponse
        {
            Id = user.Id,
            Email = user.Email,
            DisplayName = user.DisplayName,
            CustomerNumber = user.CustomerNumber,
            Role = user.Role,
            PhoneNumber = user.DefaultAddressPhone,
            DefaultAddress = MapDefaultAddress(user)
        };
    }

    private static OrderAddressDto? MapDefaultAddress(AppUser user)
    {
        if (string.IsNullOrWhiteSpace(user.DefaultAddressLine1)
            || string.IsNullOrWhiteSpace(user.DefaultAddressPostalCode)
            || string.IsNullOrWhiteSpace(user.DefaultAddressCity)
            || string.IsNullOrWhiteSpace(user.DefaultAddressCountry)
            || string.IsNullOrWhiteSpace(user.DefaultAddressFullName))
        {
            return null;
        }

        return new OrderAddressDto
        {
            FullName = user.DefaultAddressFullName,
            Company = user.DefaultAddressCompany,
            Line1 = user.DefaultAddressLine1,
            Line2 = user.DefaultAddressLine2,
            PostalCode = user.DefaultAddressPostalCode,
            City = user.DefaultAddressCity,
            Country = user.DefaultAddressCountry,
            Region = user.DefaultAddressRegion,
            Phone = user.DefaultAddressPhone
        };
    }

    private static void ApplyDefaultAddress(AppUser user, OrderAddressDto address)
    {
        user.DefaultAddressFullName = address.FullName?.Trim();
        user.DefaultAddressCompany = address.Company?.Trim();
        user.DefaultAddressLine1 = address.Line1?.Trim();
        user.DefaultAddressLine2 = address.Line2?.Trim();
        user.DefaultAddressPostalCode = address.PostalCode?.Trim();
        user.DefaultAddressCity = address.City?.Trim();
        user.DefaultAddressCountry = address.Country?.Trim();
        user.DefaultAddressRegion = address.Region?.Trim();
        user.DefaultAddressPhone = address.Phone?.Trim();
    }

    private static void ClearDefaultAddress(AppUser user)
    {
        user.DefaultAddressFullName = null;
        user.DefaultAddressCompany = null;
        user.DefaultAddressLine1 = null;
        user.DefaultAddressLine2 = null;
        user.DefaultAddressPostalCode = null;
        user.DefaultAddressCity = null;
        user.DefaultAddressCountry = null;
        user.DefaultAddressRegion = null;
        user.DefaultAddressPhone = null;
    }
}