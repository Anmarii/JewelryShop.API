import { apiFetch } from "@/lib/api/client";
import type {
  ReturnRequestDetailsDto,
  TriggerRefundDto,
  UpdateReturnStatusDto,
  InspectReturnLineDto
} from "@/lib/api/returns";

export async function updateAdminReturnStatus(id: string, payload: UpdateReturnStatusDto) {
  return apiFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function inspectAdminReturnLine(id: string, payload: InspectReturnLineDto) {
  return apiFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}/inspect`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function refundAdminReturn(id: string, payload: TriggerRefundDto) {
  return apiFetch<ReturnRequestDetailsDto>(`/api/admin/returns/${id}/refund`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}