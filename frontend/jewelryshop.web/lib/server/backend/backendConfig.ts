import "server-only";

export class BackendConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendConfigError";
  }
}

const DEFAULT_TIMEOUT_MS = 8_000;

export function getBackendApiUrl(): string {
  const backendApiUrl = process.env.BACKEND_API_URL?.trim().replace(/\/$/, "");

  if (!backendApiUrl) {
    throw new BackendConfigError("Missing BACKEND_API_URL environment variable.");
  }

  return backendApiUrl;
}

export function toBackendUrl(path: string): string {
  if (!path.startsWith("/")) {
    throw new BackendConfigError(`Invalid backend path: ${path}. Expected leading '/'.`);
  }

  return `${getBackendApiUrl()}${path}`;
}

export function getBackendTimeoutMs(): number {
  const timeoutMsRaw = process.env.BACKEND_API_TIMEOUT_MS?.trim();

  if (!timeoutMsRaw) return DEFAULT_TIMEOUT_MS;

  const parsed = Number(timeoutMsRaw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new BackendConfigError("Invalid BACKEND_API_TIMEOUT_MS value. Expected positive number.");
  }

  return parsed;
}
