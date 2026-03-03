using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Application.Services.Carts;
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
                Secure = Request.IsHttps,   // w DEV: jeśli API nie jest po HTTPS, cookie może nie działać przy cross-site
                SameSite = SameSiteMode.Lax,
                Expires = DateTimeOffset.UtcNow.AddDays(30),
                Path = "/"
            });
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
    }

    private bool TryGetCartIdFromCookie(out Guid cartId)
    {
        cartId = default;

        if (!Request.Cookies.TryGetValue(CartCookieName, out var raw))
            return false;

        return Guid.TryParse(raw, out cartId);
    }

    /// <summary>
    /// Zwraca cartId z cookie. Jeśli brak cookie, tworzy koszyk i ustawia cookie.
    /// Używamy tego w endpointach, które muszą mieć koszyk (np. add item).
    /// </summary>
    private async Task<Guid> GetOrCreateCartIdAsync()
    {
        if (TryGetCartIdFromCookie(out var cartId))
            return cartId;

        var cart = await _cartService.CreateCartAsync();
        SetCartCookie(cart.Id);
        return cart.Id;
    }

    // GET /api/carts/current
    [HttpGet("current")]
    public async Task<ActionResult<CartResponse>> GetCurrentCart()
    {
        if (!TryGetCartIdFromCookie(out var cartId))
        {
            // nie tworzymy w DB
            return Ok(new CartResponse
            {
                Id = Guid.Empty,
                Items = new(),
                Total = 0m,
                TotalQuantity = 0
            });
        }

        try
        {
            return Ok(await _cartService.GetCartAsync(cartId));
        }
        catch (CartNotFoundException)
        {
            // cookie było, ale koszyk zniknął → usuń cookie i zwróć pusty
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
        var cartId = await GetOrCreateCartIdAsync();

        try
        {
            var cart = await _cartService.AddItemAsync(cartId, request);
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
        catch (CartNotFoundException)
        {
            // teoretycznie nie powinno się zdarzyć po GetOrCreateCartIdAsync, ale zostawiamy
            return NotFound(new { message = "Cart not found." });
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
        if (!TryGetCartIdFromCookie(out var cartId))
            return NotFound(new { message = "Cart cookie not found." });

        try
        {
            var cart = await _cartService.UpdateItemQuantityAsync(cartId, productVariantId, request);
            return Ok(cart);
        }
        catch (CartNotFoundException)
        {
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
        if (!TryGetCartIdFromCookie(out var cartId))
            return NotFound(new { message = "Cart cookie not found." });

        try
        {
            var cart = await _cartService.RemoveItemAsync(cartId, productVariantId);
            return Ok(cart);
        }
        catch (CartNotFoundException)
        {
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
        if (!TryGetCartIdFromCookie(out var cartId))
            return NotFound(new { message = "Cart cookie not found." });

        try
        {
            var result = await _cartService.ValidateCartAsync(cartId);
            return Ok(result);
        }
        catch (CartNotFoundException)
        {
            return NotFound(new { message = "Cart not found." });
        }
    }

    // DELETE /api/carts/current
    // czyści koszyk + usuwa cookie
    [HttpDelete("current")]
    public async Task<IActionResult> DeleteCurrentCart()
    {
        if (!TryGetCartIdFromCookie(out var cartId))
        {
            DeleteCartCookie();
            return NoContent();
        }

        try
        {
            await _cartService.DeleteCartAsync(cartId);
        }
        catch (CartNotFoundException)
        {
            // nic
        }
        catch (CartConcurrencyException ex)
        {
            return Conflict(new { message = ex.Message, cartId = ex.CartId });
        }

        DeleteCartCookie();
        return NoContent();
    }

    [HttpPost("forget")]
    public IActionResult ForgetCartCookie()
    {
        DeleteCartCookie();
        return NoContent();
    }
}