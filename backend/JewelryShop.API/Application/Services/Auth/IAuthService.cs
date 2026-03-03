using System.Security.Claims;
using JewelryShop.API.Application.DTOs.Auth;

namespace JewelryShop.API.Application.Services.Auth;

public interface IAuthService
{
    LoginResponse Authenticate(LoginRequest request);
    AuthUserResponse? GetCurrentUser(ClaimsPrincipal principal);
    string CookieName { get; }
    int AccessTokenMinutes { get; }
}

