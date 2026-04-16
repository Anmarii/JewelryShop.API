import { BffApiError, bffFetch } from "@/lib/bff/fetch";

import type {
  CartDto,
  CheckoutOrderRequestDto,
  CheckoutPrefillDto,
  MeProfileDto,
  OrderDetailsDto,
  PaymentProvider,
  ShippingMethodDto,
  StartPaymentResponseDto,
  ValidateCartResponseDto,
} from "@/features/checkout/types.ts";

class CheckoutApiError extends BffApiError {
  constructor(message: string, status: number, payload?: unknown) {
    super(message, status, payload);
    this.name = "CheckoutApiError";
    
  }
}

function checkoutFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return bffFetch<T>(path, {
    ...init,
   errorFactory: (message, status, payload) => new CheckoutApiError(message, status, payload),
  });
}

export const getCurrentCart = () => checkoutFetch<CartDto>("/api/carts/current", { method: "GET" });
export const validateCurrentCart = () => checkoutFetch<ValidateCartResponseDto>("/api/carts/current/validate", { method: "POST" });
export const getShippingMethods = () => checkoutFetch<ShippingMethodDto[]>("/api/shipping-methods", { method: "GET" });
export const getMeProfile = () => checkoutFetch<MeProfileDto>("/api/me", { method: "GET" });
export const getCheckoutPrefill = () => checkoutFetch<CheckoutPrefillDto | undefined>("/api/orders/checkout-prefill", { method: "GET" });
export const checkoutOrder = (payload: CheckoutOrderRequestDto) =>
  checkoutFetch<OrderDetailsDto>("/api/orders/checkout", { method: "POST", body: JSON.stringify(payload) });
export const startPayment = (orderId: string, provider: PaymentProvider) =>
  checkoutFetch<StartPaymentResponseDto>("/api/payments/start", {
    method: "POST",
    body: JSON.stringify({ orderId, provider }),
  });

export { CheckoutApiError };
