// `?next=` params come from the URL bar, so they are attacker-controlled.

const DEFAULT = "/";

/**
 * Reduces a redirect target to a same-origin path, or "/" if it is anything
 * else. Rejects "//evil.com" (protocol-relative) and "https://evil.com" —
 * both of which NextResponse.redirect / redirect() would happily follow
 * off-site.
 */
export function safePath(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) {
    return DEFAULT;
  }
  // Backslashes are normalised to slashes by some browsers, so "/\evil.com"
  // is another protocol-relative form.
  if (next.startsWith("/\\")) return DEFAULT;
  return next;
}
