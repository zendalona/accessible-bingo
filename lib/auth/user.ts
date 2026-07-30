// The security boundary for everything rendered or run on the server.
//
// proxy.ts redirects unauthenticated traffic, but a proxy matcher is a routing
// rule, not a guarantee — Next's own docs note that Server Functions are POSTs
// to the page that hosts them, so a matcher change can silently drop coverage.
// Every protected server component, action and route handler calls in here.
//
// Server-side only. Importing this from a client component fails the build,
// because it reaches next/headers through utils/supabase/server. server/ code
// cannot use it either (no request cookies there) — see server/auth.ts.
import { redirect } from "next/navigation";
import type { JwtPayload } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { usernameFromEmail } from "@/lib/username";
import { safePath } from "@/lib/safePath";

export interface AuthUser {
  /** auth.users.id — also the player id and the LiveKit identity. */
  id: string;
  email: string;
  /** From public.profiles, falling back to the email-derived form. */
  username: string;
}

/**
 * Claims are only trusted when the signature verified AND the token belongs to
 * a real signed-in user. Anonymous sign-ins carry the `authenticated` role too,
 * so `role` alone is not enough.
 */
export function isTrustworthy(
  claims: JwtPayload | null | undefined,
): claims is JwtPayload & { sub: string } {
  return (
    typeof claims?.sub === "string" &&
    claims.role === "authenticated" &&
    claims.is_anonymous !== true
  );
}

/**
 * The verified user, or null. Never uses getSession() — that returns whatever
 * is in the cookie without checking the signature.
 */
export async function getUser(): Promise<AuthUser | null> {
  const supabase = await createClient();

  // getClaims() returns a three-way result: claims, an error, or neither
  // (no session at all) — so branch on the claims, not on the error.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!isTrustworthy(claims)) return null;

  const email = typeof claims.email === "string" ? claims.email : "";

  // Usernames are unique, so a collision gets a numeric suffix the derived form
  // cannot know about — read the stored value. RLS limits this to your own row.
  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    id: claims.sub,
    email,
    // Fallback keeps the game playable if the signup trigger ever failed.
    username: profile?.username ?? usernameFromEmail(email),
  };
}

/**
 * Same, but sends unauthenticated visitors to the login form and brings them
 * back afterwards. Never wrap this in a try/catch — redirect() throws to
 * unwind, and catching it turns a redirect into a confusing error.
 */
export async function requireUser(next?: string): Promise<AuthUser> {
  const user = await getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safePath(next))}`);
  }
  return user;
}
