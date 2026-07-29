"use client";

import { useEffect, useRef } from "react";
import { Button } from "./Button";

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Space (hold)", action: "Talk to other players — push-to-talk" },
  { keys: "Tab", action: "Move between controls" },
  { keys: "W A S D / arrows", action: "Move around your board" },
  { keys: "Home / End", action: "Jump to the start or end of a board row" },
  { keys: "C", action: "Focus the call input (on your turn)" },
  { keys: "G", action: "Focus your board" },
  { keys: "R", action: "Repeat the last announcement" },
  { keys: "S", action: "Toggle spoken announcements" },
  { keys: "?", action: "Open this help" },
  { keys: "Esc", action: "Close this help" },
];

/** Native <dialog> — focus trap, Esc, and inert background come free. */
export function ShortcutsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label="Keyboard shortcuts"
      className="m-auto bg-surface text-ink border-3 border-ink rounded shadow-hard-lg p-6 max-w-[440px] w-[calc(100vw-40px)] backdrop:bg-ink/40"
    >
      <h2 className="text-2xl font-extrabold mt-0 mb-4">Keyboard shortcuts</h2>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5">
        {SHORTCUTS.map(({ keys, action }) => (
          <div key={keys} className="contents">
            <dt className="font-mono font-extrabold whitespace-nowrap">
              {keys}
            </dt>
            <dd className="m-0 font-bold text-ink-soft">{action}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex justify-end">
        <Button className="h-10 px-5 text-base" onClick={onClose}>
          Close
        </Button>
      </div>
    </dialog>
  );
}
