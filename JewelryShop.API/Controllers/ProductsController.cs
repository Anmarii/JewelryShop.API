using JewelryShop.API.Application.DTOs;
using JewelryShop.API.Application.Services.Products;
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
    public IActionResult Create([FromBody] CreateProductRequest request)
    {
        var productId = _productService.CreateProduct(request);
        return CreatedAtAction(nameof(Create), new { id = productId }, null);
    }
    [HttpGet("{slug}")]
    public ActionResult<ProductDetailsResponse> GetBySlug(string slug)
    {
        var product = _productService.GetProductBySlug(slug);

        if (product is null)
            return NotFound();

        return Ok(product);
    }
    [HttpPut("{id:guid}")]
    public ActionResult<ProductDetailsResponse> Update(Guid id, [FromBody] UpdateProductRequest request)
    {
        try
        {
            var updated = _productService.UpdateProduct(id, request);
            if (updated is null)
                return NotFound();

            return Ok(updated);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
    [HttpGet]
    public ActionResult<List<ProductListItemResponse>> GetAll()
    {
        var products = _productService.GetProducts();
        return Ok(products);
    }
}

