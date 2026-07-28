import { WORD_BY_SIZE } from "@/server/bingoGame";

export const SEAT_SYMBOLS = ["◆", "▲", "■"] as const;

export const DEFAULT_SIZE = 4; // level 2 · 4×4 — the recommended default level

export const levels = [3, 4, 5, 6, 7, 8].map((size) => ({
  level: size - 2,
  size,
  grid: `${size}×${size}`,
  word: WORD_BY_SIZE[size],
}));

export const wordForSize = (size: number) => WORD_BY_SIZE[size] ?? "BINGO";
export const levelForSize = (size: number) => size - 2;

/** "TIGER-MOON" → "TIGER MOON" for display and speech. */
export const displayCode = (code: string) => code.replace(/-/g, " ");
