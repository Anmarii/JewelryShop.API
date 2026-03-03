export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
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

  console.log("[apiFetch] url =", url);
  console.log("[apiFetch] init =", init);

  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      credentials: "include", // cookie
      headers,
      cache: "no-store",
    });
  } catch (e) {
    console.error("[apiFetch] FAILED", { url, init, error: e });
    throw e;
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new ApiError(errorText || "Błąd API", response.status);
  }

  if (response.status === 204) return undefined as T;

  // jeśli czasem dostajesz nie-JSON (np. text/plain), to tu by trzeba rozróżniać
  return (await response.json()) as T;
}