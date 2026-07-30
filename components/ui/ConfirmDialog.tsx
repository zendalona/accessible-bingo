"use client";

import { useEffect, useId, useRef } from "react";
import { announce } from "@/lib/announcer";
import { Button } from "./Button";

/**
 * Native <dialog> confirmation — focus trap, Escape, inert background, and
 * focus restore to the trigger all come from showModal().
 *
 * The Confirm button is autofocused so Enter confirms with no extra keystroke.
 * Space deliberately does NOT confirm: push-to-talk claims it first
 * (lib/pushToTalk.ts preventDefaults keydown), so holding Space to talk while
 * a confirmation is open cannot accidentally answer it.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  /** Spoken verbatim on open — write it as a full sentence. */
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Focus Confirm explicitly rather than relying on autoFocus: React
      // applies that at mount, while the dialog is still display:none, so the
      // focus is dropped and showModal() lands on Cancel instead — which would
      // make Enter cancel, the opposite of what the dialog says.
      confirmRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // The dialog's own text reaches screen readers, but not speechSynthesis —
  // this is what makes the confirmation audible without a screen reader.
  useEffect(() => {
    if (open) announce(body, "assertive");
  }, [open, body]);

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onClose={onCancel}
      className="m-auto bg-surface text-ink border-3 border-ink rounded shadow-hard-lg p-6 max-w-[460px] w-[calc(100vw-40px)] backdrop:bg-ink/40"
    >
      <h2 id={titleId} className="text-2xl font-extrabold mt-0 mb-3">
        {title}
      </h2>
      <p id={bodyId} className="m-0 text-lg font-bold text-ink-soft">
        {body}
      </p>
      <div className="mt-5 flex gap-3 flex-wrap justify-end">
        <Button
          variant="secondary"
          className="h-11 px-5 text-base"
          onClick={onCancel}
        >
          {cancelLabel}
        </Button>
        <Button ref={confirmRef} className="h-11 px-6 text-base" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
