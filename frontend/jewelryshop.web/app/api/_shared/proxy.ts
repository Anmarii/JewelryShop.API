import "server-only";

import { NextRequest, NextResponse } from "next/server";

import { backendFetch, buildServerHeaders } from "@/app/api/_shared/backendClient";
import { appendSetCookieHeaders } from "@/app/api/_shared/cookies";
import { buildBackendHttpError, toErrorResponse } from "@/app/api/_shared/errors";

function shouldReadBody(method: string) {
  return method !== "GET" && method !== "HEAD";
}

async function toNextResponse(source: Response): Promise<NextResponse> {
  const bodyText = await source.text();
  const headers = new Headers();

  const contentType = source.headers.get("content-type");
  if (contentType) {
    headers.set("content-type", contentType);
  }

  const location = source.headers.get("location");
  if (location) {
    headers.set("location", location);
  }

  appendSetCookieHeaders(source, headers);

  return new NextResponse(bodyText || null, {
    status: source.status,
    headers,
  });
}

export async function proxyToBackend(request: NextRequest, backendPath: string): Promise<NextResponse> {
  try {
    const search = request.nextUrl.search;
    const requestBody = shouldReadBody(request.method) ? await request.text() : undefined;
 
    console.log("=== proxyToBackend ===");
    console.log("backendPath:", backendPath);
    console.log("method:", request.method);
    console.log("incoming cookie:", request.headers.get("cookie"));
    console.log("incoming content-type:", request.headers.get("content-type"));
    console.log("incoming body:", requestBody);
    
    
    const originalContentType = request.headers.get("content-type");

    const backendResponse = await backendFetch(`${backendPath}${search}`, {

      method: request.method,
      headers: buildServerHeaders(
        request.headers,
        requestBody
          ? { "Content-Type": originalContentType ?? "application/json" }
          : undefined
      ),

      
      body: requestBody,
      requestId: request.headers.get("x-request-id") ?? undefined,
    });
console.log("=== BACKEND RESPONSE ===");
console.log("backendPath:", backendPath);
console.log("backend status:", backendResponse.status);
console.log("backend set-cookie:", backendResponse.headers.get("set-cookie"));
    if (!backendResponse.ok) {
  const errorText = await backendResponse.clone().text().catch(() => "");
  console.log("backend error body:", errorText);
  throw await buildBackendHttpError(backendResponse);
}

    return await toNextResponse(backendResponse);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export function buildProxyPath(basePath: string, pathSegments?: string[]) {
  const suffix = pathSegments && pathSegments.length > 0 ? `/${pathSegments.join("/")}` : "";
  return `${basePath}${suffix}`;
}
