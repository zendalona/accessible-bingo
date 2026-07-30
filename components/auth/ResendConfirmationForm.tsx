"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";
import { AuthStatus } from "./AuthStatus";
import { resendConfirmationAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/state";

export function ResendConfirmationForm({ email = "" }: { email?: string }) {
  const [state, action, pending] = useActionState(
    resendConfirmationAction,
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
        required
        ref={emailRef}
        invalid={state.field === "email"}
      />
      <AuthStatus state={state} pending={pending} pendingLabel="Sending the link again…" />
      <Button
        type="submit"
        variant="secondary"
        className="h-[clamp(44px,7vh,52px)] text-base"
        softDisabled={pending}
      >
        {pending ? "Sending…" : "Send the link again"}
      </Button>
    </form>
  );
}
