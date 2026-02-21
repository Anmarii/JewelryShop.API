import { apiFetch } from "@/lib/api/client";

export type CheckoutOrderRequest = {
  cartId: string;
};

export type OrderItem = {
  productVariantId: string;
  skuSnapshot: string;
  quantity: number;
  unitPriceSnapshot: number;
  lineTotalSnapshot: number;
};

export type OrderDetails = {
  id: string;
  status: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  items: OrderItem[];
};

export type OrderListItem = {
  id: string;
  status: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
};

export type PagedResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages?: number;
  hasNext?: boolean;
  hasPrevious?: boolean;
};

export async function checkoutOrder(request: CheckoutOrderRequest) {
  return apiFetch<OrderDetails>("/api/orders/checkout", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function getOrders(page = 1, pageSize = 12) {
  return apiFetch<PagedResponse<OrderListItem>>(
    `/api/orders?page=${page}&pageSize=${pageSize}`,
  );
}

export async function getOrderById(id: string) {
  return apiFetch<OrderDetails>(`/api/orders/${id}`);
}