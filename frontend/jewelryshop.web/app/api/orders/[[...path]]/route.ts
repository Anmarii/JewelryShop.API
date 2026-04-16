import { NextRequest } from "next/server";

import { buildProxyPath, proxyToBackend } from "@/app/api/_shared/proxy";
import { rejectReservedCatchAllPath } from "@/app/api/_shared/routeOwnership";
type RouteContext = { params: Promise<{ path?: string[] }> };

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const reservedPathResponse = rejectReservedCatchAllPath(
    path?.[0],
    ["checkout", "checkout-prefill"],
    "Use dedicated route handler for checkout flow.",
  );
  if (reservedPathResponse) {
    return reservedPathResponse;
  }
  return proxyToBackend(request, buildProxyPath("/api/orders", path));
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
