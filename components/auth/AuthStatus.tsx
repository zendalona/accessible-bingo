"use client";

import { useEffect } from "react";
import { announce } from "@/lib/announcer";
import type { AuthState } from "@/lib/auth/state";

/**
 * The error line for an auth form, plus a screen-reader-friendly pending state.
 *
 * The visible role="alert" is the ARIA channel, so the announcement goes out
 * tts-only: routing it through the live region as well would make a screen
 * reader read the same error twice.
 */
export function AuthStatus({
  state,
  pending,
  pendingLabel,
}: {
  state: AuthState;
  pending: boolean;
  pendingLabel: string;
}) {
  useEffect(() => {
    if (!state.error) return;
    announce(state.error, "assertive", { channel: "tts-only" });
    // Keyed on the nonce, not the message: the same failure twice in a row
    // produces an equal state, and a message-keyed effect would stay silent the
    // second time.
  }, [state.nonce, state.error]);

  return (
    <>
      {state.error && (
        <p role="alert" className="text-base font-bold text-danger m-0">
          {state.error}
        </p>
      )}
      {/* Progress has to be audible, not just a button label change. */}
      <div role="status" className="sr-only">
        {pending ? pendingLabel : ""}
      </div>
    </>
  );
}
