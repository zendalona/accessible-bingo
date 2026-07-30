"use client";

import { useEffect } from "react";
import {
  announceCursor,
  repeatLastAnnouncement,
  toggleMicMode,
  toggleSpeech,
} from "@/lib/announcer";
import { findBoardCell } from "@/lib/focusBoard";

/**
 * Global single-key shortcuts for the room. Skipped while typing in an input
 * and while any modal dialog is open.
 *
 * The board no longer binds WASD, so these letters now reach the handler even
 * when a board cell has focus — which is what makes B, S and R usable without
 * tabbing away from the board first.
 */
export function useGameShortcuts({ onOpenHelp }: { onOpenHelp: () => void }) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.defaultPrevented) return; // the grid already consumed it (Enter)
      // One check for every modal — help, call confirmation, exit confirmation.
      if (document.querySelector("dialog[open]")) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      switch (e.key.toLowerCase()) {
        case "?":
          e.preventDefault();
          onOpenHelp();
          break;
        case "r":
          e.preventDefault();
          repeatLastAnnouncement();
          break;
        case "s":
          e.preventDefault();
          toggleSpeech();
          break;
        case "m":
          e.preventDefault();
          toggleMicMode();
          break;
        case "b": {
          const cell = findBoardCell();
          if (!cell) break;
          e.preventDefault();
          cell.focus();
          // Announce explicitly rather than relying on the focus event: the
          // cell may already have been focused, in which case no event fires.
          // The aria-label is already "Number 8. Row 2. Column 3."
          announceCursor(cell.getAttribute("aria-label") ?? "");
          break;
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpenHelp]);
}
