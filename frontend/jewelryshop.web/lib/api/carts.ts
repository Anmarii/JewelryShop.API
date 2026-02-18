import { apiFetch } from "./client";

export type CartItem = {
  productVariantId: string;
  quantity: number;
  unitPrice: number;
  // jeśli backend zwraca więcej pól, możesz dodać później
};

export type CartResponse = {
  id: string;
  items: CartItem[];
  total: number;
  totalQuantity: number;
};

export type AddCartItemRequest = {
  productVariantId: string;
  quantity: number;
};

export type UpdateCartItemQuantityRequest = {
  quantity: number;
};

// ✅ jeśli masz w backendzie POST /api/carts (CreateCart) – zostaw
export function createCart() {
  return apiFetch<CartResponse>("/api/carts", { method: "POST" });
}

// ✅ create + add (musi istnieć w backendzie, inaczej 405)
export function createCartAndAddItem(request: AddCartItemRequest) {
  return apiFetch<CartResponse>("/api/carts/items", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

// ✅ add to existing cart
export function addItem(cartId: string, request: AddCartItemRequest) {
  return apiFetch<CartResponse>(`/api/carts/${cartId}/items`, {
    method: "POST",
    body: JSON.stringify(request),
  });
}

// ✅ get cart
export function getCart(cartId: string) {
  return apiFetch<CartResponse>(`/api/carts/${cartId}`, { method: "GET" });
}

// ✅ update quantity
export function updateCartItemQuantity(cartId: string, productVariantId: string, quantity: number) {
  const body: UpdateCartItemQuantityRequest = { quantity };
  return apiFetch<CartResponse>(`/api/carts/${cartId}/items/${productVariantId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

// ✅ remove item
export function removeCartItem(cartId: string, productVariantId: string) {
  return apiFetch<CartResponse>(`/api/carts/${cartId}/items/${productVariantId}`, {
    method: "DELETE",
  });
}

// ✅ delete cart (opcjonalnie)
export function deleteCart(cartId: string) {
  return apiFetch<void>(`/api/carts/${cartId}`, { method: "DELETE" });
}
