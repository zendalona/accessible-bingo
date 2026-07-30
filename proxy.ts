// Next 16 renamed middleware to proxy. Two jobs, in order of importance:
//
//  1. Persist the Supabase token refresh. This is the only request path that can
//     write cookies, so it is a correctness requirement — see utils/supabase/proxy.ts.
//  2. Redirect unauthenticated traffic to the login form before a page renders.
//
// It is NOT the security boundary. Socket.IO handles /socket.io/* before Next
// ever sees the request, and a matcher is a routing rule, not a guarantee — so
// pages, actions and the socket handshake each verify for themselves.
import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/proxy";

/** Reachable without an account. */
const AUTH_ROUTES = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/confirm-email",
  "/reset-password",
]);

/** Rules and shortcuts are documentation — a shared link should just open. */
const PUBLIC_ROUTES = new Set(["/how-to-play"]);

export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isAuthRoute = AUTH_ROUTES.has(pathname);
  const isPublic =
    isAuthRoute || PUBLIC_ROUTES.has(pathname) || pathname.startsWith("/auth/");

  // A redirect is a fresh response, so it does not inherit the refreshed
  // cookies from `response`. Without this copy the refresh is thrown away and
  // the next request redirects again — an infinite loop.
  const redirectTo = (pathnameOrUrl: string, search = "") => {
    const url = request.nextUrl.clone();
    url.pathname = pathnameOrUrl;
    url.search = search;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    response.headers.forEach((value, name) => redirect.headers.set(name, value));
    return redirect;
  };

  if (!claims && !isPublic) {
    // Only the path, never the full URL — see lib/safePath.ts.
    return redirectTo("/login", `?next=${encodeURIComponent(pathname)}`);
  }

  // Signed in already? Skip the forms. /reset-password is the exception: the
  // recovery link signs you in and *then* needs the new-password form.
  if (claims && isAuthRoute && pathname !== "/reset-password") {
    return redirectTo("/");
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and the Socket.IO endpoint. Note that
    // Next runs proxy for /_next/data regardless of this pattern, by design.
    "/((?!_next/static|_next/image|socket\\.io|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
