"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

// Number entry + inline confirm strip (screens 1d desktop / 1f mobile).
// Confirm is an inline strip, never a focus-stealing modal. The compact
// (mobile) variant calls directly, matching the 1f mock.
export function CallControls({
  max,
  onCall,
  compact = false,
}: {
  max: number;
  onCall: (n: number) => void;
  compact?: boolean;
}) {
  const [value, setValue] = useState("");
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const parsed = Number.parseInt(value, 10);
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= max;

  // Enter → confirm strip → Enter again fires; Cancel is one Tab away.
  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  const fire = () => {
    if (!valid) return;
    onCall(parsed);
    setValue("");
    setConfirming(false);
    inputRef.current?.focus();
  };

  const cancel = () => {
    setConfirming(false);
    inputRef.current?.focus();
  };

  if (compact) {
    return (
      <div className="flex gap-2.5">
        <input
          aria-label="Number to call"
          data-call-input
          ref={inputRef}
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") fire();
          }}
          className="w-[80px] h-12 text-xl font-bold font-mono text-center border-3 border-ink rounded bg-surface text-ink"
        />
        <Button
          className="flex-1 h-12 text-base shadow-hard-sm"
          disabled={!valid}
          onClick={fire}
        >
          Call number
        </Button>
        <Button
          variant="secondary"
          aria-label="Speak the number (coming soon)"
          disabled
          className="w-12 h-12 text-lg shadow-hard-sm"
        >
          🎙
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[600px] flex flex-col gap-2.5">
      <div className="flex gap-3 items-stretch">
        <input
          aria-label="Number to call"
          data-call-input
          ref={inputRef}
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setConfirming(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && valid) setConfirming(true);
          }}
          className="w-[110px] h-12 text-2xl font-bold font-mono text-center border-3 border-ink rounded bg-surface text-ink"
        />
        <Button
          className="flex-1 h-12 text-lg"
          disabled={!valid}
          onClick={() => setConfirming(true)}
        >
          Call number
        </Button>
        <Button
          variant="secondary"
          disabled
          aria-label="Speak the number (coming soon)"
          className="h-12 px-4 text-base"
        >
          🎙 Speak it
        </Button>
      </div>
      {confirming && valid && (
        <div className="flex items-center gap-4 border-5 border-accent rounded bg-surface px-4 py-2">
          <span className="text-lg font-extrabold">Call {parsed}?</span>
          <Button ref={confirmRef} className="h-10 px-5 text-base" onClick={fire}>
            Confirm
          </Button>
          <Button
            variant="secondary"
            className="h-10 px-4 text-base"
            onClick={cancel}
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
