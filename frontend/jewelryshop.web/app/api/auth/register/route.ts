import { NextResponse } from "next/server";

import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";
import { appendSetCookieHeaders } from "@/app/api/_shared/cookies";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
};

type RegisterResponse = {
  id: string;
  email: string;
  displayName?: string | null;
  role: "Admin" | "Customer";
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterRequest;

    const backendResponse = await backendFetch("/api/auth/register", {
      method: "POST",
      headers: buildServerHeaders(request.headers, { "Content-Type": "application/json" }),
      body: JSON.stringify(body),
      requestId: request.headers.get("x-request-id") ?? undefined,
    });

    if (!backendResponse.ok) {
      throw await buildBackendHttpError(backendResponse);
    }

    const result = (await backendResponse.json()) as RegisterResponse;

    const response = NextResponse.json(
      {
        id: result.id,
        email: result.email,
        displayName: result.displayName ?? null,
        role: result.role,
      },
      { status: 200 },
    );

    appendSetCookieHeaders(backendResponse, response.headers);

    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
