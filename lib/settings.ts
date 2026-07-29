"use client";

import { useSyncExternalStore } from "react";

// Built-in speech is ON by default — the game promises "playable by ear".
// Screen-reader users who get double-speak can toggle it off (S key).

const SPEECH_KEY = "bingo:speechEnabled";

let cached: boolean | null = null;
const listeners = new Set<() => void>();

export function getSpeechEnabled(): boolean {
  if (typeof window === "undefined") return true;
  if (cached === null) {
    cached = window.localStorage.getItem(SPEECH_KEY) !== "off";
  }
  return cached;
}

export function setSpeechEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  cached = enabled;
  window.localStorage.setItem(SPEECH_KEY, enabled ? "on" : "off");
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

// Server snapshot matches the default so the toggle hydrates consistently.
export function useSpeechEnabled(): boolean {
  return useSyncExternalStore(subscribe, getSpeechEnabled, () => true);
}
