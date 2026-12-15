import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/lib/auth/paths";
import { updateSession, withSessionCookies } from "@/lib/supabase/session";

/**
 * Everything behind login (Spec 4.7): refresh the session on every request and send
 * visitors without a session to /login (API routes get 401). Membership is checked
 * again in server code (lib/auth/member.ts) and enforced by RLS in the database.
 */
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (!userId && !isPublicPath(pathname)) {
    if (pathname.startsWith("/api/")) {
      return withSessionCookies(
        response,
        NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 }),
      );
    }
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", pathname + search);
    return withSessionCookies(response, NextResponse.redirect(login));
  }

  if (userId && pathname === "/login") {
    return withSessionCookies(response, NextResponse.redirect(new URL("/", request.url)));
  }

  return response;
}

export const config = {
  // Skip static files; everything else (pages and API routes) goes through the check.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?)$).*)",
  ],
};
