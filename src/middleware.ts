import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC = [
  "/login",
  "/register",
  "/s/",
  "/embed/",
  "/api/auth/login",
  "/api/auth/register",
  "/api/share/",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Always allow static / public share / auth endpoints
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    PUBLIC.some((p) => pathname === p || pathname.startsWith(p))
  ) {
    return NextResponse.next();
  }

  // API v1 uses Bearer tokens — let route handlers auth
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const session = req.cookies.get("notepad_session");
  if (!session && (pathname.startsWith("/dashboard") || pathname.startsWith("/board"))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
