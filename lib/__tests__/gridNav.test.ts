import { describe, expect, it } from "vitest";
import { isActivateKey, nextIndex } from "../gridNav";

// Index math on a 4×4: index = (row - 1) * 4 + (col - 1), all 1-based in speech.
const at = (row: number, col: number, size = 4) => (row - 1) * size + (col - 1);

describe("nextIndex — movement", () => {
  it("moves one cell per arrow in the interior", () => {
    expect(nextIndex(at(2, 2), "ArrowUp", 4)).toBe(at(1, 2));
    expect(nextIndex(at(2, 2), "ArrowDown", 4)).toBe(at(3, 2));
    expect(nextIndex(at(2, 2), "ArrowLeft", 4)).toBe(at(2, 1));
    expect(nextIndex(at(2, 2), "ArrowRight", 4)).toBe(at(2, 3));
  });
});

describe("nextIndex — per-axis wrapping", () => {
  it("wraps right off the last column into column 1 of the same row", () => {
    expect(nextIndex(at(2, 4), "ArrowRight", 4)).toBe(at(2, 1));
  });

  it("wraps left off column 1 into the last column of the same row", () => {
    expect(nextIndex(at(2, 1), "ArrowLeft", 4)).toBe(at(2, 4));
  });

  it("wraps down off the last row into row 1 of the same column", () => {
    expect(nextIndex(at(4, 3), "ArrowDown", 4)).toBe(at(1, 3));
  });

  it("wraps up off row 1 into the last row of the same column", () => {
    expect(nextIndex(at(1, 3), "ArrowUp", 4)).toBe(at(4, 3));
  });

  it("keeps the other coordinate fixed when wrapping a corner", () => {
    // Bottom-right: right stays on row 4, down stays on column 4.
    expect(nextIndex(at(4, 4), "ArrowRight", 4)).toBe(at(4, 1));
    expect(nextIndex(at(4, 4), "ArrowDown", 4)).toBe(at(1, 4));
    // Top-left: left stays on row 1, up stays on column 1.
    expect(nextIndex(at(1, 1), "ArrowLeft", 4)).toBe(at(1, 4));
    expect(nextIndex(at(1, 1), "ArrowUp", 4)).toBe(at(4, 1));
  });

  it("wraps the same way on a 3×3", () => {
    expect(nextIndex(at(2, 3, 3), "ArrowRight", 3)).toBe(at(2, 1, 3));
    expect(nextIndex(at(3, 2, 3), "ArrowDown", 3)).toBe(at(1, 2, 3));
  });

  it("is a no-op on a 1×1 board", () => {
    for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
      expect(nextIndex(0, key, 1)).toBe(0);
    }
  });
});

describe("nextIndex — Home / End", () => {
  it("jumps to the start and end of the current row only", () => {
    expect(nextIndex(at(3, 3), "Home", 4)).toBe(at(3, 1));
    expect(nextIndex(at(3, 3), "End", 4)).toBe(at(3, 4));
  });
});

describe("nextIndex — keys it does not own", () => {
  it("returns null for WASD, now that only arrows navigate", () => {
    for (const key of ["w", "a", "s", "d", "W", "A", "S", "D"]) {
      expect(nextIndex(at(2, 2), key, 4)).toBeNull();
    }
  });

  it("returns null for other keys and is case-sensitive on arrows", () => {
    expect(nextIndex(at(2, 2), "Enter", 4)).toBeNull();
    expect(nextIndex(at(2, 2), "PageDown", 4)).toBeNull();
    expect(nextIndex(at(2, 2), "arrowright", 4)).toBeNull();
  });

  it("returns null for a degenerate size", () => {
    expect(nextIndex(0, "ArrowRight", 0)).toBeNull();
  });
});

describe("isActivateKey", () => {
  it("accepts both Enter keys and nothing else", () => {
    expect(isActivateKey("Enter")).toBe(true);
    expect(isActivateKey("NumpadEnter")).toBe(true);
    expect(isActivateKey(" ")).toBe(false); // Space is push-to-talk
    expect(isActivateKey("ArrowRight")).toBe(false);
  });
});
