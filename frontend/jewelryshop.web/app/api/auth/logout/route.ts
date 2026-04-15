import { NextRequest, NextResponse } from "next/server";

import { clearAccessTokenCookie } from "@/app/api/_shared/auth";
import { appendSetCookieHeaders } from "@/app/api/_shared/cookies";
import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";

function clearCartCookies (request: NextRequest, response: NextResponse) {
  const names = new Set(["cart_id"]);

  for (const cookie of request.cookies.getAll()){
    if(cookie.name.startsWith("cart_id")){
      names.add(cookie.name);
    }
  }

  const secure = process.env.NODE_ENV === "production";
  for (const name of names) {
    response.cookies.set(name, "", {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure,
      maxAge: 0,
      expires: new Date(0),
    });
  }
}

export async function POST(request: NextRequest) {
  let backendResponse: Response | null = null;

  try {
    backendResponse = await backendFetch("/api/auth/logout", {
      method: "POST",
      headers: buildServerHeaders(request.headers),
      requestId: request.headers.get("x-request-id") ?? undefined,
    });
  } catch {
    // Logout endpoint should be best-effort for backend side effects.
  }

  const response = NextResponse.json({ success: true }, { status: 200 });
  if (backendResponse){
    appendSetCookieHeaders(backendResponse, response.headers);
  }
  clearAccessTokenCookie(response);
  clearCartCookies(request, response);
  return response;
}

