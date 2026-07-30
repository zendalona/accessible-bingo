"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";
import { AuthStatus } from "./AuthStatus";
import { signInAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/state";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInAction, INITIAL_AUTH_STATE);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // A rejection must move focus to the field that fixes it — the same rule the
  // game screens follow for blocked actions.
  useEffect(() => {
    if (!state.error) return;
    (state.field === "password" ? passwordRef : emailRef).current?.focus();
  }, [state.nonce, state.error, state.field]);

  return (
    <form action={action} noValidate aria-busy={pending} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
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
      />
      <AuthField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        ref={passwordRef}
        invalid={state.field === "password"}
      />
      <AuthStatus state={state} pending={pending} pendingLabel="Signing in…" />
      <Button
        type="submit"
        className="h-[clamp(48px,8vh,60px)] text-[clamp(17px,3vh,20px)]"
        softDisabled={pending}
      >
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
