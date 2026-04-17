using System.Security.Cryptography;
using System.Text;
using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Auth;
using JewelryShop.API.Application.Services.Customers;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using JewelryShop.API.Utils;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Application.Services.Auth;

public sealed class AccountAuthService : IAccountAuthService
{
    private readonly AppDbContext _db;
    private readonly JwtIssuer _jwt;
    private readonly ICustomerNumberService _customerNumberService;

    public AccountAuthService(
        AppDbContext db,
        JwtIssuer jwt,
        ICustomerNumberService customerNumberService)
    {
        _db = db;
        _jwt = jwt;
        _customerNumberService = customerNumberService;
    }

    public async Task<AccountAuthResult> RegisterAsync(RegisterRequest req, CancellationToken ct = default)
    {
        var email = req.Email.Trim().ToLowerInvariant();

        var exists = await _db.Users.AnyAsync(u => u.Email == email, ct);
        if (exists)
            throw new InvalidOperationException("Email already exists.");

        var (hash, salt) = PasswordHasher.HashPassword(req.Password);

        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            Email = email,
            DisplayName = req.DisplayName.Trim(),
            PasswordHash = hash,
            PasswordSalt = salt,
            CustomerNumber = await _customerNumberService.GenerateAsync(ct),
            Role = AuthRoles.Customer,
            CreatedAt = DateTime.UtcNow
        };

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        var unclaimedOrders = await _db.Orders
            .Where(o => o.UserId == null && o.CustomerEmail == email)
            .ToListAsync(ct);

        if (unclaimedOrders.Count > 0)
        {
            var now = DateTime.UtcNow;
            foreach (var order in unclaimedOrders)
            {
                order.UserId = user.Id;
                order.UpdatedAt = now;
            }

            if (!HasDefaultAddress(user))
            {
                var sourceOrder = unclaimedOrders
                    .OrderByDescending(o => o.CreatedAt)
                    .FirstOrDefault(o => HasAddressData(o.ShippingAddress))
                    ?? unclaimedOrders
                        .OrderByDescending(o => o.CreatedAt)
                        .FirstOrDefault(o => HasAddressData(o.BillingAddress));

                if (sourceOrder is not null)
                {
                    ApplyDefaultAddressFromOrder(user, sourceOrder.ShippingAddress, sourceOrder.BillingAddress);
                }
            }
            await _db.SaveChangesAsync(ct);
        }

        await tx.CommitAsync(ct);

        var role = NormalizeRole(user.Role);
        var token = _jwt.CreateToken(user.Id, user.Email, role);

