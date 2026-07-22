using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Products;
using JewelryShop.API.Application.Services.Products;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/variants")]
public class VariantsController : ControllerBase
{
    private readonly IProductService _productService;

    public VariantsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpPut("{variantId:guid}")]
    [Authorize(Roles =AuthRoles.Admin)]
    public async Task<ActionResult<ProductVariantResponse>> UpdateVariant(Guid variantId, [FromBody] UpdateProductVariantRequest request)
    {
        var updated = await _productService.UpdateVariantAsync(variantId, request);

        if (updated is null)
            return NotFound(new { message = "Variant not found." });

        return Ok(updated);
    }

    [HttpPut("{variantId:guid}/inventory")]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<ActionResult<ProductVariantResponse>> UpdateInventory(Guid variantId, [FromBody] UpdateInventoryRequest request)
    {
        var updated = await _productService.UpdateInventoryAsync(variantId, request);

        if (updated is null)
            return NotFound(new { message = "Variant not found." });

        return Ok(updated);
    }
    [HttpDelete("{variantId:guid}")]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<IActionResult> DeleteVariant(Guid variantId)
    {
        var deleted = await _productService.DeleteVariantAsync(variantId);
        return deleted ? NoContent() : NotFound(new { message = "Variant not found." });
    }
}

