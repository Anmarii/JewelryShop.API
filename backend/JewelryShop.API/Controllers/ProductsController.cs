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
    [Authorize(Roles =AuthRoles.Admin)]
    public async Task<IActionResult> Create([FromBody] CreateProductRequest request)
    {
        var created = await _productService.CreateProductAsync(request);

        return CreatedAtAction(
            nameof(GetBySlug),
            new { slug = created.Slug },
            created
        );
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

    [HttpGet]
    public async Task<ActionResult<PagedResponse<ProductListItemResponse>>> GetProducts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12)
    {
        var result = await _productService.GetProductsAsync(page, pageSize);
        return Ok(result);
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

}
