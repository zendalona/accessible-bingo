"use client";

import { toggleMicMode } from "@/lib/announcer";
import { useMicMode } from "@/lib/settings";

/**
 * Push-to-talk ⇄ Always Talk. A plain toggle button with aria-pressed, so it
 * is operable and understandable without the M shortcut; the glyph is paired
 * with words because the state must not rest on colour or icon alone.
 */
export function MicModeToggle() {
  const alwaysOn = useMicMode() === "always";
  return (
    <button
      type="button"
      aria-pressed={alwaysOn}
      onClick={() => toggleMicMode()}
      className="bg-surface border-3 border-ink rounded shadow-hard-sm px-3.5 py-2 text-base font-extrabold cursor-pointer"
    >
      <span aria-hidden="true">{alwaysOn ? "🎙" : "⇧"} </span>
      Always talk {alwaysOn ? "on" : "off"}
    </button>
  );
}
