"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";
import { AuthStatus } from "./AuthStatus";
import { requestPasswordResetAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/state";

export function ForgotPasswordForm({ email = "" }: { email?: string }) {
  const [state, action, pending] = useActionState(
    requestPasswordResetAction,
    INITIAL_AUTH_STATE,
  );
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.error) emailRef.current?.focus();
  }, [state.nonce, state.error]);

  return (
    <form action={action} noValidate aria-busy={pending} className="flex flex-col gap-4">
      <AuthField
        label="Email"
        name="email"
        type="email"
        autoComplete="username email"
        inputMode="email"
        defaultValue={email}
        autoFocus
        required
        ref={emailRef}
        invalid={state.field === "email"}
      />
      <AuthStatus state={state} pending={pending} pendingLabel="Sending the reset link…" />
      <Button
        type="submit"
        className="h-[clamp(48px,8vh,60px)] text-[clamp(17px,3vh,20px)]"
        softDisabled={pending}
      >
        {pending ? "Sending…" : "Email me a reset link"}
      </Button>
    </form>
  );
}
