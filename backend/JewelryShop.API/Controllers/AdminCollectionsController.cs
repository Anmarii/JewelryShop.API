using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Collections;
using JewelryShop.API.Application.Services.Products;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/admin/collections")]
[Authorize(Roles = AuthRoles.Admin)]
public class AdminCollectionsController : ControllerBase
{
    private readonly IProductService _productService;

    public AdminCollectionsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet]
    public async Task<ActionResult> Get(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        [FromQuery] bool? isActive = null)
    {
        var result = await _productService.GetAdminCollectionsAsync(page, pageSize, search, isActive);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CollectionDetailsResponse>> GetById(Guid id)
    {
        var result = await _productService.GetCollectionByIdAsync(id);
        if (result is null)
            return NotFound();

        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<CollectionDetailsResponse>> Create([FromBody] CreateCollectionRequest request)
    {
        var result = await _productService.CreateCollectionAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CollectionDetailsResponse>> Update(Guid id, [FromBody] UpdateCollectionRequest request)
    {
        var result = await _productService.UpdateCollectionAsync(id, request);
        if (result is null)
            return NotFound();

        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deleted = await _productService.DeleteCollectionAsync(id);
        if (!deleted)
            return NotFound();

        return NoContent();
    }

    [HttpPut("{id:guid}/products")]
    public async Task<ActionResult<CollectionDetailsResponse>> ReplaceProducts(Guid id, [FromBody] ReplaceCollectionProductsRequest request)
    {
        var result = await _productService.ReplaceCollectionProductsAsync(id, request);
        if (result is null)
            return NotFound();

        return Ok(result);
    }

    [HttpPut("{id:guid}/sections")]
    public async Task<ActionResult<CollectionDetailsResponse>> ReplaceSections(Guid id, [FromBody] ReplaceCollectionSectionsRequest request)
    {
        var result = await _productService.ReplaceCollectionSectionsAsync(id, request);
        if (result is null)
            return NotFound();

        return Ok(result);
    }

    [HttpPut("{id:guid}/media")]
    public async Task<ActionResult<CollectionDetailsResponse>> ReplaceMedia(Guid id, [FromBody] ReplaceCollectionMediaRequest request)
    {
        var result = await _productService.ReplaceCollectionMediaAsync(id, request);
        if (result is null)
            return NotFound();

        return Ok(result);
    }
}