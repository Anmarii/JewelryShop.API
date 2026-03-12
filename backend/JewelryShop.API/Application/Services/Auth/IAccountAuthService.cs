using JewelryShop.API.Application.DTOs.Auth;

namespace JewelryShop.API.Application.Services.Auth;

public interface IAccountAuthService
{
    Task<AccountAuthResult> RegisterAsync(RegisterRequest req, CancellationToken ct = default);
    Task<AccountAuthResult> RegisterFromOrderAsync(RegisterFromOrderRequest req, CancellationToken ct = default);
    Task<AccountAuthResult> LoginAsync(LoginRequest req, CancellationToken ct = default);
    Task<AccountMeResult?> GetMeAsync(Guid userId, CancellationToken ct = default);
}