import "server-only";

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

const ACCESS_TOKEN_COOKIE = process.env.AUTH_COOKIE_NAME?.trim() || "auth_token";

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
  response.cookies.set(ACCESS_TOKEN_COOKIE, token, getCookieOptions());
}

export function clearAccessTokenCookie(response: NextResponse) {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    ...getCookieOptions(),
    maxAge: 0,
    expires: new Date(0),
  });
}

export async function getAccessTokenFromCookie() {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
}

function parseCookieValue(rawSetCookie: string): string | null {
  const pattern = new RegExp(`${ACCESS_TOKEN_COOKIE}=([^;]+)`);
  const match = rawSetCookie.match(pattern);
  return match?.[1] ?? null;
}

export function getAccessTokenFromBackendSetCookie(response: Response): string | null {
  const setCookieHeader = response.headers.get("set-cookie");
  if (!setCookieHeader) return null;
  return parseCookieValue(setCookieHeader);
}
