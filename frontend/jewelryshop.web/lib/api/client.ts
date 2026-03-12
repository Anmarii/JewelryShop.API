import { getAccessToken } from "@/lib/auth/accessToken";

export class ApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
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
   let parsedPayload: unknown;
    let message = errorText || "Błąd API";

    if (errorText) {
      try {
        parsedPayload = JSON.parse(errorText) as unknown;
        if (typeof parsedPayload === "object" && parsedPayload !== null && "message" in parsedPayload) {
          const payloadMessage = (parsedPayload as { message?: unknown }).message;
          if (typeof payloadMessage === "string" && payloadMessage.trim().length > 0) {
            message = payloadMessage;
          }
        }
      } catch {
        // keep plain text fallback message
      }
    }

    throw new ApiError(message, response.status, parsedPayload);
  }
  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}