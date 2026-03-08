import { apiFetch } from "@/lib/api/client";
import type { OrderAddressDto } from "@/lib/api/orders";

export type MeProfileDto = {
  id: string;
  email: string;
  displayName: string;
  phoneNumber?: string | null;
  defaultAddress?: OrderAddressDto | null;
};

export type UpdateMeProfileRequest = {
  email: string;
  displayName: string;
  phoneNumber?: string | null;
  defaultAddress?: OrderAddressDto | null;
};

export async function getMeProfile() {
  return apiFetch<MeProfileDto>("/api/me", { method: "GET" });
}

export async function updateMeProfile(request: UpdateMeProfileRequest) {
  return apiFetch<MeProfileDto>("/api/me/profile", {
    method: "PUT",
    body: JSON.stringify(request),
  });
}