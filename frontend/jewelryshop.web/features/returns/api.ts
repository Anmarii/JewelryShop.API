import type {
  CreateReturnRequestInputDto,
  InspectReturnLineDto,
  PagedResponseDto,
  ReturnRequestDetailsDto,
  ReturnRequestListItemDto,
  TriggerRefundDto,
  UpdateReturnStatusDto,
} from "@/features/returns/types";

export class ReturnsApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ReturnsApiError";
    this.status = status;
  }
}

async function returnsFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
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
    throw new ReturnsApiError(payload?.message || "Błąd API", response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function getMyReturns(page = 1, pageSize = 20) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return returnsFetch<PagedResponseDto<ReturnRequestListItemDto>>(`/api/account/returns?${qs.toString()}`, { method: "GET" });
}

export async function getMyReturnById(id: string) {
  return returnsFetch<ReturnRequestDetailsDto>(`/api/account/returns/${id}`, { method: "GET" });
}

export async function createReturnRequest(orderId: string, payload: CreateReturnRequestInputDto) {
  return returnsFetch<ReturnRequestDetailsDto>(`/api/account/orders/${orderId}/returns`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAdminReturns(page = 1, pageSize = 20, status?: string, search?: string) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (status) qs.set("status", status);
  if (search) qs.set("search", search);

  return returnsFetch<PagedResponseDto<ReturnRequestListItemDto>>(`/api/admin/returns?${qs.toString()}`, { method: "GET" });
}

export async function getAdminReturnById(id: string) {
  return returnsFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}`, { method: "GET" });
}

export async function updateAdminReturnStatus(id: string, payload: UpdateReturnStatusDto) {
  return returnsFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function inspectAdminReturnLine(id: string, payload: InspectReturnLineDto) {
  return returnsFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}/inspect`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function refundAdminReturn(id: string, payload: TriggerRefundDto) {
  return returnsFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}/refund`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
