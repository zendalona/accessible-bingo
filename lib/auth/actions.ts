"use server";

// Every auth mutation runs here rather than in the browser: tokens are set as
// cookies by the server and never handled by page JS, and the forms keep working
// with JavaScript disabled.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { safePath } from "@/lib/safePath";
import {
  MIN_PASSWORD_LENGTH,
  type AuthField,
  type AuthState,
} from "@/lib/auth/state";

const fail = (prev: AuthState, error: string, field: AuthField = null): AuthState => ({
  error,
  field,
  nonce: prev.nonce + 1,
});

/**
 * Origin for the links in confirmation and recovery emails. Derived from the
 * request so `PORT=4000 pnpm dev` still produces working links; override with
 * NEXT_PUBLIC_SITE_URL in production, behind a proxy, or anywhere the host
 * header is not the public address.
 *
 * Whatever this resolves to must be in the Supabase redirect allow-list, or the
 * link silently falls back to the project's Site URL.
 */
async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

function readEmail(formData: FormData): string {
  return String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
}

export async function signUpAction(
  prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");

  if (!email) return fail(prev, "Enter your email address.", "email");
  if (password.length < MIN_PASSWORD_LENGTH) {
    return fail(prev, `Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`, "password");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/` },
  });

  if (error) {
    if (error.code === "weak_password") {
      return fail(prev, "That password is too easy to guess. Try a longer one.", "password");
    }
    if (error.code === "over_email_send_rate_limit") {
      return fail(prev, "Too many emails just now. Wait a minute and try again.", "email");
    }
    if (error.code === "email_address_invalid") {
      return fail(prev, "That does not look like a valid email address.", "email");
    }
    return fail(prev, "Could not create the account. Please try again.");
  }

  // No session is created while email confirmation is required, so signing in
  // is impossible until the link is clicked. Note we always land here, even for
  // an address that already exists — Supabase deliberately does not say, and
  // reporting it would let anyone test which addresses have accounts.
  redirect(`/confirm-email?email=${encodeURIComponent(email)}`);
}

export async function signInAction(
  prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");
  const next = safePath(formData.get("next"));

  if (!email) return fail(prev, "Enter your email address.", "email");
  if (!password) return fail(prev, "Enter your password.", "password");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      redirect(`/confirm-email?email=${encodeURIComponent(email)}&unconfirmed=1`);
    }
    if (error.code === "over_request_rate_limit") {
      return fail(prev, "Too many attempts just now. Wait a minute and try again.");
    }
    // One message for a wrong password and for an address with no account:
    // distinguishing them would reveal which addresses are registered.
    return fail(prev, "Email or password is incorrect.", "password");
  }

  redirect(next);
}

export async function requestPasswordResetAction(
  prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = readEmail(formData);
  if (!email) return fail(prev, "Enter your email address.", "email");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
  });

  if (error?.code === "over_email_send_rate_limit") {
    return fail(prev, "Too many emails just now. Wait a minute and try again.", "email");
  }

  // Report success either way — saying "no such account" would leak who has one.
  redirect(`/forgot-password?sent=1&email=${encodeURIComponent(email)}`);
}

export async function updatePasswordAction(
  prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < MIN_PASSWORD_LENGTH) {
    return fail(prev, `Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`, "password");
  }
  if (password !== confirm) {
    return fail(prev, "The two passwords do not match.", "confirm");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    if (error.code === "same_password") {
      return fail(prev, "Choose a password you have not used here before.", "password");
    }
    if (error.code === "weak_password") {
      return fail(prev, "That password is too easy to guess. Try a longer one.", "password");
    }
    // Most often the recovery link expired, so the session needed here is gone.
    return fail(
      prev,
      "Could not change the password. The reset link may have expired — request a new one.",
    );
  }

  redirect("/?password-changed=1");
}

export async function resendConfirmationAction(
  prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = readEmail(formData);
  if (!email) return fail(prev, "Enter your email address.", "email");

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/` },
  });

  if (error?.code === "over_email_send_rate_limit") {
    return fail(prev, "Too many emails just now. Wait a minute and try again.", "email");
  }

  redirect(`/confirm-email?email=${encodeURIComponent(email)}&resent=1`);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
