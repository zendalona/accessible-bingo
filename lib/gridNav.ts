// Pure board-cursor navigation — no React, no DOM, so the wrap and edge cases
// are unit-testable with plain values and behave identically in every browser.

// Arrows only. WASD used to mirror these, but it collided with the global
// single-letter shortcuts and gave keyboard users two ways to do one thing.
const KEY_DELTAS: Record<string, { dr: number; dc: number }> = {
  ArrowUp: { dr: -1, dc: 0 },
  ArrowDown: { dr: 1, dc: 0 },
  ArrowLeft: { dr: 0, dc: -1 },
  ArrowRight: { dr: 0, dc: 1 },
};

/**
 * Next cursor index for a navigation key, or null if the key is not ours.
 *
 * Wrapping is per-axis: moving right off the last column returns to column 1
 * of the SAME row, and down off the last row returns to row 1 of the SAME
 * column. Only one coordinate ever changes, so a player building a mental map
 * of the board never loses their place on the other axis.
 */
export function nextIndex(
  cursor: number,
  key: string,
  size: number,
): number | null {
  if (size <= 0) return null;
  const row = Math.floor(cursor / size);
  const col = cursor % size;

  const delta = KEY_DELTAS[key];
  if (delta) {
    const r = (row + delta.dr + size) % size;
    const c = (col + delta.dc + size) % size;
    return r * size + c;
  }
  if (key === "Home") return row * size;
  if (key === "End") return row * size + size - 1;
  return null;
}

/** Keys that activate the focused cell (call its number). */
export function isActivateKey(key: string): boolean {
  return key === "Enter" || key === "NumpadEnter";
}
