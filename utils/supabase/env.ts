// Supabase connection details. Only the publishable key is ever used — there is
// no service-role key in this project, so every query runs as the signed-in user
// and RLS applies. Next inlines NEXT_PUBLIC_* at build time for app/ and lib/
// code, which is why reading these at module scope is safe here.
//
// server/ code is different: it runs through tsx and is imported before Next's
// loadEnvConfig populates process.env, so it must read the environment lazily.
// See server/auth.ts — it deliberately does not import this module.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
      "Copy .env.example to .env.local and fill in your Supabase project details.",
  );
}

export const SUPABASE_URL = url;
export const SUPABASE_PUBLISHABLE_KEY = key;
