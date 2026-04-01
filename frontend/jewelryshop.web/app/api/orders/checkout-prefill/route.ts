import { NextRequest } from "next/server";

import { proxyToBackend } from "@/app/api/_shared/proxy";

export async function GET(request: NextRequest) {
  return proxyToBackend(request, "/api/orders/checkout-prefill");
}
