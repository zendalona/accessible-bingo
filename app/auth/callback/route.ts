import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { safePath } from "@/lib/safePath";

/**
 * Where confirmation and password-recovery links land. Handles both shapes
 * Supabase can send, so it works with the default email templates and with the
 * more robust ones:
 *
 *  - `?token_hash=…&type=…` — verified with verifyOtp. Device-independent, so it
 *    survives the link being opened on a phone or inside a mail app's in-app
 *    browser. This is the shape to prefer; see the README for the two template
 *    changes that produce it.
 *
 *  - `?code=…` — the PKCE default, exchanged for a session. Needs the
 *    code-verifier cookie, so it only works in the browser that started the
 *    flow. Kept as the zero-configuration fallback.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  // Comes from a URL, so it cannot be trusted as a redirect target.
  const next = safePath(searchParams.get("next"));

  const supabase = await createClient();

  const result =
    tokenHash && type
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : code
        ? await supabase.auth.exchangeCodeForSession(code)
        : { error: { message: "missing token" } };

  if (result.error) {
    return NextResponse.redirect(new URL("/login?error=link_invalid", request.url));
  }

  return NextResponse.redirect(new URL(next, request.url));
}
