import "server-only";

export function appendSetCookieHeaders(source: Response, target: Headers) {
  const setCookieFromNode = (source.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];

  if (setCookieFromNode.length > 0) {
    for (const value of setCookieFromNode) {
      target.append("set-cookie", value);
    }
    return;
  }

  const setCookie = source.headers.get("set-cookie");
  if (setCookie) {
    target.append("set-cookie", setCookie);
  }
}
