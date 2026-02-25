export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!baseUrl) throw new ApiError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local", 500);

  const url = `${baseUrl}${path}`;
  console.log("apiFetch ->", url);

  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(url, {
    ...init,
    credentials: "include",     // <<<<<< KLUCZ
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiError(errorText || "Błąd API", response.status);
  }

  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}