import "server-only";

import { NextResponse } from "next/server";

export class BackendHttpError extends Error {
  status: number;
  payload?: unknown;
  requestId?: string;

  constructor(status: number, message: string, payload?: unknown, requestId?: string) {
    super(message);
    this.name = "BackendHttpError";
    this.status = status;
    this.payload = payload;
    this.requestId = requestId;
  }
}

function tryParseJson(text: string): unknown | undefined {
  if (!text) return undefined;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function extractMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }

  if (payload && typeof payload === "object" && "message" in payload) {
    const message = (payload as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return fallback;
}

export async function buildBackendHttpError(response: Response): Promise<BackendHttpError> {
  const raw = await response.text().catch(() => "");
  const parsed = tryParseJson(raw);
  const payload = parsed ?? (raw || undefined);
  const message = extractMessage(payload, `Backend request failed (${response.status})`);

  return new BackendHttpError(response.status, message, payload, response.headers.get("x-request-id") ?? undefined);
}

export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof BackendHttpError) {
    const body = error.payload ?? { message: error.message };
    const response = NextResponse.json(body, { status: error.status });
    if (error.requestId) {
      response.headers.set("x-request-id", error.requestId);
    }
    return response;
  }

  const message = error instanceof Error ? error.message : "Internal server error";
  return NextResponse.json({ message }, { status: 500 });
}
