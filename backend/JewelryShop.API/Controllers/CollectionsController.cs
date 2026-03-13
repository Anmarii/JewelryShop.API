using JewelryShop.API.Application.DTOs.Collections;
using JewelryShop.API.Application.Services.Products;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/collections")]
public class CollectionsController : ControllerBase
{
    private readonly IProductService _productService;

    public CollectionsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<CollectionDetailsResponse>> GetBySlug(string slug)
    {
        var result = await _productService.GetCollectionBySlugAsync(slug);
        if (result is null)
            return NotFound();

        return Ok(result);
    }
}