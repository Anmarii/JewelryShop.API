import "server-only";

import { randomUUID } from "crypto";

import { getBackendTimeoutMs, toBackendUrl } from "@/lib/server/backend/backendConfig";

type BackendRequestInit = Omit<RequestInit, "headers"> & {
  headers?: HeadersInit;
  requestId?: string;
  timeoutMs?: number;
};

function withTimeoutSignal(timeoutMs: number, incomingSignal?: AbortSignal | null): { signal: AbortSignal; cleanup: () => void } {
  if (incomingSignal) {
    return { signal: incomingSignal, cleanup: () => undefined };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(`Request timed out after ${timeoutMs}ms`), timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timeout),
  };
}

export function buildServerHeaders(sourceHeaders: Headers, extra?: HeadersInit): Headers {
  const headers = new Headers(extra);

  const cookie = sourceHeaders.get("cookie");
  if (cookie && !headers.has("Cookie")) {
    headers.set("Cookie", cookie);
  }

  const authorization = sourceHeaders.get("authorization");
  if (authorization && !headers.has("Authorization")) {
    headers.set("Authorization", authorization);
  }

  return headers;
}

export async function backendFetch(path: string, init: BackendRequestInit = {}): Promise<Response> {
  const {
    headers: initHeaders,
    requestId,
    timeoutMs = getBackendTimeoutMs(),
    signal: incomingSignal,
    ...restInit
  } = init;

  const headers = new Headers(initHeaders);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const effectiveRequestId = requestId ?? randomUUID();
  headers.set("x-request-id", effectiveRequestId);

  const { signal, cleanup } = withTimeoutSignal(timeoutMs, incomingSignal);

  try {
    return await fetch(toBackendUrl(path), {
      ...restInit,
      headers,
      cache: "no-store",
      signal,
    });
  } finally {
    cleanup();
  }
}
