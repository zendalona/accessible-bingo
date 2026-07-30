"use client";

import { useId, useState, type InputHTMLAttributes, type Ref } from "react";

const INPUT_CLASS =
  "h-[clamp(40px,7vh,52px)] text-xl font-bold px-4 border-3 border-ink rounded bg-surface text-ink shrink-0 w-full";

export interface AuthFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id"> {
  label: string;
  /** Stated up front, so it is heard before a failure rather than after one. */
  hint?: string;
  /** Marks the field as the reason the submit was rejected. */
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/**
 * The one place the accessible field wiring lives: a real label, the hint and
 * the invalid state both reachable through aria-describedby / aria-invalid, and
 * a show/hide toggle on passwords.
 *
 * The toggle matters for accessibility, not convenience — it is how someone with
 * dyslexia or a motor impairment checks what they actually typed.
 */
export function AuthField({
  label,
  hint,
  invalid = false,
  type = "text",
  ref,
  ...props
}: AuthFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold text-base">
        {label}
      </label>
      <div className={isPassword ? "flex gap-2 items-stretch" : undefined}>
        <input
          {...props}
          id={id}
          ref={ref}
          type={isPassword && revealed ? "text" : type}
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? hintId : undefined}
          className={INPUT_CLASS}
        />
        {isPassword && (
          <button
            type="button"
            // aria-pressed rather than changing the label, so the control keeps
            // one stable name in a screen reader's list of buttons.
            aria-pressed={revealed}
            aria-label={`Show ${label.toLowerCase()}`}
            onClick={() => setRevealed((v) => !v)}
            className={`shrink-0 px-3 font-extrabold text-base border-3 border-ink rounded cursor-pointer ${
              revealed ? "bg-ink text-paper" : "bg-surface text-ink"
            }`}
          >
            {revealed ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-ink-soft m-0">
          {hint}
        </p>
      )}
    </div>
  );
}
