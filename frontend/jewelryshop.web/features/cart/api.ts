import type {
  AddCartItemRequestDto,
  CartDto,
  UpdateCartItemQuantityRequestDto,
  ValidateCartResponseDto,
} from "@/features/cart/types.ts";

function emptyCart(): CartDto {
  return {
    id: "00000000-0000-0000-0000-000000000000",
    items: [],
    total: 0,
    totalQuantity: 0,
  };
}

function emptyValidation(): ValidateCartResponseDto {
  return {
    isValid: true,
    hasWarnings: false,
    items: [],
  };
}

export class CartApiError extends Error {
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

export async function getCurrentCart(): Promise<CartDto> {
  try {
    return await cartFetch<CartDto>("/api/carts/current", { method: "GET" });
  } catch (error: unknown) {
    if (error instanceof CartApiError && error.status === 404) {
      return emptyCart();
    }

    throw error;
  }
}

export async function validateCurrentCart(): Promise<ValidateCartResponseDto> {
  try {
    return await cartFetch<ValidateCartResponseDto>("/api/carts/current/validate", { method: "POST" });
  } catch (error: unknown) {
    if (error instanceof CartApiError && error.status === 404) {
      return emptyValidation();
    }

    throw error;
  }
}

export function addItemToCurrent(request: AddCartItemRequestDto): Promise<CartDto> {
  return cartFetch<CartDto>("/api/carts/current/items", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function updateCurrentCartItemQuantity(productVariantId: string, quantity: number): Promise<CartDto> {
  const body: UpdateCartItemQuantityRequestDto = { quantity };

  return cartFetch<CartDto>(`/api/carts/current/items/${productVariantId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function removeCurrentCartItem(productVariantId: string): Promise<CartDto> {
  return cartFetch<CartDto>(`/api/carts/current/items/${productVariantId}`, {
    method: "DELETE",
  });
}

export function forgetCurrentCartCookie(): Promise<void> {
  return cartFetch<void>("/api/carts/forget", {
    method: "POST",
  });
}
