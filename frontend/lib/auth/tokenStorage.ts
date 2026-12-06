import { ACCESS_TOKEN_COOKIE } from "./session";

const REFRESH_TOKEN_COOKIE = "cb_refresh_token";
const USER_INFO_KEY = "cb_user_info";

export function setAccessToken(token: string, maxAgeSeconds: number): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${Math.max(
    0,
    Math.floor(maxAgeSeconds)
  )}; SameSite=Lax${secure}`;
}

export function getAccessToken(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${ACCESS_TOKEN_COOKIE}=`;
  const entry = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

export function clearAccessToken(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${ACCESS_TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function setRefreshToken(token: string, maxAgeSeconds: number = 7 * 24 * 3600): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(REFRESH_TOKEN_COOKIE, token);
  } catch {
  }
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${REFRESH_TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${Math.max(
    0,
    Math.floor(maxAgeSeconds)
  )}; SameSite=Lax${secure}`;
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const fromStorage = localStorage.getItem(REFRESH_TOKEN_COOKIE);
    if (fromStorage) return fromStorage;
  } catch {
  }
  const prefix = `${REFRESH_TOKEN_COOKIE}=`;
  const entry = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

export function clearRefreshToken(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(REFRESH_TOKEN_COOKIE);
  } catch {
  }
  document.cookie = `${REFRESH_TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function setStoredUser<T = unknown>(user: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(USER_INFO_KEY, JSON.stringify(user));
  } catch {
  }
}

export function getStoredUser<T = unknown>(): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_INFO_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function clearStoredUser(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(USER_INFO_KEY);
  } catch {
  }
}

export function clearAllAuth(): void {
  clearAccessToken();
  clearRefreshToken();
  clearStoredUser();
}
