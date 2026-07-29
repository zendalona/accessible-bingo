"use client";

import { useEffect } from "react";
import { repeatLastAnnouncement, toggleSpeech } from "@/lib/announcer";
import { focusBoardCell, focusCallInput } from "@/lib/focusBoard";

/**
 * Global single-key shortcuts for the room. Skipped while typing in an
 * input, while the help dialog is open, and for keys the grid already
 * handled (its handler runs first and calls preventDefault).
 */
export function useGameShortcuts({
  isMyTurn,
  helpOpen,
  onOpenHelp,
}: {
  isMyTurn: boolean;
  helpOpen: boolean;
  onOpenHelp: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.defaultPrevented) return; // grid WASD ("s") already consumed it
      if (helpOpen) return;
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
        case "c":
          if (isMyTurn && focusCallInput()) e.preventDefault();
          break;
        case "g":
          if (focusBoardCell()) e.preventDefault();
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMyTurn, helpOpen, onOpenHelp]);
}
