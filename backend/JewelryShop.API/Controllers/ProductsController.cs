using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Products;
using JewelryShop.API.Application.Services.Products;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpPost]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<IActionResult> Create([FromBody] CreateProductRequest request)
    {
        var created = await _productService.CreateProductAsync(request);

        return CreatedAtAction(
            nameof(GetBySlug),
            new { slug = created.Slug },
            created
        );
    }

    [HttpGet("id/{id:guid}")]
    public async Task<ActionResult<ProductDetailsResponse>> GetById(Guid id)
    {
        var product = await _productService.GetProductByIdAsync(id);

        if (product is null)
            return NotFound();

        return Ok(product);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<ProductDetailsResponse>> GetBySlug(string slug)
    {
        var product = await _productService.GetProductBySlugAsync(slug);

        if (product is null)
            return NotFound();

        return Ok(product);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<ActionResult<ProductDetailsResponse>> Update(Guid id, [FromBody] UpdateProductRequest request)
    {

        var updated = await _productService.UpdateProductAsync(id, request);

        if (updated is null)
            return NotFound();

        return Ok(updated);
    }

    [HttpPost("{productId:guid}/variants")]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<ActionResult<ProductVariantResponse>> CreateVariant(Guid productId, [FromBody] CreateProductVariantRequest request)
    {
        var created = await _productService.CreateVariantAsync(productId, request);

        if (created is null)
            return NotFound(new { message = "Product not found." });

        return Ok(created);
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<ProductListItemResponse>>> GetProducts(
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 12,
    [FromQuery] string? collection = null)
    {
        var result = await _productService.GetProductsAsync(page, pageSize, collection);
        return Ok(result);
    }

    [HttpGet("collections")]
    public async Task<ActionResult<List<CollectionListItemResponse>>> GetCollections()
    {
        var result = await _productService.GetCollectionsAsync();
        return Ok(result);
    }

}