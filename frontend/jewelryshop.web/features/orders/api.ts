import { BffApiError, bffFetch } from "@/lib/bff/fetch";

import type {
  AdminOrderListItemDto,
  CheckoutOrderRequestDto,
  CheckoutPrefillDto,
  OrderDetailsDto,
  MyOrderListItemDto,
  PagedResponseDto,
  ShippingMethodDto,
} from "@/features/orders/types";

export class OrdersApiError extends BffApiError {
  constructor(message: string, status: number, payload?: unknown) {
    super(message, status, payload);
    this.name = "OrdersApiError";
  }
}

function ordersFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return bffFetch<T>(path, {
    ...init,
    errorFactory: (message, status, payload) => new OrdersApiError(message, status, payload),
  });
}

export const getShippingMethods = () => ordersFetch<ShippingMethodDto[]>("/api/shipping-methods", { method: "GET" });

export const checkoutOrder = (request: CheckoutOrderRequestDto) =>
  ordersFetch<OrderDetailsDto>("/api/orders/checkout", {
    method: "POST",
    body: JSON.stringify(request),
  });

export const getCheckoutPrefill = () => ordersFetch<CheckoutPrefillDto | undefined>("/api/orders/checkout-prefill", { method: "GET" });

export const getOrderById = (orderId: string) => ordersFetch<OrderDetailsDto>(`/api/orders/${orderId}`, { method: "GET" });

export const getPublicOrderByToken = (orderId: string, token: string) => {
  const qs = new URLSearchParams({ token });
  return ordersFetch<OrderDetailsDto>(`/api/orders/public/${orderId}?${qs.toString()}`, {
    method: "GET",
  });
};

export const getOrders = (page = 1, pageSize = 20) => {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return ordersFetch<PagedResponseDto<MyOrderListItemDto>>(`/api/account/orders?${qs.toString()}`, {
    method: "GET",
  });
};

export const getAdminOrders = (page = 1, pageSize = 20, paymentStatus?: string, fulfillmentStatus?: string) => {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (paymentStatus) qs.set("paymentStatus", paymentStatus);
  if (fulfillmentStatus) qs.set("fulfillmentStatus", fulfillmentStatus);

  return ordersFetch<PagedResponseDto<AdminOrderListItemDto>>(`/api/admin/orders?${qs.toString()}`, {
    method: "GET",
  });
};

export const updateAdminOrderStatus = (orderId: string, payload: Record<string, string | undefined>) =>
  ordersFetch<OrderDetailsDto>(`/api/admin/orders/${orderId}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const retryOrderPayment = (orderId: string, provider: "Stripe" | "PayPal" = "Stripe") =>
  ordersFetch<{ redirectUrl: string }>(`/api/account/orders/${orderId}/retry-payment`, {
    method: "POST",
    body: JSON.stringify({ provider }),
  });

export const cancelOrder = (orderId: string) =>
  ordersFetch<void>(`/api/account/orders/${orderId}/cancel`, {
    method: "POST",
  });

export const cancelPublicOrder = (orderId: string, token: string) => {
  const qs = new URLSearchParams({ token });
  return ordersFetch<void>(`/api/orders/public/${orderId}/cancel?${qs.toString()}`, {
    method: "POST",
  });
};

export const restoreCartFromPublicOrder = (orderId: string, token: string) => {
  const qs = new URLSearchParams({ token });
  return ordersFetch<void>(`/api/orders/public/${orderId}/restore-cart?${qs.toString()}`, {
    method: "POST",
  });
};

export const restoreCartFromOrder = (orderId: string) =>
  ordersFetch<void>(`/api/account/orders/${orderId}/restore-cart`, {
    method: "POST",
  });
