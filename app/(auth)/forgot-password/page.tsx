import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset your password · Accessible Bingo",
};

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; email?: string }>;
}) {
  const { sent, email } = await searchParams;

  if (sent) {
    return (
      <AuthCard
        title="Check your email"
        intro={
          <>
            If an account exists for <strong>{email}</strong>, a reset link is on its way.
            The link works once and expires after an hour.
          </>
        }
        footer={
          <p className="m-0">
            <Link href="/login">Back to sign in</Link>
          </p>
        }
      >
        {/* Announced on arrival — the heading alone does not confirm the send. */}
        <p role="status" className="text-base font-bold text-success m-0">
          Reset link sent.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      intro="Enter your email address and we will send you a link to set a new password."
      footer={
        <p className="m-0">
          <Link href="/login">Back to sign in</Link>
        </p>
      }
    >
      <ForgotPasswordForm email={email} />
    </AuthCard>
  );
}
