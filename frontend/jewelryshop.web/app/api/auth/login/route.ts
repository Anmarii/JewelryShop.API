import { NextResponse } from "next/server";

import { getAccessTokenFromBackendSetCookie, setAccessTokenCookie } from "@/app/api/_shared/auth";
import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

type LoginRequest = {
  email: string;
  password: string;
  rememberMe?: boolean;
};

type BackendLoginResponse = {
  accessToken?: string;
  id: string;
  email: string;
  displayName?: string | null;
  role: "Admin" | "Customer";
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LoginRequest;

    const backendResponse = await backendFetch("/api/auth/login", {
      method: "POST",
      headers: buildServerHeaders(request.headers, { "Content-Type": "application/json" }),
      body: JSON.stringify(body),
      requestId: request.headers.get("x-request-id") ?? undefined,
    });

    if (!backendResponse.ok) {
      throw await buildBackendHttpError(backendResponse);
    }

    const result = (await backendResponse.json()) as BackendLoginResponse;

    const accessToken = result.accessToken ?? getAccessTokenFromBackendSetCookie(backendResponse);
    const response = NextResponse.json(
      {
        id: result.id,
        email: result.email,
        displayName: result.displayName ?? null,
        role: result.role,
      },
      { status: 200 },
    );
    if (accessToken) {
      setAccessTokenCookie(response, accessToken);
    }

    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
