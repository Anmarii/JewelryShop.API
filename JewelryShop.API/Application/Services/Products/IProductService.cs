using JewelryShop.API.Application.DTOs;

namespace JewelryShop.API.Application.Services.Products
{
    public interface IProductService
    {
        Guid CreateProduct(CreateProductRequest request);
        List<ProductListItemResponse> GetProducts();
        ProductDetailsResponse? GetProductBySlug(string slug);
        ProductDetailsResponse? UpdateProduct(Guid id, UpdateProductRequest request);
    }
}
