import { NextRequest } from "next/server";

import { proxyToBackend } from "@/app/api/_shared/proxy";

export async function POST(request: NextRequest) {
  return proxyToBackend(request, "/api/orders/checkout");
}
