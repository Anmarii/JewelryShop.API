using JewelryShop.API.Application.DTOs.Carts;
using JewelryShop.API.Application.Services.Carts;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/carts")]
public class CartsController : ControllerBase
{
    private readonly ICartService _cartService;

    public CartsController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet("{cartId:guid}")]
    public async Task<ActionResult<CartResponse>> GetCart(Guid cartId)
    {
        var cart = await _cartService.GetCartAsync(cartId);
        if (cart is null)
            return NotFound();

        return Ok(cart);
    }

    [HttpPost("{cartId:guid}/items")]
    public async Task<ActionResult<CartResponse>> AddItem(Guid cartId, [FromBody] AddCartItemRequest request)
    {
        var cart = await _cartService.AddItemAsync(cartId, request);
        if (cart is null)
            return NotFound(new { message = "Variant not found." });

        return Ok(cart);
    }

    [HttpPut("{cartId:guid}/items/{productVariantId:guid}")]
    public async Task<ActionResult<CartResponse>> UpdateItemQuantity(
        Guid cartId,
        Guid productVariantId,
        [FromBody] UpdateCartItemQuantityRequest request)
    {
        var cart = await _cartService.UpdateItemQuantityAsync(cartId, productVariantId, request);
        if (cart is null)
            return NotFound(new { message = "Cart item not found." });

        return Ok(cart);
    }

    [HttpDelete("{cartId:guid}/items/{productVariantId:guid}")]
    public async Task<ActionResult<CartResponse>> RemoveItem(Guid cartId, Guid productVariantId)
    {
        var cart = await _cartService.RemoveItemAsync(cartId, productVariantId);
        if (cart is null)
            return NotFound(new { message = "Cart item not found." });

        return Ok(cart);
    }
}
