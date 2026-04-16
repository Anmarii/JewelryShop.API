import { NextRequest } from "next/server";

import { buildProxyPath, proxyToBackend } from "@/app/api/_shared/proxy";
import { rejectReservedCatchAllPath } from "@/app/api/_shared/routeOwnership";
type RouteContext = { params: Promise<{ path?: string[] }> };

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const reservedPathResponse = rejectReservedCatchAllPath(
    path?.[0],
    ["start"],
    "Use dedicated route handler for payment start.",
  );
  if (reservedPathResponse) {
    return reservedPathResponse;
  }
  return proxyToBackend(request, buildProxyPath("/api/payments", path));
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}
