import { NextRequest, NextResponse } from "next/server";

import { backendFetchAsUser } from "@/lib/server/auth/backendAuth";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

type MeResponse = {
  id: string;
  email: string;
  displayName?: string | null;
  role: "Admin" | "Customer";
  customerNumber?: string | null;
};

export async function GET(request: NextRequest) {
  try {
    const backendResponse = await backendFetchAsUser(request, "/api/auth/me", {
      method: "GET",
      requestId: request.headers.get("x-request-id") ?? undefined,
    });

    if (!backendResponse.ok) {
      throw await buildBackendHttpError(backendResponse);
    }

    const me = (await backendResponse.json()) as MeResponse;

    return NextResponse.json(me, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
