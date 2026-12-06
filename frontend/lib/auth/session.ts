export const ACCESS_TOKEN_COOKIE = "cb_access_token";

export type UserRole = "CUSTOMER" | "STAFF" | "ADMIN";

export interface Session {
  userId: string;
  email: string;
  role: UserRole;
  expiresAt: number;
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function isUserRole(value: unknown): value is UserRole {
  return value === "CUSTOMER" || value === "STAFF" || value === "ADMIN";
}

export function getSessionFromToken(token: string | undefined | null): Session | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const payload: unknown = JSON.parse(decodeBase64Url(parts[1]));
    if (typeof payload !== "object" || payload === null) return null;

    const { sub, email, role, exp } = payload as Record<string, unknown>;
    if (typeof sub !== "string" || typeof exp !== "number" || !isUserRole(role)) return null;
    if (exp * 1000 <= Date.now()) return null;

    return { userId: sub, email: typeof email === "string" ? email : "", role, expiresAt: exp };
  } catch {
    return null;
  }
}

export function isAdminSession(session: Session | null): session is Session {
  return session?.role === "ADMIN";
}

export function getSafeAdminRedirect(next: string | undefined | null): string {
  if (!next || !next.startsWith("/admin") || next.startsWith("//") || next.startsWith("/admin/login")) {
    return "/admin";
  }
  return next;
}
