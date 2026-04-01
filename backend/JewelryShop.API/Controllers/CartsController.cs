using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/carts")]
public class CartsController : ControllerBase
{
    private readonly ICartService _cartService;

    public CartsController(ICartService cartService)
    {
        _cartService = cartService;
    }

    private const string CartCookieName = "cart_id";

    private void SetCartCookie(Guid cartId)
    {
        Response.Cookies.Append(
            CartCookieName,
            cartId.ToString(),
            new CookieOptions
            {
                HttpOnly = true,
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Expires = DateTimeOffset.UtcNow.AddDays(30),
                Path = "/"
            });
        DeleteLegacyScopedCartCookies();
    }

    private void DeleteCartCookie()
    {
        Response.Cookies.Delete(CartCookieName, new CookieOptions
        {
            Path = "/",
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax
        });
        DeleteLegacyScopedCartCookies();
    }

    private void DeleteLegacyScopedCartCookies()
    {
        foreach (var cookieName in Request.Cookies.Keys.Where(k =>
                     k.StartsWith($"{CartCookieName}_", StringComparison.OrdinalIgnoreCase)))
        {
            Response.Cookies.Delete(cookieName, new CookieOptions
            {
                Path = "/",
                HttpOnly = true,
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Lax
            });
        }
    }

    private Guid? GetCartIdFromCookieOrNull(Guid? userId)
    {
        if (userId.HasValue)
        {
            var userScopedCookieName = $"{CartCookieName}_{userId.Value:N}";
            if (Request.Cookies.TryGetValue(userScopedCookieName, out var scopedRaw) && Guid.TryParse(scopedRaw, out var scopedCartId))
                return scopedCartId;
        }

        if (Request.Cookies.TryGetValue(CartCookieName, out var raw) && Guid.TryParse(raw, out var directCartId))
            return directCartId;

        return null;
    }

    // GET /api/carts/current
    [HttpGet("current")]
    public async Task<ActionResult<CartResponse>> GetCurrentCart()
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId);

        try
        {
            var cart = await _cartService.GetCurrentCartAsync(userId, cartIdFromCookie);
            SetCartCookie(cart.Id);
            return Ok(cart);
        }
        catch (CartNotFoundException)
        {
            DeleteCartCookie();

            return Ok(new CartResponse
            {
                Id = Guid.Empty,
                Items = new(),
                Total = 0m,
                TotalQuantity = 0
            });
        }
    }

    // POST /api/carts/current/items
    [HttpPost("current/items")]
    public async Task<ActionResult<CartResponse>> AddItemToCurrent([FromBody] AddCartItemRequest request)
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId );  

        try
        {
            var cart = await _cartService.AddItemToCurrentCartAsync(userId, cartIdFromCookie, request);
            SetCartCookie(cart.Id);
            return Ok(cart);
        }
        catch (VariantNotFoundException)
        {
            return NotFound(new { message = "Variant not found." });
        }
        catch (InvalidQuantityException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InactiveProductException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new
            {
                message = ex.Message,
                available = ex.Available,
                currentInCart = ex.CurrentInCart,
                maxAdditional = ex.MaxAdditional
            });
        }
        catch (CartConcurrencyException ex)
        {
            return Conflict(new { message = ex.Message, cartId = ex.CartId });
        }
    }

    // PUT /api/carts/current/items/{productVariantId}
    [HttpPut("current/items/{productVariantId:guid}")]
    public async Task<ActionResult<CartResponse>> UpdateCurrentItemQuantity(
        Guid productVariantId,
        [FromBody] UpdateCartItemQuantityRequest request)
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId);

        try
        {
            var cart = await _cartService.UpdateCurrentItemQuantityAsync(
                userId,
                cartIdFromCookie,
                productVariantId,
                request);

            SetCartCookie(cart.Id);
            return Ok(cart);
        }
        catch (CartNotFoundException)
        {
            DeleteCartCookie();
            return NotFound(new { message = "Cart not found." });
        }
        catch (CartItemNotFoundException)
        {
            return NotFound(new { message = "Cart item not found." });
        }
        catch (VariantNotFoundException)
        {
            return NotFound(new { message = "Variant not found." });
        }
        catch (InvalidQuantityException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InactiveProductException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new { message = ex.Message, available = ex.Available });
        }
        catch (CartConcurrencyException ex)
        {
            return Conflict(new { message = ex.Message, cartId = ex.CartId });
        }
    }

    // DELETE /api/carts/current/items/{productVariantId}
    [HttpDelete("current/items/{productVariantId:guid}")]
    public async Task<ActionResult<CartResponse>> RemoveCurrentItem(Guid productVariantId)
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId);

        try
        {
            var cart = await _cartService.RemoveCurrentItemAsync(userId, cartIdFromCookie, productVariantId);
            SetCartCookie(cart.Id);
            return Ok(cart);
        }
        catch (CartNotFoundException)
        {
            DeleteCartCookie();
            return NotFound(new { message = "Cart not found." });
        }
        catch (CartItemNotFoundException)
        {
            return NotFound(new { message = "Cart item not found." });
        }
        catch (CartConcurrencyException ex)
        {
            return Conflict(new { message = ex.Message, cartId = ex.CartId });
        }
    }

    // POST /api/carts/current/validate
    [HttpPost("current/validate")]
    public async Task<ActionResult<ValidateCartResponse>> ValidateCurrentCart()
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId);

        try
        {
            var result = await _cartService.ValidateCurrentCartAsync(userId, cartIdFromCookie);
            return Ok(result);
        }
        catch (CartNotFoundException)
        {
            DeleteCartCookie();
            return NotFound(new { message = "Cart not found." });
        }
    }

    // DELETE /api/carts/current
    [HttpDelete("current")]
    public async Task<IActionResult> DeleteCurrentCart()
    {
        var userId = User.GetUserId();
        var cartIdFromCookie = GetCartIdFromCookieOrNull(userId);

        try
        {
            await _cartService.DeleteCurrentCartAsync(userId, cartIdFromCookie);
        }
        catch (CartNotFoundException)
        {
            // traktujemy jak już usunięty
        }
        catch (CartConcurrencyException ex)
        {
            return Conflict(new { message = ex.Message, cartId = ex.CartId });
        }

        DeleteCartCookie();
        return NoContent();
    }

    // POST /api/carts/forget
    [HttpPost("forget")]
    public IActionResult ForgetCartCookie()
    {
        DeleteCartCookie();
        return NoContent();
    }
}