import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { ResendConfirmationForm } from "@/components/auth/ResendConfirmationForm";

export const metadata: Metadata = {
  title: "Confirm your email · Accessible Bingo",
};

export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; unconfirmed?: string; resent?: string }>;
}) {
  const { email, unconfirmed, resent } = await searchParams;

  return (
    <AuthCard
      title={unconfirmed ? "Confirm your email first" : "Check your email"}
      intro={
        unconfirmed
          ? "That account exists but the email address has not been confirmed yet. Open the link we sent you, then sign in."
          : "We have sent you a link. Open it to confirm your address, then you can sign in and play."
      }
      footer={
        <p className="m-0">
          <Link href="/login">Back to sign in</Link>
        </p>
      }
    >
      {/* role="status" so arriving here is announced, since the page is the
          only confirmation that the signup worked. */}
      <p role="status" className="text-base font-bold text-success m-0">
        {resent
          ? "Confirmation link sent again."
          : email
            ? `Confirmation link sent to ${email}.`
            : "Confirmation link sent."}
      </p>
      <div className="flex flex-col gap-2">
        <h2 className="text-base font-extrabold m-0">Nothing arrived?</h2>
        <p className="text-sm text-ink-soft m-0">
          Check your spam folder first. Open the link on this device if you can — it is
          the most reliable way.
        </p>
      </div>
      <ResendConfirmationForm email={email} />
    </AuthCard>
  );
}