        return new AccountAuthResult
        {
            Id = user.Id,
            Email = user.Email,
            DisplayName = user.DisplayName,
            CustomerNumber = user.CustomerNumber,
            Role = role,
            AccessToken = token
        };
    }

    public async Task<AccountAuthResult> RegisterFromOrderAsync(RegisterFromOrderRequest req, CancellationToken ct = default)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email))
            throw new ArgumentException("Email is required.");
        if (string.IsNullOrWhiteSpace(req.Password))
            throw new ArgumentException("Password is required.");
        if (req.OrderId == Guid.Empty)
            throw new ArgumentException("OrderId is required.");
        if (string.IsNullOrWhiteSpace(req.Token))
            throw new ArgumentException("Token is required.");

        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == req.OrderId, ct);
        if (order is null)
            throw new KeyNotFoundException("Order not found.");

        if (!string.Equals(order.CustomerEmail, email, StringComparison.OrdinalIgnoreCase))
            throw new UnauthorizedAccessException("Email does not match order customer.");

        if (DateTime.UtcNow > order.PublicTokenExpiresAt)
            throw new InvalidOperationException("Order claim token expired.");

        if (!CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(order.PublicToken),
                Encoding.UTF8.GetBytes(req.Token.Trim())))
        {
            throw new UnauthorizedAccessException("Invalid claim token.");
        }

        var displayName = req.DisplayName?.Trim();
        var (hash, salt) = PasswordHasher.HashPassword(req.Password);

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var existingUser = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        AppUser user;

        if (existingUser is null)
        {
            user = new AppUser
            {
                Id = Guid.NewGuid(),
                Email = email,
                DisplayName = string.IsNullOrWhiteSpace(displayName) ? email : displayName,
                PasswordHash = hash,
                PasswordSalt = salt,
                CustomerNumber = await _customerNumberService.GenerateAsync(ct),
                Role = AuthRoles.Customer,
                CreatedAt = DateTime.UtcNow
            };

            _db.Users.Add(user);
            await _db.SaveChangesAsync(ct);
        }
        else
        {
            user = existingUser;
            user.PasswordHash = hash;
            user.PasswordSalt = salt;
            user.UpdatedAt = DateTime.UtcNow;

            if (!string.IsNullOrWhiteSpace(displayName))
                user.DisplayName = displayName;

            if (string.IsNullOrWhiteSpace(user.Role))
                user.Role = AuthRoles.Customer;

            if (string.IsNullOrWhiteSpace(user.CustomerNumber))
                user.CustomerNumber = await _customerNumberService.GenerateAsync(ct);

            await _db.SaveChangesAsync(ct);
        }

        if (order.UserId is null)
        {
            order.UserId = user.Id;
            order.UpdatedAt = DateTime.UtcNow;
        }
        if (!HasDefaultAddress(user))
        {
            ApplyDefaultAddressFromOrder(user, order.ShippingAddress, order.BillingAddress);
            user.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);

        await tx.CommitAsync(ct);

        var role = NormalizeRole(user.Role);
        var token = _jwt.CreateToken(user.Id, user.Email, role);

        return new AccountAuthResult
        {
            Id = user.Id,
            Email = user.Email,
            DisplayName = user.DisplayName,
            CustomerNumber = user.CustomerNumber,
            Role = role,
            AccessToken = token
        };
    }

    public async Task<AccountAuthResult> LoginAsync(LoginRequest req, CancellationToken ct = default)
    {
        var email = req.Email.Trim().ToLowerInvariant();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user is null || !PasswordHasher.Verify(req.Password, user.PasswordHash, user.PasswordSalt))
            throw new UnauthorizedAccessException("Invalid credentials.");

        var role = NormalizeRole(user.Role);
        var needsUserUpdate = false;

        if (string.IsNullOrWhiteSpace(user.Role) || !string.Equals(user.Role, role, StringComparison.Ordinal))
        {
            user.Role = role;
            needsUserUpdate = true;
        }

        if (string.IsNullOrWhiteSpace(user.CustomerNumber))
        {
            user.CustomerNumber = await _customerNumberService.GenerateAsync(ct);
            needsUserUpdate = true;
        }

        if (needsUserUpdate)
        {
            user.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }

        var token = _jwt.CreateToken(user.Id, user.Email, role);

        return new AccountAuthResult
        {
            Id = user.Id,
            Email = user.Email,
            DisplayName = user.DisplayName,
            CustomerNumber = user.CustomerNumber,
            Role = role,
            AccessToken = token
        };
    }

    public async Task<AccountMeResult?> GetMeAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null)
            return null;

        var role = NormalizeRole(user.Role);

        return new AccountMeResult
        {
            Id = user.Id,
            Email = user.Email,
            DisplayName = user.DisplayName,
            CustomerNumber = user.CustomerNumber,
            Role = role
        };
    }

    private static string NormalizeRole(string? role)
    {
        if (string.Equals(role, AuthRoles.Admin, StringComparison.OrdinalIgnoreCase))
            return AuthRoles.Admin;

        return AuthRoles.Customer;
    }
    private static bool HasDefaultAddress(AppUser user)
    {
        return !string.IsNullOrWhiteSpace(user.DefaultAddressFullName)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressLine1)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressPostalCode)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressCity)
            && !string.IsNullOrWhiteSpace(user.DefaultAddressCountry);
    }

    private static bool HasAddressData(OrderAddress? address)
    {
        if (address is null) return false;

        return !string.IsNullOrWhiteSpace(address.FullName)
            && !string.IsNullOrWhiteSpace(address.Line1)
            && !string.IsNullOrWhiteSpace(address.PostalCode)
            && !string.IsNullOrWhiteSpace(address.City)
            && !string.IsNullOrWhiteSpace(address.Country);
    }

    private static void ApplyDefaultAddressFromOrder(AppUser user, OrderAddress? shippingAddress, OrderAddress? billingAddress)
    {
        var source = HasAddressData(shippingAddress)
            ? shippingAddress
            : HasAddressData(billingAddress)
                ? billingAddress
                : null;

        if (source is null) return;

        user.DefaultAddressFullName = source.FullName?.Trim();
        user.DefaultAddressCompany = source.Company?.Trim();
        user.DefaultAddressLine1 = source.Line1?.Trim();
        user.DefaultAddressLine2 = source.Line2?.Trim();
        user.DefaultAddressPostalCode = source.PostalCode?.Trim();
        user.DefaultAddressCity = source.City?.Trim();
        user.DefaultAddressCountry = source.Country?.Trim();
        user.DefaultAddressRegion = source.Region?.Trim();
        user.DefaultAddressPhone = source.Phone?.Trim();
    }
}
