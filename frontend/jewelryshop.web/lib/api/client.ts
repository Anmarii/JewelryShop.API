import { getAccessToken } from "@/lib/auth/accessToken";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim().replace(/\/$/, "");

function resolveUrl(path: string) {
  if (!path.startsWith("/")) {
    throw new ApiError(`Nieprawidłowa ścieżka API: ${path}`, 500);
  }

  return baseUrl ? `${baseUrl}${path}` : path;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = resolveUrl(path);

  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const accessToken = getAccessToken();
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new ApiError(errorText || "Błąd API", response.status);
  }

  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}