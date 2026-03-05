import { apiFetch } from "@/lib/api/client";
export { clearAccessToken, getAccessToken, saveAccessToken } from "@/lib/auth/accessToken";

export type UserRole = "Customer" | "Admin";

export type LoginRequest = {
  email: string;
  password: string;
  rememberMe?: boolean;
};

export type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
};

export type RegisterFromOrderRequest = {
  email: string;
  password: string;
  displayName?: string;
  orderId: string;
  token: string;
};

export type AuthUserDto = {
  id: string;
  email: string;
  displayName?: string | null;
  role: UserRole;
  accessToken?: string;
};

export async function login(request: LoginRequest) {
  return apiFetch<AuthUserDto>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function register(request: RegisterRequest) {
  return apiFetch<AuthUserDto>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function registerFromOrder(request: RegisterFromOrderRequest) {
  return apiFetch<AuthUserDto>("/api/auth/register-from-order", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function logout() {
  return apiFetch<void>("/api/auth/logout", {
    method: "POST",
  });
}

export async function getAuthMe() {
  return apiFetch<AuthUserDto>("/api/auth/me", {
    method: "GET",
  });
}