// backend/JewelryShop.API/Application/Services/Customers/CustomerNumberService.cs
using JewelryShop.API.Data;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace JewelryShop.API.Application.Services.Customers;

public sealed class CustomerNumberService : ICustomerNumberService
{
    private readonly AppDbContext _db;

    public CustomerNumberService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<string> GenerateAsync(CancellationToken ct = default)
    {
        while (true)
        {
            var candidate = $"C-{RandomNumberGenerator.GetInt32(10000000, 99999999)}";
            var exists = await _db.Users.AsNoTracking()
                .AnyAsync(u => u.CustomerNumber == candidate, ct);

            if (!exists)
                return candidate;
        }
    }
}