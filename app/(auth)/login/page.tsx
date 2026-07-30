import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { safePath } from "@/lib/safePath";

export const metadata: Metadata = {
  title: "Sign in · Accessible Bingo",
  description: "Sign in to play bingo with live voice.",
};

const ARRIVAL_ERRORS: Record<string, string> = {
  link_invalid: "That link has expired or has already been used. Request a new one below.",
  // Set by the game when the socket handshake is refused, so the reason survives
  // the redirect instead of being announced on a page that is being torn down.
  session_expired: "Your session ended, so the game signed you out. Sign in to carry on.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safePath(params.next);
  const arrivalError = params.error ? ARRIVAL_ERRORS[params.error] : undefined;

  return (
    <AuthCard
      title="Sign in"
      intro="You need an account to play — rooms are private to the people in them."
      footer={
        <>
          <p className="m-0">
            No account yet? <Link href="/signup">Create one</Link>
          </p>
          <p className="m-0">
            <Link href="/forgot-password">Forgotten your password?</Link>
          </p>
        </>
      }
    >
      {/* Arriving from a dead link or an expired session. role="alert" so it is
          announced on load, not silently rendered above the form. */}
      {arrivalError && (
        <p role="alert" className="text-base font-bold text-danger m-0">
          {arrivalError}
        </p>
      )}
      <LoginForm next={next} />
    </AuthCard>
  );
}
