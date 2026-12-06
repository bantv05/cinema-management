import "server-only";
import { cookies } from "next/headers";
import type { ApiResponse } from "@/lib/apiClient";
import type { AuthUser } from "@/services/authApi";
import { ACCESS_TOKEN_COOKIE } from "./session";

function getServerApiBaseUrl(): string {
  const publicUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
  const base = /^https?:\/\//.test(publicUrl) ? publicUrl : (process.env.BACKEND_URL ?? "http://localhost:8080");
  return base.replace(/\/+$/, "");
}

export type CurrentUserResult =
  | { status: "ok"; user: AuthUser }
  | { status: "unauthenticated" }
  | { status: "unavailable" };

export async function getCurrentUser(): Promise<CurrentUserResult> {
  const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return { status: "unauthenticated" };

  try {
    const res = await fetch(`${getServerApiBaseUrl()}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) return { status: "unauthenticated" };
    if (!res.ok) return { status: "unavailable" };

    const body = (await res.json()) as ApiResponse<AuthUser>;
    return body.success && body.data ? { status: "ok", user: body.data } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
