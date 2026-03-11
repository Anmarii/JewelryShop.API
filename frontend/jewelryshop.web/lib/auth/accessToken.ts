const ACCESS_TOKEN_KEY = "auth_access_token";

export function saveAccessToken(accessToken?: string) {
  if (typeof window === "undefined") return;
 if (!accessToken) {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY)
  return;}
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
}

export function clearAccessToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function getAccessToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}