import "server-only";

import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/server/auth/cookieName";

export const ACCESS_TOKEN_COOKIE = AUTH_COOKIE_NAME;

function isProduction() {
  return process.env.NODE_ENV === "production";
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60,
  };
}

export function readAccessTokenFromRequest(request: NextRequest): string | null {
  return request.cookies.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
}

export async function readAccessTokenFromServerCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
}

export function setAccessTokenCookie(response: NextResponse, accessToken: string): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, getAuthCookieOptions());
}

export function clearAccessTokenCookie(response: NextResponse): void {
  response.cookies.delete(ACCESS_TOKEN_COOKIE);
}
