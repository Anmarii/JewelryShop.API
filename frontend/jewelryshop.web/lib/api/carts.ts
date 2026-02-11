import { apiFetch } from "@/lib/api/client";

export type CartItem = {
  productVariantId: string;
  sku: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type Cart = {
  id: string;
  items: CartItem[];
  total: number;
  totalQuantity: number;
};

export async function createCart() {
  return apiFetch<Cart>("/api/carts", { method: "POST" });
}

export async function getCart(id: string) {
  return apiFetch<Cart>(`/api/carts/${id}`);
}