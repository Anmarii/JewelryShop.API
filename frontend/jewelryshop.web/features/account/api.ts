import { apiFetch } from "@/lib/api/client";
import type { OrderAddressDto } from "@/features/auth/api";

export type MeProfileDto = {
  id: string;
  email: string;
  displayName?: string | null;
  customerNumber?: string | null;
  role?: "Customer" | "Admin";
  phoneNumber?: string | null;
  defaultAddress?: OrderAddressDto | null;
};

export async function getMeProfile() {
  return apiFetch<MeProfileDto>("/api/me", { method: "GET" });
}

export type UpdateMeProfileRequest = {
  email: string;
  displayName: string;
  phoneNumber?: string | null;
  defaultAddress?: OrderAddressDto | null;
};

export async function updateMeProfile(request: UpdateMeProfileRequest) {
  return apiFetch<MeProfileDto>("/api/me/profile", {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

export async function deleteMeAccount() {
  return apiFetch<void>("/api/me", {
    method: "DELETE",
  });
}