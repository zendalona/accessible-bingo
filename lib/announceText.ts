// Pure sentence builders shared by the render hooks and the announcer.
// No window/react imports — unit-testable like the engine.

import type { LineDescriptor } from "@/server/types";
import { positionOf, type NearLine } from "@/server/bingoGame";

export function lineLabel(line: LineDescriptor): string {
  switch (line.type) {
    case "row":
      return `Row ${line.index + 1}`;
    case "col":
      return `Column ${line.index + 1}`;
    case "diag":
      return "The diagonal";
    case "anti":
      return "The other diagonal";
  }
}

export function hintFromNearest(nearest: NearLine[]): string {
  const best = nearest[0];
  if (!best) return "";
  const numbers =
    best.missing.length <= 3
      ? best.missing.join(" and ")
      : `${best.missing.length} more numbers`;
  return `${lineLabel(best.line)} needs ${numbers}.`;
}

/** "rows 1·4, cols 2·5, diagonal ↘" — the game-over breakdown format. */
export function formatLines(lines: LineDescriptor[]): string {
  const rows = lines.filter((l) => l.type === "row").map((l) => l.index + 1);
  const cols = lines.filter((l) => l.type === "col").map((l) => l.index + 1);
  const parts: string[] = [];
  if (rows.length) parts.push(`${rows.length === 1 ? "row" : "rows"} ${rows.join("·")}`);
  if (cols.length) parts.push(`${cols.length === 1 ? "col" : "cols"} ${cols.join("·")}`);
  if (lines.some((l) => l.type === "diag")) parts.push("diagonal ↘");
  if (lines.some((l) => l.type === "anti")) parts.push("diagonal ↗");
  return parts.join(", ") || "no lines";
}

/** Speech-friendly formatLines: "Row 1, Row 4, and Column 2" (no glyphs). */
export function speakLines(lines: LineDescriptor[]): string {
  if (lines.length === 0) return "no lines";
  const names = lines.map(lineLabel);
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

/**
 * "Number 14. Row 2. Column 3." — spoken/labelled grid cell.
 *
 * The number comes first because it is what you act on; row and column follow
 * as position. Marked state is deliberately absent: navigation stays as short
 * as possible, and whether a number is still callable is reported by the call
 * confirmation instead.
 */
export function cellDescription(
  idx: number,
  board: number[],
  size: number,
): string {
  const { row, col } = positionOf(idx, size);
  return `Number ${board[idx]}. Row ${row}. Column ${col}.`;
}

/** "number 14, at row 2, column 3" — mid-sentence position, for dialogs. */
export function cellPosition(idx: number, board: number[], size: number): string {
  const { row, col } = positionOf(idx, size);
  return `number ${board[idx]}, at Row ${row}, Column ${col}`;
}
