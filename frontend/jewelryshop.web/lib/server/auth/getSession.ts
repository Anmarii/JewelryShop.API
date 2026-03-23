import "server-only";

import type { NextRequest } from "next/server";

import { readAccessTokenFromRequest, readAccessTokenFromServerCookies } from "@/lib/server/auth/authCookies";

export type ServerSession = {
  isAuthenticated: boolean;
  accessToken: string | null;
};

export function getSessionFromRequest(request: NextRequest): ServerSession {
  const accessToken = readAccessTokenFromRequest(request);

  return {
    isAuthenticated: Boolean(accessToken),
    accessToken,
  };
}

export async function getServerSession(): Promise<ServerSession> {
  const accessToken = await readAccessTokenFromServerCookies();

  return {
    isAuthenticated: Boolean(accessToken),
    accessToken,
  };
}
