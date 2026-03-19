import { apiFetch } from "@/lib/api/client";

export type ReturnRequestLineInput = {
  orderItemId: string;
  quantityRequested: number;
  reasonCode: string;
  customerNote?: string;
};

export type CreateReturnRequestInput = {
  reason: string;
  customerComment?: string;
  lines: ReturnRequestLineInput[];
};

export type ReturnRequestLineDto = {
  id: string;
  orderItemId: string;
  productVariantId: string;
  productNameSnapshot?: string | null;
  skuSnapshot?: string | null;
  mainImageUrl?: string | null;
  quantityRequested: number;
  quantityApproved?: number | null;
  quantityReceived?: number | null;
  unitPriceSnapshot: number;
  lineRefundAmount?: number | null;
  reasonCode: string;
  condition?: string | null;
  customerNote?: string | null;
  inspectionNote?: string | null;
};

export type ReturnRequestEventDto = {
  id: string;
  type: string;
  message: string;
  actor?: string | null;
  createdAt: string;
};

export type ReturnShipmentDto = {
  id: string;
  carrier: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  labelUrl?: string | null;
  status: string;
};

export type ReturnRequestDetailsDto = {
  id: string;
  orderId: string;
  rmaNumber: string;
  customerName?: string | null;
  customerEmail?: string | null;
  status: string;
  refundStatus: string;
  reason: string;
  customerComment?: string | null;
  currency: string;
  estimatedRefundAmount: number;
  finalRefundAmount?: number | null;
  totalItemsQuantity: number;
  requestedAt: string;
  approvedAt?: string | null;
  receivedAt?: string | null;
  closedAt?: string | null;
  lines: ReturnRequestLineDto[];
  events: ReturnRequestEventDto[];
  shipments: ReturnShipmentDto[];
};

export type ReturnRequestListItemDto = {
  id: string;
  orderId: string;
  rmaNumber: string;
  customerName?: string | null;
  customerEmail?: string | null;
  status: string;
  refundStatus: string;
  estimatedRefundAmount: number;
  finalRefundAmount?: number | null;
  totalItemsQuantity: number;
  requestedAt: string;
};

export type PagedResponse<T> = {
  page: number;
  pageSize: number;
  totalItems: number;
  items: T[];
};

export async function getMyReturns(page = 1, pageSize = 20) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return apiFetch<PagedResponse<ReturnRequestListItemDto>>(`/api/account/returns?${qs.toString()}`, { method: "GET" });
}

export async function getMyReturnById(id: string) {
  return apiFetch<ReturnRequestDetailsDto>(`/api/account/returns/${id}`, { method: "GET" });
}

export async function createReturnRequest(orderId: string, payload: CreateReturnRequestInput) {
  return apiFetch<ReturnRequestDetailsDto>(`/api/account/orders/${orderId}/returns`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAdminReturns(page = 1, pageSize = 20, status?: string, search?: string) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (status) qs.set("status", status);
  if (search) qs.set("search", search);

  return apiFetch<PagedResponse<ReturnRequestListItemDto>>(`/api/admin/returns?${qs.toString()}`, { method: "GET" });
}

export async function getAdminReturnById(id: string) {
  return apiFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}`, { method: "GET" });
}

export type UpdateReturnStatusDto = {
  status: "Requested" | "Approved" | "Rejected" | "InTransit" | "Received" | "Inspected" | "Completed" | "Cancelled";
  comment?: string;
};

export type InspectReturnLineDto = {
  lineId: string;
  quantityApproved: number;
  quantityReceived: number;
  lineRefundAmount: number;
  condition?: string;
  inspectionNote?: string;
};

export type TriggerRefundDto = {
  finalRefundAmount?: number;
  comment?: string;
};