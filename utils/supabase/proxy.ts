import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { JwtPayload } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Refreshes the Supabase session and returns the verified claims.
 *
 * This is the only place in the app where a token refresh can actually be
 * persisted: Server Components cannot write cookies, and the Socket.IO
 * handshake has no response to write to. If the refresh is not stored here, the
 * browser keeps presenting a rotated-away refresh token and Supabase eventually
 * revokes the whole session — so proxy.ts is load-bearing, not a nicety.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Responses that set auth cookies must never be cached by a CDN or
        // reverse proxy, or one user's session token gets served to another.
        Object.entries(headers).forEach(([name, value]) =>
          response.headers.set(name, value),
        );
      },
    },
  });

  // Must run before the response is committed — a refresh that completes after
  // that point cannot be written to cookies and is silently lost.
  const { data } = await supabase.auth.getClaims();

  return { response, claims: (data?.claims ?? null) as JwtPayload | null };
}
