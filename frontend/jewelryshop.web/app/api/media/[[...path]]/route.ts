import { NextRequest, NextResponse } from "next/server";

import { proxyToBackend } from "@/app/api/_shared/proxy";

type RouteContext = { params: Promise<{ path?: string[] }> };

function buildMediaBackendPath(path?: string[]) {
  if (!path || path.length === 0) {
    return null;
  }

  return `/${path.join("/")}`;
}

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const backendPath = buildMediaBackendPath(path);

  if (!backendPath) {
    return NextResponse.json(
      {
        message: "Missing media path.",
      },
      { status: 400 },
    );
  }

  return proxyToBackend(request, backendPath);
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function HEAD(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}
