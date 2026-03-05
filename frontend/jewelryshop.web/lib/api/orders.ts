import { apiFetch } from "@/lib/api/client";

export type CheckoutOrderRequest = {
  customerEmail: string;
  customerName?: string | null;
};

export type OrderItemDto = {
  id?: string;
  productVariantId: string;
  quantity: number;
  unitPriceSnapshot: number;
  lineTotalSnapshot: number;
  productNameSnapshot?: string;
  skuSnapshot: string;
  variantAttributesSnapshot?: string;
};

export type OrderDetailsDto = {
  id: string;
  status: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  customerEmail: string;
  customerName?: string | null;
  items: OrderItemDto[];
};

export type MyOrderListItemDto = {
  id: string;
  status: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
};

export type AdminOrderListItemDto = {
  id: string;
  status: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  customerEmail: string;
  customerName?: string | null;
};

export type PagedResponse<T> = {
  page: number;
  pageSize: number;
  totalItems: number;
  items: T[];
};

export async function checkoutOrder(req: CheckoutOrderRequest) {
  return apiFetch<OrderDetailsDto>("/api/orders/checkout", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function getOrderById(orderId: string) {
  return apiFetch<OrderDetailsDto>(`/api/orders/${orderId}`, { method: "GET" });
}

export async function getPublicOrderByToken(orderId: string, token: string) {
  const qs = new URLSearchParams({ token });
  return apiFetch<OrderDetailsDto>(`/api/orders/public/${orderId}?${qs.toString()}`, {
    method: "GET",
  });
}

export async function getOrders(page = 1, pageSize = 20) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return apiFetch<PagedResponse<MyOrderListItemDto>>(`/api/account/orders?${qs.toString()}`, {
    method: "GET",
  });
}

export async function getAdminOrders(page = 1, pageSize = 20, status?: string) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });

  if (status) {
    qs.set("status", status);
  }

  return apiFetch<PagedResponse<AdminOrderListItemDto>>(`/api/admin/orders?${qs.toString()}`, {
    method: "GET",
  });
}

export async function updateAdminOrderStatus(orderId: string, status: string) {
  return apiFetch<OrderDetailsDto>(`/api/admin/orders/${orderId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}