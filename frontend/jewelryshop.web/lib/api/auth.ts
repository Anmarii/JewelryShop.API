import { apiFetch } from "@/lib/api/client";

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

export type AuthUserDto = {
  id: string;
  email: string;
  displayName?: string | null;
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

export async function logout() {
  return apiFetch<void>("/api/auth/logout", {
    method: "POST",
  });
}