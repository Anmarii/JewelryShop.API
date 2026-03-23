import { NextRequest, NextResponse } from "next/server";

import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";
import { appendSetCookieHeaders } from "@/app/api/_shared/cookies";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

export async function POST(request: NextRequest) {
  try {
    const backendResponse = await backendFetch("/api/carts/forget", {
      method: "POST",
      headers: buildServerHeaders(request.headers),
      requestId: request.headers.get("x-request-id") ?? undefined,
    });

    if (!backendResponse.ok) {
      throw await buildBackendHttpError(backendResponse);
    }

    const response = new NextResponse(null, { status: 204 });
    appendSetCookieHeaders(backendResponse, response.headers);

    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
