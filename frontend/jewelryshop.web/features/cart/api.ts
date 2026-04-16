import { BffApiError, bffFetch } from "@/lib/bff/fetch"; 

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

export class CartApiError extends BffApiError {

  constructor(message: string, status: number, payload?: unknown) {
    super(message, status, payload);
    this.name = "CartApiError";
  }
}

function cartFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return bffFetch<T>(path, {
    ...init,
    errorFactory: (message, status, payload) => new CartApiError(message, status, payload),
  });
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
export type {
  AddCartItemRequestDto as AddCartItemRequest,
  CartDto as Cart,
  CartItemDto as CartItem,
  CartValidationIssueDto as CartValidationIssue,
  CartValidationItemResultDto as CartValidationItemResult,
  UpdateCartItemQuantityRequestDto as UpdateCartItemQuantityRequest,
  ValidateCartResponseDto as ValidateCartResponse,
} from "@/features/cart/types";
