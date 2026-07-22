using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Products;
using JewelryShop.API.Application.Services.Products;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/admin/products")]
[Authorize(Roles = AuthRoles.Admin)]
public class AdminProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public AdminProductsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductDetailsResponse>> GetById(Guid id)
    {
        var product = await _productService.GetProductByIdAsync(id);
        if (product is null)
            return NotFound();

        return Ok(product);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ProductDetailsResponse>> Update(Guid id, [FromBody] UpdateProductRequest request)
    {
        var updated = await _productService.UpdateProductAsync(id, request);
        if (updated is null)
            return NotFound();

        return Ok(updated);
    }
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deleted = await _productService.DeleteProductAsync(id);
        return deleted ? NoContent() : NotFound();
    }
}