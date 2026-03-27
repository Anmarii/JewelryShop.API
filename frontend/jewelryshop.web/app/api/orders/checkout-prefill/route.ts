import { NextRequest, NextResponse } from "next/server";

import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";
import { appendSetCookieHeaders } from "@/app/api/_shared/cookies";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

export async function GET(request: NextRequest) {
  try {
    const backendResponse = await backendFetch("/api/orders/checkout-prefill", {
      method: "GET",
      headers: buildServerHeaders(request.headers),
      requestId: request.headers.get("x-request-id") ?? undefined,
    });

    if (backendResponse.status === 204) {
      const response = new NextResponse(null, { status: 204 });
      appendSetCookieHeaders(backendResponse, response.headers);
      return response;
    }

    if (!backendResponse.ok) {
      throw await buildBackendHttpError(backendResponse);
    }

    const result = (await backendResponse.json()) as unknown;
    const response = NextResponse.json(result, { status: 200 });
    appendSetCookieHeaders(backendResponse, response.headers);
    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}

