import "server-only";

function splitCombinedSetCookieHeader(value: string): string[] {
  const parts: string[] = [];
  let current = "";
  let inExpiresAttribute = false;

  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];
    const rest = value.slice(i).toLowerCase();

    if (!inExpiresAttribute && rest.startsWith("expires=")) {
      inExpiresAttribute = true;
    }

    if (char === ";" && inExpiresAttribute) {
      inExpiresAttribute = false;
    }

    if (char === "," && !inExpiresAttribute) {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        parts.push(trimmed);
      }
      current = "";
      continue;
    }

    current += char;
  }

  const final = current.trim();
  if (final.length > 0) {
    parts.push(final);
  }

  return parts;
}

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
    const values = splitCombinedSetCookieHeader(setCookie);
    for (const value of values) {
      target.append("set-cookie", value);
    }
  }
}
