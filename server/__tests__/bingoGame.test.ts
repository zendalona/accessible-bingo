import { describe, expect, it } from "vitest";
import {
  buildLines,
  evaluate,
  generateBoard,
  validateBoard,
} from "../bingoGame";

describe("generateBoard", () => {
  it.each([3, 4, 5, 6, 7, 8])("produces a permutation of 1..n² for n=%i", (n) => {
    const board = generateBoard(n);
    expect(board).toHaveLength(n * n);
    expect(new Set(board).size).toBe(n * n);
    expect(Math.min(...board)).toBe(1);
    expect(Math.max(...board)).toBe(n * n);
    expect(validateBoard(board, n)).toBe(true);
  });
});

describe("validateBoard", () => {
  it("rejects duplicates, gaps, wrong length, and non-arrays", () => {
    expect(validateBoard([1, 2, 3, 4, 5, 6, 7, 8, 8], 3)).toBe(false); // dup
    expect(validateBoard([0, 2, 3, 4, 5, 6, 7, 8, 9], 3)).toBe(false); // out of range
    expect(validateBoard([1, 2, 3], 3)).toBe(false); // wrong length
    expect(validateBoard("nope", 3)).toBe(false);
    expect(validateBoard([1.5, 2, 3, 4, 5, 6, 7, 8, 9], 3)).toBe(false);
  });
});

describe("buildLines", () => {
  it.each([3, 4, 5, 6, 7, 8])("builds 2n+2 lines for n=%i", (n) => {
    const lines = buildLines(n);
    expect(lines).toHaveLength(2 * n + 2);
    expect(lines.filter((l) => l.type === "row")).toHaveLength(n);
    expect(lines.filter((l) => l.type === "col")).toHaveLength(n);
    expect(lines.filter((l) => l.type === "diag")).toHaveLength(1);
    expect(lines.filter((l) => l.type === "anti")).toHaveLength(1);
    for (const line of lines) expect(line.cells).toHaveLength(n);
  });
});

describe("evaluate", () => {
  // Identity board: cell index i holds i+1, so rows are 1-3, 4-6, 7-9.
  const board = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  it("marks called numbers by position", () => {
    const ev = evaluate(board, new Set([1, 5, 9]), 3);
    expect([...ev.markedIndices].sort()).toEqual([0, 4, 8]);
    expect(ev.completedLines.map((l) => l.type)).toEqual(["diag"]);
    expect(ev.letters).toBe(1);
    expect(ev.won).toBe(false);
  });

  it("detects rows, columns, and the anti-diagonal", () => {
    const ev = evaluate(board, new Set([1, 2, 3, 4, 7, 5]), 3);
    const types = ev.completedLines.map((l) => `${l.type}${l.index}`);
    expect(types).toContain("row0"); // 1,2,3
    expect(types).toContain("col0"); // 1,4,7
    expect(evaluate(board, new Set([3, 5, 7]), 3).completedLines[0].type).toBe(
      "anti",
    );
  });

  it("wins at n completed lines, capped letters", () => {
    const all = new Set(board);
    const ev = evaluate(board, all, 3);
    expect(ev.completedLines).toHaveLength(8);
    expect(ev.letters).toBe(3); // capped at n
    expect(ev.won).toBe(true);
  });

  it("reports the nearest incomplete lines with missing numbers", () => {
    const ev = evaluate(board, new Set([1, 2]), 3);
    expect(ev.nearest[0].missing).toEqual([3]); // row 0 needs only 3
    expect(ev.nearest[0].line.type).toBe("row");
  });
});
