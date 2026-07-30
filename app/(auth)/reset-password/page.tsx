import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { getUser } from "@/lib/auth/user";

export const metadata: Metadata = {
  title: "Set a new password · Accessible Bingo",
};

export default async function ResetPasswordPage() {
  // The recovery link signs you in via /auth/callback, so reaching this page
  // without a session means the link expired or was never followed.
  const user = await getUser();
  if (!user) redirect("/login?error=link_invalid");

  return (
    <AuthCard
      title="Set a new password"
      intro={`Choose a new password for ${user.email}.`}
      footer={
        <p className="m-0">
          <Link href="/">Back to the game</Link>
        </p>
      }
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
