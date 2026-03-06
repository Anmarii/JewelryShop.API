using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Products;

namespace JewelryShop.API.Application.Services.Products;

public interface IProductService
{
    Task<PagedResponse<ProductListItemResponse>> GetProductsAsync(int page, int pageSize, string? collectionSlug = null);

    Task<List<CollectionListItemResponse>> GetCollectionsAsync();

    Task<ProductDetailsResponse?> GetProductBySlugAsync(string slug);

    Task<ProductDetailsResponse?> UpdateProductAsync(Guid id, UpdateProductRequest request);

    Task<CreateProductResponse> CreateProductAsync(CreateProductRequest request);

    Task<ProductVariantResponse?> CreateVariantAsync(Guid productId, CreateProductVariantRequest request);
    Task<ProductVariantResponse?> UpdateVariantAsync(Guid variantId, UpdateProductVariantRequest request);
    Task<ProductVariantResponse?> UpdateInventoryAsync(Guid variantId, UpdateInventoryRequest request);
}