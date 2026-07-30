import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

// One instance per tab. The socket handshake asks for a fresh access token on
// every (re)connect attempt, so there is no reason to rebuild the client each
// time — and a single instance keeps one token-refresh timer, not several.
let client: SupabaseClient | null = null;

export function createClient(): SupabaseClient {
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  return client;
}
