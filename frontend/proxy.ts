import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_TOKEN_COOKIE, getSessionFromToken, isAdminSession } from "@/lib/auth/session";

const LOGIN_PATH = "/admin/login";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = getSessionFromToken(request.cookies.get(ACCESS_TOKEN_COOKIE)?.value);
  const isAdmin = isAdminSession(session);

  if (pathname === LOGIN_PATH) {
    const rejected = request.nextUrl.searchParams.has("error");
    return isAdmin && !rejected ? NextResponse.redirect(new URL("/admin", request.url)) : NextResponse.next();
  }

  if (!isAdmin) {
    const loginUrl = new URL(LOGIN_PATH, request.url);
    loginUrl.searchParams.set("next", pathname + search);
    if (session) loginUrl.searchParams.set("error", "forbidden");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
