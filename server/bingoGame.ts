// Pure bingo engine — no socket/react/dom imports. The server uses it as the
// source of truth; clients import it too for instant local recomputation.

import type { LineDescriptor } from "./types";

export const MIN_SIZE = 3;
export const MAX_SIZE = 8;

// word.length === size === lines needed to win
export const WORD_BY_SIZE: Record<number, string> = {
  3: "BUS",
  4: "GAME",
  5: "BINGO",
  6: "WINNER",
  7: "JACKPOT",
  8: "CHAMPION",
};

/** Random permutation of 1..n² (Fisher–Yates). */
export function generateBoard(n: number): number[] {
  const board = Array.from({ length: n * n }, (_, i) => i + 1);
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [board[i], board[j]] = [board[j], board[i]];
  }
  return board;
}

/** A valid board is exactly a permutation of 1..n². */
export function validateBoard(board: unknown, n: number): board is number[] {
  if (!Array.isArray(board) || board.length !== n * n) return false;
  const seen = new Set<number>();
  for (const v of board) {
    if (!Number.isInteger(v) || v < 1 || v > n * n || seen.has(v)) return false;
    seen.add(v);
  }
  return true;
}

/** All 2n+2 winning lines as board-index lists with descriptors. */
export function buildLines(n: number): LineDescriptor[] {
  const lines: LineDescriptor[] = [];
  for (let r = 0; r < n; r++) {
    lines.push({
      type: "row",
      index: r,
      cells: Array.from({ length: n }, (_, c) => r * n + c),
    });
  }
  for (let c = 0; c < n; c++) {
    lines.push({
      type: "col",
      index: c,
      cells: Array.from({ length: n }, (_, r) => r * n + c),
    });
  }
  lines.push({
    type: "diag",
    index: 0,
    cells: Array.from({ length: n }, (_, i) => i * n + i),
  });
  lines.push({
    type: "anti",
    index: 0,
    cells: Array.from({ length: n }, (_, i) => i * n + (n - 1 - i)),
  });
  return lines;
}

export interface NearLine {
  line: LineDescriptor;
  /** Numbers (not indices) still needed to complete this line. */
  missing: number[];
}

export interface Evaluation {
  markedIndices: Set<number>;
  completedLines: LineDescriptor[];
  /** Letters struck = completed lines, capped at n. */
  letters: number;
  won: boolean;
  /** Closest incomplete lines, fewest missing first (max 3). */
  nearest: NearLine[];
}

/**
 * Recomputed from scratch on every call — cheap at these sizes and immune
 * to incremental-desync bugs.
 */
export function evaluate(
  board: number[],
  called: ReadonlySet<number>,
  n: number,
): Evaluation {
  const markedIndices = new Set<number>();
  board.forEach((num, idx) => {
    if (called.has(num)) markedIndices.add(idx);
  });

  const lines = buildLines(n);
  const completedLines = lines.filter((l) =>
    l.cells.every((i) => markedIndices.has(i)),
  );

  const nearest: NearLine[] = lines
    .map((line) => ({
      line,
      missing: line.cells.filter((i) => !markedIndices.has(i)).map((i) => board[i]),
    }))
    .filter((x) => x.missing.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length)
    .slice(0, 3);

  return {
    markedIndices,
    completedLines,
    letters: Math.min(completedLines.length, n),
    won: completedLines.length >= n,
    nearest,
  };
}

export const positionOf = (idx: number, n: number) => ({
  row: Math.floor(idx / n) + 1,
  col: (idx % n) + 1,
});
