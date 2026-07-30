// The single source of truth for the shortcut list: rendered both by the
// in-game help dialog and by the How to Play page, so the two can never drift.
// Keep this in step with lib/hooks/useGameShortcuts.ts, lib/gridNav.ts and
// lib/pushToTalk.ts — those three are where the keys are actually bound.

export interface Shortcut {
  keys: string;
  action: string;
}

export const SHORTCUTS: Shortcut[] = [
  { keys: "Space (hold)", action: "Talk to other players — push-to-talk" },
  { keys: "M", action: "Switch between push-to-talk and Always Talk" },
  { keys: "Tab", action: "Move between controls" },
  { keys: "Arrow keys", action: "Move around your board — wraps at the edges" },
  { keys: "Enter", action: "Call the number on the selected cell (on your turn)" },
  { keys: "Home / End", action: "Jump to the start or end of a board row" },
  { keys: "B", action: "Move focus to your board" },
  { keys: "R", action: "Repeat the last announcement" },
  { keys: "S", action: "Toggle spoken announcements" },
  { keys: "?", action: "Open the shortcuts help" },
  { keys: "Esc", action: "Close a dialog, or cancel a call" },
];
