import { NextRequest, NextResponse } from "next/server";

import { backendFetch, buildServerHeaders } from "@/lib/server/backend/backendClient";
import { buildBackendHttpError, toErrorResponse } from "@/lib/server/backend/backendErrors";

const HEALTHCHECK_PATH = "/api/products?page=1&pageSize=1";

export async function GET(request: NextRequest) {
  try {
    const backendResponse = await backendFetch(HEALTHCHECK_PATH, {
      method: "GET",
      requestId: request.headers.get("x-request-id") ?? undefined,
      headers: buildServerHeaders(request.headers),
    });

    if (!backendResponse.ok) {
      throw await buildBackendHttpError(backendResponse);
    }

    const response = NextResponse.json(
      {
        ok: true,
        backendStatus: backendResponse.status,
      },
      { status: 200 },
    );

    const backendRequestId = backendResponse.headers.get("x-request-id");
    if (backendRequestId) {
      response.headers.set("x-request-id", backendRequestId);
    }

    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
