import { apiFetch } from "@/lib/api/client";

export type OrderAddressDto = {
  fullName: string;
  company?: string | null;
  line1: string;
  line2?: string | null;
  postalCode: string;
  city: string;
  country: string;
  region?: string | null;
  phone?: string | null;
};

export type CheckoutOrderRequest = {
  cartId? : string;
  customerEmail: string;
  customerName?: string | null;
  shippingMethodCode: string;
  useDefaultAddress?: boolean;
  saveAsDefaultAddress?: boolean;
  billingAddress?: OrderAddressDto;
  shippingAddress?: OrderAddressDto;
};

export type CheckoutPrefillDto = {
  pendingOrderId?: string | null;
  customerEmail: string;
  customerName?: string | null;
  shippingMethodCode: string;
  shippingAddress: OrderAddressDto;
  billingAddress: OrderAddressDto;
};

export type OrderItemDto = {
  id?: string;
  productVariantId: string;
  quantity: number;
  remainingReturnableQuantity?:number;
  unitPriceSnapshot: number;
  lineTotalSnapshot: number;
  productNameSnapshot?: string;
  skuSnapshot: string;
  variantAttributesSnapshot?: string;
  productSlug?: string | null;
  mainImageUrl?: string | null;
};

export type ShipmentDto = {
  id: string;
  carrier: string;
  serviceCode?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  status: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
};

export type OrderHistoryDto = {
  id: string;
  field: string;
  oldValue?: string | null;
  newValue: string;
  comment?: string | null;
  changedBy?: string | null;
  createdAt: string;
};

export type OrderDetailsDto = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  subtotalAmount: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  paidAt?: string | null;
  customerEmail: string;
  customerName?: string | null;
  shippingMethodCode?: string | null;
  shippingMethodName?: string | null;
  shippingCarrier?: string | null;
  billingAddress: OrderAddressDto;
  shippingAddress: OrderAddressDto;
  shipments: ShipmentDto[];
  history: OrderHistoryDto[];
  items: OrderItemDto[];
  canRetryPayment?: boolean;
  canCancel?: boolean;
};

export type MyOrderListItemDto = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  paidAt?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  firstItemImageUrl?: string | null;
  canRetryPayment?: boolean;
  canCancel?: boolean;
};

export type AdminOrderListItemDto = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  customerEmail: string;
  customerName?: string | null;
};

export type ShippingMethodDto = {
  code: string;
  name: string;
  description?: string | null;
  price: number;
  estimatedDaysMin?: number | null;
  estimatedDaysMax?: number | null;
  carrier?: string | null;
  supportsPickupPoint: boolean;
};

export type PagedResponse<T> = {
  page: number;
  pageSize: number;
  totalItems: number;
  items: T[];
};

export async function getShippingMethods() {
  return apiFetch<ShippingMethodDto[]>("/api/shipping-methods", { method: "GET" });
}

export async function checkoutOrder(req: CheckoutOrderRequest) {
  return apiFetch<OrderDetailsDto>("/api/orders/checkout", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function getCheckoutPrefill() {
  return apiFetch<CheckoutPrefillDto | undefined>("/api/orders/checkout-prefill", {
    method: "GET",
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


export async function getAdminOrders(page = 1, pageSize = 20, paymentStatus?: string, fulfillmentStatus?: string) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });

  if (paymentStatus) qs.set("paymentStatus", paymentStatus);
  if (fulfillmentStatus) qs.set("fulfillmentStatus", fulfillmentStatus);

  return apiFetch<PagedResponse<AdminOrderListItemDto>>(`/api/admin/orders?${qs.toString()}`, {
    method: "GET",
  });
}


export async function updateAdminOrderStatus(orderId: string, payload: Record<string, string | undefined>) {
  return apiFetch<OrderDetailsDto>(`/api/admin/orders/${orderId}/status`, {
    method: "PATCH",
    
    body: JSON.stringify(payload),
  });
}


export async function retryOrderPayment(orderId: string, provider: "Stripe" | "PayPal" = "Stripe") {
  return apiFetch<{ redirectUrl: string }>(`/api/account/orders/${orderId}/retry-payment`, {
    method: "POST",
    body: JSON.stringify({ provider }),
  });

}
export async function cancelOrder(orderId: string) {
  return apiFetch<void>(`/api/account/orders/${orderId}/cancel`, {
    method: "POST",
  });
}
export async function cancelPublicOrder(orderId: string, token: string) {
  const qs = new URLSearchParams({ token });
  return apiFetch<void>(`/api/orders/public/${orderId}/cancel?${qs.toString()}`, {
    method: "POST",
  });
}

export async function restoreCartFromPublicOrder(orderId: string, token: string) {
  const qs = new URLSearchParams({ token });
  return apiFetch<void>(`/api/orders/public/${orderId}/restore-cart?${qs.toString()}`, {
    method: "POST",
  });
}

export async function restoreCartFromOrder(orderId: string) {
  return apiFetch<void>(`/api/account/orders/${orderId}/restore-cart`, {
    method: "POST",
  });
}