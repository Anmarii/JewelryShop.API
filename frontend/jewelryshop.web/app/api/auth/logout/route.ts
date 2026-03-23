import { NextResponse } from "next/server";

import { clearAccessTokenCookie } from "@/app/api/_shared/auth";
import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";

export async function POST(request: Request) {
  try {
    await backendFetch("/api/auth/logout", {
      method: "POST",
      headers: buildServerHeaders(request.headers),
      requestId: request.headers.get("x-request-id") ?? undefined,
    });
  } catch {
    // Logout endpoint should be best-effort for backend side effects.
  }

  const response = NextResponse.json({ success: true }, { status: 200 });
  clearAccessTokenCookie(response);
  return response;
}

