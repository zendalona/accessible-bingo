"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";
import { AuthStatus } from "./AuthStatus";
import { signUpAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/state";

export function SignupForm() {
  const [state, action, pending] = useActionState(signUpAction, INITIAL_AUTH_STATE);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!state.error) return;
    (state.field === "password" ? passwordRef : emailRef).current?.focus();
  }, [state.nonce, state.error, state.field]);

  return (
    <form action={action} noValidate aria-busy={pending} className="flex flex-col gap-4">
      <AuthField
        label="Email"
        name="email"
        type="email"
        autoComplete="username email"
        inputMode="email"
        autoFocus
        required
        ref={emailRef}
        invalid={state.field === "email"}
        // There is no separate name field, so say where the name comes from
        // before it appears in a game the player cannot see.
        hint="Other players will see the part before the @, so john.doe@example.com plays as john.doe."
      />
      <AuthField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        ref={passwordRef}
        invalid={state.field === "password"}
        hint="At least 8 characters."
      />
      <AuthStatus state={state} pending={pending} pendingLabel="Creating your account…" />
      <Button
        type="submit"
        className="h-[clamp(48px,8vh,60px)] text-[clamp(17px,3vh,20px)]"
        softDisabled={pending}
      >
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
