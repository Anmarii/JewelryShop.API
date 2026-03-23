/** ===================== TYPES (w tym samym pliku) ===================== */

export type CartItem = {
  productVariantId: string;

  productName: string | null;
  productSlug: string | null;
  mainImageUrl: string | null;

  sku?: string | null;
  skuSnapshot?: string | null;

  quantity: number;
  availableQuantity: number;

  isActive: boolean;

  unitPrice?: number;
  lineTotal?: number;
  unitPriceSnapshot?: number;
  lineTotalSnapshot?: number;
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
  issues: CartValidationIssue[];
};

export type ValidateCartResponse = {
  isValid: boolean;
  hasWarnings?: boolean;
  items: CartValidationItemResult[];
};

function emptyCart(): Cart {
  return {
    id: "00000000-0000-0000-0000-000000000000",
    items: [],
    total: 0,
    totalQuantity: 0,
  };
}

function emptyValidation(): ValidateCartResponse {
  return {
    isValid: true,
    hasWarnings: false,
    items: [],
  };
}

class CartApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "CartApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function cartFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    const message = payload?.message && payload.message.trim().length > 0 ? payload.message : "Błąd API";

    throw new CartApiError(message, response.status, payload);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/** ===================== API (COOKIE-ONLY: /current/...) ===================== */

export async function getCurrentCart() {
  try {
    return await cartFetch<Cart>("/api/carts/current", { method: "GET" });
  } catch (e: unknown) {
    if (e instanceof CartApiError && e.status === 404) {
      return emptyCart();
    }
    throw e;
  }
}

export async function validateCurrentCart() {
  try {
    return await cartFetch<ValidateCartResponse>("/api/carts/current/validate", { method: "POST" });
  } catch (e: unknown) {
    if (e instanceof CartApiError && e.status === 404) {
      return emptyValidation();
    }
    throw e;
  }
}

export function addItemToCurrent(request: { productVariantId: string; quantity: number }) {
  return cartFetch<Cart>("/api/carts/current/items", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function updateCurrentCartItemQuantity(productVariantId: string, quantity: number) {
  const body: UpdateCartItemQuantityRequest = { quantity };

  return cartFetch<Cart>(`/api/carts/current/items/${productVariantId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function removeCurrentCartItem(productVariantId: string) {
  return cartFetch<Cart>(`/api/carts/current/items/${productVariantId}`, {
    method: "DELETE",
  });
}

export function forgetCurrentCartCookie() {
  return cartFetch<void>("/api/carts/forget", {
    method: "POST",
  });
}