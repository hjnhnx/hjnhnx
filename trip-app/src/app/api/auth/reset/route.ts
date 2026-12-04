import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Clears a cookie whose JWT is still valid but whose user no longer is
 * (deleted, password changed elsewhere...). Server Components cannot delete
 * cookies, so requireUser() redirects here instead of straight to /login,
 * which the proxy would otherwise bounce back while the stale cookie exists.
 */
export function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
