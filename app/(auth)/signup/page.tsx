import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Create an account · Accessible Bingo",
  description: "Create an account to play bingo with live voice.",
};

export default function SignupPage() {
  return (
    <AuthCard
      title="Create an account"
      intro="Two things: an email address and a password. We will email you a link to confirm it."
      footer={
        <p className="m-0">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
