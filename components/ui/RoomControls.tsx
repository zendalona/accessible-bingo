"use client";

import { useState } from "react";
import type { GameStatus } from "@/server/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { MicModeToggle } from "./MicModeToggle";
import { SpeechToggle } from "./SpeechToggle";

/**
 * The three room-wide controls, in one fixed group so they share a placement
 * and a predictable position at the end of the tab order in every phase.
 *
 * The voice status line is a live region: connect, reconnect and mic-denied
 * transitions are announced wherever you are, not just in the lobby.
 */
export function RoomControls({
  status,
  voiceStatus,
  onExit,
}: {
  status?: GameStatus;
  voiceStatus: string;
  onExit: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  // Mid-game there is something to lose, so ask. In the lobby or after the
  // game there is not, and an extra keystroke is just friction.
  const needsConfirm = status === "playing" || status === "setup";

  return (
    <>
      <div className="fixed bottom-3 right-3 z-50 flex flex-col items-end gap-2">
        <div
          role="status"
          className="sr-only"
        >
          {voiceStatus}
        </div>
        <div
          role="group"
          aria-label="Room controls"
          className="flex gap-2 flex-wrap justify-end"
        >
          <button
            type="button"
            onClick={() => (needsConfirm ? setConfirming(true) : onExit())}
            className="bg-surface border-3 border-ink rounded shadow-hard-sm px-3.5 py-2 text-base font-extrabold cursor-pointer"
          >
            <span aria-hidden="true">↩ </span>Exit room
          </button>
          <MicModeToggle />
          <SpeechToggle />
        </div>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Leave the game?"
        body="You are about to leave this room. The other players keep playing without you. Press Enter to confirm or Escape to cancel."
        confirmLabel="Leave room"
        cancelLabel="Stay"
        onConfirm={() => {
          setConfirming(false);
          onExit();
        }}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
