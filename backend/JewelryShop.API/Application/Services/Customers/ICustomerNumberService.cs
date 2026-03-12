// backend/JewelryShop.API/Application/Services/Customers/ICustomerNumberService.cs
namespace JewelryShop.API.Application.Services.Customers;

public interface ICustomerNumberService
{
    Task<string> GenerateAsync(CancellationToken ct = default);
}