import { BffApiError, bffFetch } from "@/lib/bff/fetch";


export class CatalogApiError extends BffApiError {
  constructor(message: string, status: number, payload?: unknown) {
    super(message, status, payload);
    this.name = "CatalogApiError";
  }
}

function catalogFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return bffFetch<T>(path, {
    ...init,
    errorFactory: (message, status, payload) => new CatalogApiError(message, status, payload),
  });
}

export type ProductListItem = {
  id: string;
  name: string;
  nameDe: string;
  slug: string;
  description: string | null;
  descriptionDe: string | null;
  mainImageUrl: string | null;
  price?: number;
  minPrice?: number;
  maxPrice?: number;
  quantity?: number;
  totalQuantity?: number;
  variantsCount?: number;
  hasVariants?: boolean;
};

export type ProductVariant = {
  id: string;
  productId?: string;
  sku: string;
  price: number;
  size: string | null;
  material: string | null;
  color: string | null;
  quantity: number;
};

export type ProductDetails = ProductListItem & {
  isActive: boolean;
  metaDescription?: string | null;
  metaDescriptionDe?: string | null;
  imageUrls: string[];
  variants: ProductVariant[];
  quantity: number;
};

export type CreateProductRequest = {
  name: string;
  nameDe: string;
  description?: string;
  descriptionDe?: string;
  metaDescription?: string;
  metaDescriptionDe?: string;
  isActive: boolean;
};

export type CreateProductResponse = {
  id: string;
  name: string;
  nameDe?: string;
  slug: string;
  description: string | null;
  metaDescription: string | null;
  isActive: boolean;
};

export type CreateProductVariantRequest = {
  size?: string;
  material?: string;
  color?: string;
  price: number;
  quantity: number;
};

export type CollectionListItem = {
  id: string;
  name: string;
  nameDe?: string;
  slug: string;
  description?: string | null;
  sortOrder?: number;
};

export type AdminCollectionListItemDto = {
  id: string;
  name: string;
  nameDe?: string;
  slug: string;
  description?: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type CollectionDetailsDto = {
  id: string;
  name: string;
  nameDe?: string;
  slug: string;
  description?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroImageUrl?: string | null;
  heroPrimaryCtaLabel?: string | null;
  heroPrimaryCtaUrl?: string | null;
  heroSecondaryCtaLabel?: string | null;
  heroSecondaryCtaUrl?: string | null;
  introTitle?: string | null;
  introText?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isActive: boolean;
  sortOrder: number;
};

export type UpdateCollectionPayload = {
  name: string;
  slug?: string | null;
  description?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroImageUrl?: string | null;
  heroPrimaryCtaLabel?: string | null;
  heroPrimaryCtaUrl?: string | null;
  heroSecondaryCtaLabel?: string | null;
  heroSecondaryCtaUrl?: string | null;
  introTitle?: string | null;
  introText?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isActive: boolean;
  sortOrder: number;
};

export type PagedResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

export async function getProducts(page = 1, pageSize = 12, collection?: string) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (collection) qs.set("collection", collection);

  return catalogFetch<PagedResponse<ProductListItem>>(`/api/products?${qs.toString()}`);
}

export async function getCollections() {
  return catalogFetch<CollectionListItem[]>("/api/products/collections");
}

export async function getProductBySlug(slug: string) {
  return catalogFetch<ProductDetails>(`/api/products/${slug}`);
}

export async function getAdminProductById(id: string) {
  return catalogFetch<ProductDetails>(`/api/admin/products/${id}`);
}

export type UpdateProductRequest = {
  nameDe: string;
  name: string;
  description?: string | null;
  descriptionDe?: string | null;
  metaDescription?: string | null;
  metaDescriptionDe?: string | null;
  isActive: boolean;
};

export async function updateAdminProduct(id: string, payload: UpdateProductRequest) {
  return catalogFetch<ProductDetails>(`/api/admin/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function createProduct(payload: CreateProductRequest) {
  return catalogFetch<CreateProductResponse>("/api/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createProductVariant(productId: string, payload: CreateProductVariantRequest) {
  return catalogFetch<ProductVariant>(`/api/products/${productId}/variants`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
export async function getAdminCollections(page = 1, pageSize = 20, search?: string, isActive?: boolean) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search) qs.set("search", search);
  if (isActive !== undefined) qs.set("isActive", String(isActive));

  return catalogFetch<PagedResponse<AdminCollectionListItemDto>>(`/api/admin/collections?${qs.toString()}`);
}

export async function getAdminCollectionById(id: string) {
  return catalogFetch<CollectionDetailsDto>(`/api/admin/collections/${id}`);
}

export async function updateAdminCollection(id: string, payload: UpdateCollectionPayload) {
  return catalogFetch<CollectionDetailsDto>(`/api/admin/collections/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}
export async function updateProductVariant(variantId: string, payload: UpdateProductVariantRequest) {
  return catalogFetch<ProductVariant>(`/api/variants/${variantId}`, { method: "PUT", body: JSON.stringify(payload) });
}

export async function deleteProductVariant(variantId: string) {
  return catalogFetch<void>(`/api/variants/${variantId}`, { method: "DELETE" });
}

export async function deleteAdminProduct(id: string) {
  return catalogFetch<void>(`/api/admin/products/${id}`, { method: "DELETE" });
}

export type UpdateProductVariantRequest = CreateProductVariantRequest & { sku?: string | null };