import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// /join: a join link shows who invites you before you log in (the page checks the session itself).
const PUBLIC = ["/login", "/register", "/forgot-password", "/reset-password", "/check-email", "/join"];

/**
 * Quick check: no session cookie → go to the login page.
 * This is only a first filter. Every page also checks the session itself
 * on the server (lib/session.ts) before it loads any family data.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
