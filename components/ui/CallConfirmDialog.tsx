"use client";

import { cellPosition } from "@/lib/announceText";
import { ConfirmDialog } from "./ConfirmDialog";

/**
 * Confirmation for calling the number under the board cursor. Calling is
 * irreversible and passes the turn, so it always asks first — the number and
 * its position are read back so a mis-aimed cursor is caught before it counts.
 */
export function CallConfirmDialog({
  index,
  board,
  size,
  onConfirm,
  onCancel,
}: {
  /** Board index awaiting confirmation, or null when nothing is pending. */
  index: number | null;
  board: number[] | null;
  size: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const open = index !== null && board !== null;
  const number = open ? board[index] : 0;

  return (
    <ConfirmDialog
      open={open}
      title="Call this number?"
      body={
        open
          ? `You are about to call ${cellPosition(index, board, size)}. Press Enter to confirm or Escape to cancel.`
          : ""
      }
      confirmLabel={`Call ${number}`}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
