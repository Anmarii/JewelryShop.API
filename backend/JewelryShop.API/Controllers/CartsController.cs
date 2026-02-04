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

    // 2.1 - tworzenie koszyka (frontend nie musi generować GUID)
    [HttpPost]
    public async Task<ActionResult<CartResponse>> CreateCart()
    {
        var cart = await _cartService.CreateCartAsync();
        return CreatedAtAction(nameof(GetCart), new { cartId = cart.Id }, cart);
    }

    [HttpGet("{cartId:guid}")]
    public async Task<ActionResult<CartResponse>> GetCart(Guid cartId)
    {
        try
        {
            var cart = await _cartService.GetCartAsync(cartId);
            return Ok(cart);
        }
        catch (CartNotFoundException)
        {
            return NotFound(new { message = "Cart not found." });
        }
    }

    [HttpPost("{cartId:guid}/items")]
    public async Task<ActionResult<CartResponse>> AddItem(Guid cartId, [FromBody] AddCartItemRequest request)
    {
        try
        {
            var cart = await _cartService.AddItemAsync(cartId, request);
            return Ok(cart);
        }
        catch (CartNotFoundException)
        {
            return NotFound(new { message = "Cart not found." });
        }
        catch (VariantNotFoundException)
        {
            return NotFound(new { message = "Variant not found." });
        }
        catch (InactiveProductException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new { message = ex.Message, available = ex.Available });
        }
        catch (InvalidQuantityException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{cartId:guid}/items/{productVariantId:guid}")]
    public async Task<ActionResult<CartResponse>> UpdateItemQuantity(
        Guid cartId,
        Guid productVariantId,
        [FromBody] UpdateCartItemQuantityRequest request)
    {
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
        catch (InactiveProductException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new { message = ex.Message, available = ex.Available });
        }
        catch (InvalidQuantityException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{cartId:guid}/items/{productVariantId:guid}")]
    public async Task<ActionResult<CartResponse>> RemoveItem(Guid cartId, Guid productVariantId)
    {
        try
        {
            var result = await _cartService.RemoveItemAsync(cartId, productVariantId);

            // 2.2 - jeśli koszyk został usunięty bo pusty, zwracamy 204
            if (result is null)
                return NoContent();

            return Ok(result);
        }
        catch (CartNotFoundException)
        {
            return NotFound(new { message = "Cart not found." });
        }
        catch (CartItemNotFoundException)
        {
            return NotFound(new { message = "Cart item not found." });
        }
    }

    // dodatkowo: usunięcie całego koszyka (czasem przydatne)
    [HttpDelete("{cartId:guid}")]
    public async Task<IActionResult> DeleteCart(Guid cartId)
    {
        try
        {
            await _cartService.DeleteCartAsync(cartId);
            return NoContent();
        }
        catch (CartNotFoundException)
        {
            return NotFound(new { message = "Cart not found." });
        }
    }
}
