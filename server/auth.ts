// Socket handshake authentication.
//
// Why an explicit access token rather than the handshake cookies:
// getClaims() with no argument calls getSession() first, which REFRESHES an
// expiring token. A refresh rotates the refresh token server-side, and a
// handshake has no HTTP response to write the new cookies to — so the browser
// would keep presenting a rotated-away token until Supabase revoked the whole
// session and signed the player out mid-game. Passing the token explicitly
// makes getClaims() verify and nothing else: no refresh, no rotation, no write.
//
// This is not a client-supplied identity. The token is a JWT verified against
// the project's JWKS (or against the Auth server for symmetric signing keys),
// and getClaims() rejects it once expired. Forging one needs the signing key.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { usernameFromEmail } from "../lib/username";
import { ValidationError, validateName } from "./validators";

export interface SocketIdentity {
  /** auth.users.id — the player id, the reconnection key and the LiveKit identity. */
  userId: string;
  username: string;
  /** Token expiry in ms, so the socket can be dropped when the session ends. */
  expiresAtMs: number;
}

interface SupabaseEnv {
  url: string;
  key: string;
}

let env: SupabaseEnv | null = null;

/**
 * Read lazily: server/index.ts imports this module (through ./socket) before
 * app.prepare() has run Next's loadEnvConfig, so at module scope the
 * environment is still empty. Same constraint as loadLiveKitConfig().
 */
function config(): SupabaseEnv {
  if (!env) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    if (!url || !key) {
      throw new Error(
        "[auth] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are " +
          "not set — nobody can sign in. See .env.example.",
      );
    }
    env = { url, key };
  }
  return env;
}

/**
 * A client scoped to one handshake, acting as the token's owner so RLS lets it
 * read that user's own profile row. Cheap to build, and the JWKS cache is a
 * module global keyed by project, so every handshake shares one key fetch.
 */
function clientFor(accessToken: string): SupabaseClient {
  const { url, key } = config();
  return createClient(url, key, {
    // Verification only — this client must never hold or refresh a session.
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

const unauthorized = (message: string) => new ValidationError("unauthorized", message);

/** A stored username that fails validation must not brick the connection. */
function safeUsername(stored: unknown, email: string): string {
  if (typeof stored === "string") {
    try {
      return validateName(stored);
    } catch {
      // Fall through to the derived form.
    }
  }
  return validateName(usernameFromEmail(email));
}

/**
 * Verifies a handshake access token and resolves the player's identity.
 * Throws ValidationError("unauthorized", …) for anything that does not check
 * out — the message reaches the player, so it has to be plain English.
 */
export async function authenticateSocket(accessToken: unknown): Promise<SocketIdentity> {
  if (typeof accessToken !== "string" || accessToken.length === 0) {
    throw unauthorized("Please sign in to play.");
  }

  const supabase = clientFor(accessToken);
  const { data } = await supabase.auth.getClaims(accessToken);
  const claims = data?.claims;

  // Three-way result — claims, an error, or neither. Only the claims matter.
  if (typeof claims?.sub !== "string") {
    throw unauthorized("Your session has expired. Please sign in again.");
  }
  // Anonymous sign-ins also carry the `authenticated` role, so check both.
  if (claims.role !== "authenticated" || claims.is_anonymous === true) {
    throw unauthorized("Please sign in with an email address to play.");
  }

  const email = typeof claims.email === "string" ? claims.email : "";

  // The stored username may carry a collision suffix that the derived form
  // cannot know about, so prefer it. A missing row (trigger never ran) falls
  // back to the derived name rather than refusing to let the player in.
  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    userId: claims.sub,
    username: safeUsername(profile?.username, email),
    expiresAtMs: typeof claims.exp === "number" ? claims.exp * 1000 : 0,
  };
}
