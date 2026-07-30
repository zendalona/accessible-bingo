// Display names are derived from the signup email — there is no username field
// to fill in, and nothing a client sends is ever trusted as a name.
//
// Pure and dependency-free so both the browser and server/ can import it.

/** Longest name the game will show. Player cards are laid out for this. */
export const MAX_USERNAME_LENGTH = 24;

const FALLBACK = "player";

/**
 * "john.doe@gmail.com" → "john.doe"
 *
 * Mirrors the public.username_from_email() SQL function in
 * supabase/migrations — change both together, or a stored username and a
 * derived fallback can disagree.
 */
export function usernameFromEmail(email: string): string {
  const local = String(email ?? "")
    .split("@")[0]
    .toLowerCase()
    // Anything outside this set would be read out unpredictably by a screen
    // reader and cannot appear in a room snapshot.
    .replace(/[^a-z0-9._-]/g, "")
    // Leading or trailing separators read as stray punctuation.
    .replace(/^[._-]+|[._-]+$/g, "");

  return local ? local.slice(0, MAX_USERNAME_LENGTH) : FALLBACK;
}
