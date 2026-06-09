export class BffApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "BffApiError";
    this.status = status;
    this.payload = payload;
  }
}

type ErrorFactory = (message: string, status: number, payload?: unknown) => Error;

type BffFetchInit = RequestInit & {
  errorFactory?: ErrorFactory;
};

function ensureBffPath(path: string): string {
  if (!path.startsWith("/api/")) {
    throw new BffApiError(`Nieprawidłowa ścieżka BFF: ${path}`, 500);
  }

  return path;
}

function getServerAppUrl(): string {
  const appUrl = (
    process.env.INTERNAL_APP_URL ??
    process.env.APP_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    ""
  )
    .trim()
    .replace(/\/$/, "");

  return appUrl || "http://localhost:3000";
}

function resolveBffUrl(path: string): string {
  const bffPath = ensureBffPath(path);

  if (typeof window !== "undefined") {
    return bffPath;
  }

  return `${getServerAppUrl()}${bffPath}`;
}
 
function extractMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "object" && payload !== null && "message" in payload) {
    const value = (payload as { message?: unknown }).message;
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }

  return fallback;
}

async function readErrorPayload(response: Response): Promise<{ payload?: unknown; message: string }> {
  const errorText = await response.text().catch(() => "");

  if (!errorText) {
    return { message: "Błąd API" };
  }

  try {
    const payload = JSON.parse(errorText) as unknown;
    return {
      payload,
      message: extractMessage(payload, "Błąd API"),
    };
  } catch {
    return {
      message: errorText,
    };
  }
}

async function readSuccessPayload<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const responseText = await response.text();
  if (!responseText) {
    return undefined as T;
  }

  return JSON.parse(responseText) as T;
}

export async function bffFetch<T>(path: string, init: BffFetchInit = {}): Promise<T> {
  const url = resolveBffUrl(path);
  const { errorFactory, headers: initHeaders, ...rest } = init;

  const headers = new Headers(initHeaders);
  const hasBody = rest.body !== undefined && rest.body !== null;
  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...rest,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    const { payload, message } = await readErrorPayload(response);
    if (errorFactory) {
      throw errorFactory(message, response.status, payload);
    }

    throw new BffApiError(message, response.status, payload);
  }

  return readSuccessPayload<T>(response);
}
