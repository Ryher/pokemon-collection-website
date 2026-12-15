/** Paths reachable without login (Spec 4.7). Everything else redirects to /login. */
export const PUBLIC_PATHS = ["/login", "/passwort-vergessen", "/auth/callback", "/api/cron"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Only allow same-site relative targets after login (no open redirects). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  if (isPublicPath(next.split("?")[0])) return "/";
  return next;
}
