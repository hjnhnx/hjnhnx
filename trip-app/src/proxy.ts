import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

// Optimistic routing only. Real authorization happens in lib/auth (requireUser/requireAdmin).
const NEEDS_LOGIN = ["/members", "/profile", "/admin", "/onboarding", "/tours/new", "/pending", "/places/new"];
const GUEST_ONLY = ["/login", "/register"];

const matches = (path: string, list: string[]) =>
  list.some((p) => path === p || path.startsWith(p + "/"));

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const to = (p: string) => NextResponse.redirect(new URL(p, req.url));

  if (!session) {
    if (matches(path, NEEDS_LOGIN)) {
      const url = new URL("/login", req.url);
      url.searchParams.set("next", path);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (session.fl && path !== "/onboarding") return to("/onboarding");
  if (!session.fl && path === "/onboarding") return to("/");
  if (matches(path, GUEST_ONLY)) return to("/");
  // No role check here: the cookie's role is a snapshot from login and goes stale when an
  // admin promotes/demotes someone. /admin pages call requireAdmin(), which reads the sheet.
  return NextResponse.next();
}

export const config = {
  // Skip API routes, Next internals and files with an extension (images, svg, ...).
  matcher: ["/((?!api|_next/static|_next/image|.*\\.[\\w]+$).*)"],
};
