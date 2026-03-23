import { NextRequest, NextResponse } from "next/server";

import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";
import { appendSetCookieHeaders } from "@/app/api/_shared/cookies";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

type UpdateCartItemQuantityRequest = {
  quantity: number;
};

type RouteContext = {
  params: Promise<{ variantId: string }>;
};

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { variantId } = await context.params;
    const body = (await request.json()) as UpdateCartItemQuantityRequest;

    const backendResponse = await backendFetch(`/api/carts/current/items/${variantId}`, {
      method: "PUT",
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

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { variantId } = await context.params;

    const backendResponse = await backendFetch(`/api/carts/current/items/${variantId}`, {
      method: "DELETE",
      headers: buildServerHeaders(request.headers),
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
