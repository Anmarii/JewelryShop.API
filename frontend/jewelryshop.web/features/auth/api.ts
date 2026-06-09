import { BffApiError, bffFetch } from "@/lib/bff/fetch";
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

export type AuthUserDto = {
  id: string;
  email: string;
  displayName?: string | null;
  role: UserRole;
  defaultAddress?: OrderAddressDto | null;
};

export class AuthApiError extends BffApiError {
  constructor(message: string, status: number, payload?: unknown) {
    super(message, status, payload);
    this.name = "AuthApiError";
  }
}
const AUTH_CHANGED_EVENT = "auth-state-changed";

function emitAuthChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
}

export function getAuthChangedEventName() {
  return AUTH_CHANGED_EVENT;
}

function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return bffFetch<T>(path, {
    ...init,
   errorFactory: (message, status, payload)=> new AuthApiError(message, status, payload),
  });
}
export async function login(request: LoginRequest) {
 const user = await authFetch<AuthUserDto>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(request),
  });
  emitAuthChanged();
  return user;
}

export async function register(request: RegisterRequest) {
  const user = await authFetch<AuthUserDto>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(request),
  });
  emitAuthChanged();
  return user;
}

export async function registerFromOrder(request: RegisterFromOrderRequest) {
  const user = await authFetch<AuthUserDto>("/api/auth/register-from-order", {
    method: "POST",
    body: JSON.stringify(request),
  });
  emitAuthChanged();
  return user;
}

export async function logout() {
  await authFetch<{ success: boolean }>("/api/auth/logout", {
    method: "POST",
  });
  emitAuthChanged();
}

export async function getAuthMe() {
 try {
    return await authFetch<AuthUserDto>("/api/auth/me", { method: "GET" });
  } catch (error: unknown) {
    if (error instanceof AuthApiError && error.status === 401) {
      return null;
    }

    throw error;
    
  }
}
