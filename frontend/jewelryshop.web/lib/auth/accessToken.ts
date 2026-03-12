const ACCESS_TOKEN_KEY = "auth_access_token";
const AUTH_CHANGED_EVENT = "auth-token-changed";

function emitAuthChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
}

export function saveAccessToken(accessToken?: string) {
  if (typeof window === "undefined") return;
  if (!accessToken) {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    emitAuthChanged();
    return;
  }

  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  emitAuthChanged();
}

export function clearAccessToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  emitAuthChanged();
}

export function getAccessToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getAuthChangedEventName() {
  return AUTH_CHANGED_EVENT;
}