import { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { buildProxyPath, proxyToBackend } from "@/app/api/_shared/proxy";

type RouteContext = { params: Promise<{ path?: string[] }> };

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  if (path?.[0] === "checkout" || path?.[0] === "checkout-prefill") {
    return NextResponse.json(
      {
        message: "Use dedicated route handler for checkout flow.",
      },
      { status: 404 },
    );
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
