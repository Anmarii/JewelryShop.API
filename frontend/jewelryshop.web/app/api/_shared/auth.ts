import "server-only";

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

import { AUTH_COOKIE_NAME } from "@/lib/server/auth/cookieName";

function isProduction() {
  return process.env.NODE_ENV === "production";
}
function getCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}

export function setAccessTokenCookie(response: NextResponse, token: string) {
  response.cookies.set(AUTH_COOKIE_NAME, token, getCookieOptions());
}

export function clearAccessTokenCookie(response: NextResponse) {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    ...getCookieOptions(),
    maxAge: 0,
    expires: new Date(0),
  });
}


export async function getAccessTokenFromCookie() {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
}

