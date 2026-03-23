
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

const AUTH_CHANGED_EVENT = "auth-state-changed";

function emitAuthChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
}

export function getAuthChangedEventName() {
  return AUTH_CHANGED_EVENT;
}

async function authFetch<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "include",
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as T | { message?: string } | null;

  if (!response.ok) {
    const message = payload && typeof payload === "object" && "message" in payload
      ? (payload.message ?? "Błąd autoryzacji")
      : "Błąd autoryzacji";
    throw new Error(typeof message === "string" ? message : "Błąd autoryzacji");
  }

  return payload as T;
}

export async function login(request: LoginRequest) {
const user = await authFetch<AuthUserDto>("/api/auth/register", {
    method: "POST",
     headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  emitAuthChanged();
  return user;
}

export async function register(request: RegisterRequest) {
  const user = await authFetch<AuthUserDto>("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  emitAuthChanged();
  return user;
}

export async function registerFromOrder(request: RegisterFromOrderRequest) {
  const user = await authFetch<AuthUserDto>("/api/auth/register-from-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  const response = await fetch("/api/auth/me", {
    method: "GET",
    credentials: "include",
    cache: "no-store"
  });
  
if (response.status === 401) return null;

  const payload = (await response.json().catch(() => null)) as AuthUserDto | { message?: string } | null;

  if (!response.ok) {
    const message = payload && typeof payload === "object" && "message" in payload
      ? (payload.message ?? "Nie udało się pobrać danych użytkownika")
      : "Nie udało się pobrać danych użytkownika";
    throw new Error(typeof message === "string" ? message : "Nie udało się pobrać danych użytkownika");
  }

  return payload as AuthUserDto;
}