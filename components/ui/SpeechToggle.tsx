"use client";

import { toggleSpeech } from "@/lib/announcer";
import { useSpeechEnabled } from "@/lib/settings";

/** Floating spoken-announcements toggle, present in every room phase. */
export function SpeechToggle() {
  const enabled = useSpeechEnabled();
  return (
    <button
      type="button"
      aria-pressed={enabled}
      onClick={() => toggleSpeech()}
      className="fixed bottom-3 right-3 z-50 bg-surface border-3 border-ink rounded shadow-hard-sm px-3.5 py-2 text-base font-extrabold cursor-pointer"
    >
      <span aria-hidden="true">{enabled ? "🔊" : "🔇"}</span> Speech{" "}
      {enabled ? "on" : "off"}
    </button>
  );
}
