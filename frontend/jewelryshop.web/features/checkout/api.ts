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

class CheckoutApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CheckoutApiError";
    this.status = status;
  }
}

async function checkoutFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new CheckoutApiError(payload?.message || "Błąd API", response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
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
