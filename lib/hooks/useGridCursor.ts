"use client";

import { useCallback, useState } from "react";
import { cellDescription } from "@/lib/announceText";
import { announceCursor } from "@/lib/announcer";
import { getSpeechEnabled } from "@/lib/settings";

/**
 * Cursor state for a keyboard-navigable BingoGrid. Screen readers announce
 * cells natively via focus + aria-label, so the spoken echo is TTS-only —
 * this is the one place the live region is deliberately skipped.
 */
export function useGridCursor(
  size: number,
  board: number[] | null,
  markedIndices: ReadonlySet<number>,
) {
  // Clamp on read instead of resetting in an effect: a cursor left over from
  // a different board size falls back to the first cell.
  const [rawCursor, setCursorIndex] = useState(0);
  const cursorIndex = rawCursor < size * size ? rawCursor : 0;

  const cellLabel = useCallback(
    (idx: number) =>
      board ? cellDescription(idx, board, markedIndices, size) : "",
    [board, markedIndices, size],
  );

  const onCursorMove = useCallback(
    (idx: number) => {
      setCursorIndex(idx);
      if (board && getSpeechEnabled()) {
        announceCursor(cellDescription(idx, board, markedIndices, size));
      }
    },
    [board, markedIndices, size],
  );

  return { cursorIndex, setCursorIndex, onCursorMove, cellLabel };
}
