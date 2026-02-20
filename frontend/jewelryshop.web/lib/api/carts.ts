import { apiFetch } from "./client";

/** ============ TYPES (dopasowane do Twojego aktualnego UI) ============ */

export type CartItem = {
  productVariantId: string;

  productName: string | null;
  productSlug: string | null;
  mainImageUrl: string | null;

  skuSnapshot: string | null;

  quantity: number;
  availableQuantity: number;

  isActive: boolean;

  unitPriceSnapshot: number;
  lineTotalSnapshot: number;
};

export type Cart = {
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

export type CartValidationIssue = {
  code: string;
  message: string;
  suggestedQuantity?: number | null;
};

export type CartValidationItemResult = {
  productVariantId: string;
  requestedQuantity: number;
  availableQuantity: number;
  isProductActive: boolean;
  currentUnitPrice: number;
  priceAtAdd?: number | null;
  priceChanged: boolean;
  issues: CartValidationIssue[];
};

export type ValidateCartResponse = {
  cartId: string;
  isValid: boolean;
  hasWarnings: boolean;
  items: CartValidationItemResult[];
};

/** ============ API CALLS ============ */

// POST /api/carts
export function createCart() {
  return apiFetch<Cart>("/api/carts", { method: "POST" });
}

// GET /api/carts/{cartId}
export function getCart(cartId: string) {
  return apiFetch<Cart>(`/api/carts/${cartId}`, { method: "GET" });
}

// POST /api/carts/{cartId}/items
export function addItem(cartId: string, request: AddCartItemRequest) {
  return apiFetch<Cart>(`/api/carts/${cartId}/items`, {
    method: "POST",
    body: JSON.stringify(request),
  });
}

// PUT /api/carts/{cartId}/items/{productVariantId}
export function updateCartItemQuantity(cartId: string, productVariantId: string, quantity: number) {
  const body: UpdateCartItemQuantityRequest = { quantity };
  return apiFetch<Cart>(`/api/carts/${cartId}/items/${productVariantId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

// DELETE /api/carts/{cartId}/items/{productVariantId}
export function removeCartItem(cartId: string, productVariantId: string) {
  return apiFetch<Cart>(`/api/carts/${cartId}/items/${productVariantId}`, {
    method: "DELETE",
  });
}

// DELETE /api/carts/{cartId} (opcjonalnie)
export function deleteCart(cartId: string) {
  return apiFetch<void>(`/api/carts/${cartId}`, { method: "DELETE" });
}

// POST /api/carts/{cartId}/validate
export function validateCart(cartId: string) {
  return apiFetch<ValidateCartResponse>(`/api/carts/${cartId}/validate`, {
    method: "POST",
  });
}
