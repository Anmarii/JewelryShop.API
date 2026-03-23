import { NextRequest, NextResponse } from "next/server";

import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";
import { appendSetCookieHeaders } from "@/app/api/_shared/cookies";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

type AddCartItemRequest = {
  productVariantId: string;
  quantity: number;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AddCartItemRequest;

    const backendResponse = await backendFetch("/api/carts/current/items", {
      method: "POST",
      headers: buildServerHeaders(request.headers, { "Content-Type": "application/json" }),
      body: JSON.stringify(body),
      requestId: request.headers.get("x-request-id") ?? undefined,
    });

    if (!backendResponse.ok) {
      throw await buildBackendHttpError(backendResponse);
    }

    const cart = (await backendResponse.json()) as unknown;

    const response = NextResponse.json(cart, { status: 200 });
    appendSetCookieHeaders(backendResponse, response.headers);

    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
