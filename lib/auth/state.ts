// Shared shape for what an auth form gets back from a server action.
//
// Kept out of actions.ts because a "use server" module may only export async
// functions — a constant there fails at module evaluation.

/** Which field to send focus to, so a rejection is never a dead end. */
export type AuthField = "email" | "password" | "confirm" | null;

export interface AuthState {
  error: string | null;
  field: AuthField;
  /**
   * Monotonic. Submitting the same wrong password twice returns an otherwise
   * identical state, and an effect keyed on the message alone would not re-run —
   * leaving the second failure silent for a screen-reader user.
   */
  nonce: number;
}

export const INITIAL_AUTH_STATE: AuthState = { error: null, field: null, nonce: 0 };

export const MIN_PASSWORD_LENGTH = 8;
