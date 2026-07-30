import { describe, expect, it } from "vitest";
import type { LineDescriptor } from "@/server/types";
import { buildLines, evaluate } from "@/server/bingoGame";
import {
  cellDescription,
  cellPosition,
  formatLines,
  hintFromNearest,
  lineLabel,
  speakLines,
} from "../announceText";

const line = (type: LineDescriptor["type"], index = 0): LineDescriptor => ({
  type,
  index,
  cells: [],
});

describe("lineLabel", () => {
  it("names rows and columns 1-based and diagonals by side", () => {
    expect(lineLabel(line("row", 2))).toBe("Row 3");
    expect(lineLabel(line("col", 0))).toBe("Column 1");
    expect(lineLabel(line("diag"))).toBe("The diagonal");
    expect(lineLabel(line("anti"))).toBe("The other diagonal");
  });
});

describe("hintFromNearest", () => {
  // Ordered board: 1..9, row 0 = [1,2,3].
  const board = Array.from({ length: 9 }, (_, i) => i + 1);

  it("spells out up to three missing numbers", () => {
    const { nearest } = evaluate(board, new Set([1]), 3);
    expect(hintFromNearest(nearest)).toBe("Row 1 needs 2 and 3.");
  });

  it("collapses four or more missing numbers to a count", () => {
    const { nearest } = evaluate(
      Array.from({ length: 16 }, (_, i) => i + 1),
      new Set(),
      4,
    );
    expect(hintFromNearest(nearest)).toMatch(/needs 4 more numbers\.$/);
  });

  it("returns empty for no incomplete lines", () => {
    expect(hintFromNearest([])).toBe("");
  });
});

describe("formatLines / speakLines", () => {
  const lines = buildLines(3);
  const rowsAndDiag = [lines[0], lines[2], lines[3], lines[6]]; // rows 1,3 col 1 diag

  it("formatLines keeps the compact glyph format", () => {
    expect(formatLines(rowsAndDiag)).toBe("rows 1·3, col 1, diagonal ↘");
    expect(formatLines([])).toBe("no lines");
  });

  it("speakLines reads naturally without glyphs", () => {
    expect(speakLines(rowsAndDiag)).toBe(
      "Row 1, Row 3, Column 1, and The diagonal",
    );
    expect(speakLines([lines[0]])).toBe("Row 1");
    expect(speakLines([])).toBe("no lines");
  });
});

describe("cellDescription", () => {
  const board = Array.from({ length: 9 }, (_, i) => i + 1);

  it("leads with the number, then 1-based row and column", () => {
    expect(cellDescription(4, board, 3)).toBe("Number 5. Row 2. Column 2.");
    expect(cellDescription(0, board, 3)).toBe("Number 1. Row 1. Column 1.");
    expect(cellDescription(8, board, 3)).toBe("Number 9. Row 3. Column 3.");
  });

  it("never mentions marked state — navigation stays short", () => {
    for (let i = 0; i < board.length; i++) {
      expect(cellDescription(i, board, 3)).not.toMatch(/marked/);
    }
  });
});

describe("cellPosition", () => {
  const board = Array.from({ length: 16 }, (_, i) => i + 1);

  it("reads as a clause inside the call confirmation sentence", () => {
    expect(cellPosition(1, board, 4)).toBe("number 2, at Row 1, Column 2");
  });
});
