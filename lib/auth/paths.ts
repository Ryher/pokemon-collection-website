/** Paths reachable without login (Spec 4.7). Everything else redirects to /login. */
export const PUBLIC_PATHS = ["/login", "/passwort-vergessen", "/auth/callback", "/api/cron"];

/** Local development only (`next dev`): the styleguide with fixture data, for visual checks. */
const DEV_ONLY_PUBLIC_PATHS = ["/styleguide"];

export function isPublicPath(
  pathname: string,
  dev = process.env.NODE_ENV === "development",
): boolean {
  const paths = dev ? [...PUBLIC_PATHS, ...DEV_ONLY_PUBLIC_PATHS] : PUBLIC_PATHS;
  return paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Only allow same-site relative targets after login (no open redirects). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return "/";
  // Resolve like a browser does: it drops tabs/newlines and treats "\\" as "/", so a plain
  // startsWith("//") check would miss "/<tab>/evil.example".
  const base = "http://internal.invalid";
  let url: URL;
  try {
    url = new URL(next, base);
  } catch {
    return "/";
  }
  if (url.origin !== base || url.pathname.startsWith("//") || isPublicPath(url.pathname))
    return "/";
  return url.pathname + url.search;
}
