"use client";

import { useSyncExternalStore } from "react";

// Built-in speech is ON by default — the game promises "playable by ear".
// Screen-reader users who get double-speak can toggle it off (S key).

const SPEECH_KEY = "bingo:speechEnabled";
const MIC_MODE_KEY = "bingo:micMode";

let cached: boolean | null = null;
const speechListeners = new Set<() => void>();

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
  speechListeners.forEach((l) => l());
}

function subscribeSpeech(onChange: () => void) {
  speechListeners.add(onChange);
  return () => {
    speechListeners.delete(onChange);
  };
}

// Server snapshot matches the default so the toggle hydrates consistently.
export function useSpeechEnabled(): boolean {
  return useSyncExternalStore(subscribeSpeech, getSpeechEnabled, () => true);
}

// Push-to-talk is the default: a mic that only opens while you hold a key is
// the safe choice on a shared call. "Always talk" is opt-in and remembered.

export type MicMode = "ptt" | "always";

let cachedMicMode: MicMode | null = null;
// A separate listener set from speech, so toggling one does not re-render
// consumers of the other.
const micModeListeners = new Set<() => void>();

export function getMicMode(): MicMode {
  if (typeof window === "undefined") return "ptt";
  if (cachedMicMode === null) {
    cachedMicMode =
      window.localStorage.getItem(MIC_MODE_KEY) === "always" ? "always" : "ptt";
  }
  return cachedMicMode;
}

export function setMicMode(mode: MicMode) {
  if (typeof window === "undefined") return;
  cachedMicMode = mode;
  window.localStorage.setItem(MIC_MODE_KEY, mode);
  micModeListeners.forEach((l) => l());
}

function subscribeMicMode(onChange: () => void) {
  micModeListeners.add(onChange);
  return () => {
    micModeListeners.delete(onChange);
  };
}

export function useMicMode(): MicMode {
  return useSyncExternalStore(subscribeMicMode, getMicMode, () => "ptt");
}
