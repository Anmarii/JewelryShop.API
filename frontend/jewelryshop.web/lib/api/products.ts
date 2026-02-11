import { apiFetch } from "@/lib/api/client";

export type ProductListItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  mainImageUrl: string | null;
  price: number;
};

export type ProductVariant = {
  id: string;
  sku: string;
  price: number;
  size: string | null;
  material: string | null;
  color: string | null;
  quantity: number;
};

export type ProductDetails = ProductListItem & {
  isActive: boolean;
  imageUrls: string[];
  variants: ProductVariant[];
  quantity: number;
};

export async function getProducts() {
  return apiFetch<ProductListItem[]>("/api/products");
}

export async function getProductBySlug(slug: string) {
  return apiFetch<ProductDetails>(`/api/products/${slug}`);
}