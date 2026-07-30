"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";
import { AuthStatus } from "./AuthStatus";
import { updatePasswordAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/state";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(
    updatePasswordAction,
    INITIAL_AUTH_STATE,
  );
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!state.error) return;
    (state.field === "confirm" ? confirmRef : passwordRef).current?.focus();
  }, [state.nonce, state.error, state.field]);

  return (
    <form action={action} noValidate aria-busy={pending} className="flex flex-col gap-4">
      <AuthField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        autoFocus
        required
        ref={passwordRef}
        invalid={state.field === "password"}
        hint="At least 8 characters."
      />
      <AuthField
        label="Confirm new password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        ref={confirmRef}
        invalid={state.field === "confirm"}
      />
      <AuthStatus state={state} pending={pending} pendingLabel="Saving the new password…" />
      <Button
        type="submit"
        className="h-[clamp(48px,8vh,60px)] text-[clamp(17px,3vh,20px)]"
        softDisabled={pending}
      >
        {pending ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
