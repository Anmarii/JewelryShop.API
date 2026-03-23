import "server-only";

import type { NextRequest } from "next/server";

import { backendFetch, buildServerHeaders } from "@/lib/server/backend/backendClient";
import { getSessionFromRequest } from "@/lib/server/auth/getSession";

export function buildAuthorizationHeaders(accessToken: string | null, baseHeaders?: HeadersInit): Headers {
  const headers = new Headers(baseHeaders);

  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  return headers;
}

export async function backendFetchAsUser(
  request: NextRequest,
  path: string,
  init: Omit<RequestInit, "headers"> & { headers?: HeadersInit; requestId?: string; timeoutMs?: number } = {},
): Promise<Response> {
  const session = getSessionFromRequest(request);
  const proxiedHeaders = buildServerHeaders(request.headers, init.headers);
  const headers = buildAuthorizationHeaders(session.accessToken, proxiedHeaders);

  return backendFetch(path, {
    ...init,
    headers,
  });
}
