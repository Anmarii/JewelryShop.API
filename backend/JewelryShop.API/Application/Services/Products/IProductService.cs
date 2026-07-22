using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Collections;
using JewelryShop.API.Application.DTOs.Products;

namespace JewelryShop.API.Application.Services.Products;

public interface IProductService
{
    Task<PagedResponse<ProductListItemResponse>> GetProductsAsync(int page, int pageSize, string? collectionSlug = null);

    Task<List<CollectionListItemResponse>> GetCollectionsAsync();
    Task<PagedResponse<CollectionListItemResponse>> GetAdminCollectionsAsync(int page, int pageSize, string? search = null, bool? isActive = null);

    Task<CollectionDetailsResponse?> GetCollectionBySlugAsync(string slug);

    Task<CollectionDetailsResponse?> GetCollectionByIdAsync(Guid id);

    Task<CollectionDetailsResponse> CreateCollectionAsync(CreateCollectionRequest request);

    Task<CollectionDetailsResponse?> UpdateCollectionAsync(Guid id, UpdateCollectionRequest request);

    Task<bool> DeleteCollectionAsync(Guid id);

    Task<CollectionDetailsResponse?> ReplaceCollectionProductsAsync(Guid id, ReplaceCollectionProductsRequest request);

    Task<CollectionDetailsResponse?> ReplaceCollectionSectionsAsync(Guid id, ReplaceCollectionSectionsRequest request);

    Task<CollectionDetailsResponse?> ReplaceCollectionMediaAsync(Guid id, ReplaceCollectionMediaRequest request);

    Task<ProductDetailsResponse?> GetProductBySlugAsync(string slug);

    Task<ProductDetailsResponse?> GetProductByIdAsync(Guid id);

    Task<ProductDetailsResponse?> UpdateProductAsync(Guid id, UpdateProductRequest request);

    Task<CreateProductResponse> CreateProductAsync(CreateProductRequest request);

    Task<ProductVariantResponse?> CreateVariantAsync(Guid productId, CreateProductVariantRequest request);
    Task<ProductVariantResponse?> UpdateVariantAsync(Guid variantId, UpdateProductVariantRequest request);

    Task<ProductVariantResponse?> UpdateInventoryAsync(Guid variantId, UpdateInventoryRequest request);
    Task<bool> DeleteProductAsync(Guid id);
    Task<bool> DeleteVariantAsync(Guid VariantId);
}