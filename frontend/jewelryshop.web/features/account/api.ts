import { BffApiError, bffFetch } from "@/lib/bff/fetch";
import type { OrderAddressDto } from "@/features/auth/api";

export class AccountApiError extends BffApiError {
  constructor(message: string, status: number, payload?: unknown) {
    super(message, status, payload);
    this.name = "AccountApiError";
  }
}

function accountFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return bffFetch<T>(path, {
    ...init,
    errorFactory: (message, status, payload) => new AccountApiError(message, status, payload),
  });
}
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
  return accountFetch<MeProfileDto>("/api/me", { method: "GET" });
}

export type UpdateMeProfileRequest = {
  email: string;
  displayName: string;
  phoneNumber?: string | null;
  defaultAddress?: OrderAddressDto | null;
};

export async function updateMeProfile(request: UpdateMeProfileRequest) {
  return accountFetch<MeProfileDto>("/api/me/profile", {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

export async function deleteMeAccount() {
  return accountFetch<void>("/api/me", {
    method: "DELETE",
  });
}