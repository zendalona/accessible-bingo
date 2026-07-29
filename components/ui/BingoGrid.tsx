"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";

export interface GridCell {
  value?: ReactNode;
  marked?: boolean;
}

export interface LineStroke {
  type: "row" | "col" | "diag" | "anti";
  index: number; // 0-based row/column index; 0 for diagonals
}

interface BingoGridProps {
  size: number;
  cells: GridCell[];
  // Any CSS length, e.g. "96px" or "min(96px, calc((100dvh - 380px) / 5))".
  // Cell font, corner squares, and line strokes all scale from it.
  cellSize: string;
  lineStrokes?: LineStroke[];
  label?: string;
  id?: string;
  /** Keyboard-navigable read-only grid: WASD/arrows move a cursor cell. */
  interactive?: boolean;
  cursorIndex?: number;
  onCursorMove?: (idx: number) => void;
  /** Spoken/screen-reader label per cell, e.g. "Row 2, column 3, number 14". */
  cellLabel?: (idx: number) => string;
}

// WASD mirrors arrows so the board is playable one-handed by ear.
const KEY_DELTAS: Record<string, { dr: number; dc: number }> = {
  arrowup: { dr: -1, dc: 0 },
  w: { dr: -1, dc: 0 },
  arrowdown: { dr: 1, dc: 0 },
  s: { dr: 1, dc: 0 },
  arrowleft: { dr: 0, dc: -1 },
  a: { dr: 0, dc: -1 },
  arrowright: { dr: 0, dc: 1 },
  d: { dr: 0, dc: 1 },
};

// A held key repeats far faster than a cell can be spoken, so auto-repeat is
// paced to roughly one cell per announcement. Deliberate presses are never
// delayed.
const REPEAT_INTERVAL_MS = 150;

export function BingoGrid({
  size,
  cells,
  cellSize,
  lineStrokes = [],
  label,
  id,
  interactive = false,
  cursorIndex = 0,
  onCursorMove,
  cellLabel,
}: BingoGridProps) {
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastRepeatAt = useRef(0);

  const moveCursor = (idx: number) => {
    onCursorMove?.(idx);
    cellRefs.current[idx]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!interactive || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const row = Math.floor(cursorIndex / size);
    const col = cursorIndex % size;
    let next: number | null = null;
    const delta = KEY_DELTAS[key];
    if (delta) {
      // Clamp at the edges — no wrapping, so "am I at the border?" stays clear.
      const r = Math.min(size - 1, Math.max(0, row + delta.dr));
      const c = Math.min(size - 1, Math.max(0, col + delta.dc));
      next = r * size + c;
    } else if (key === "home") {
      next = row * size;
    } else if (key === "end") {
      next = row * size + size - 1;
    } else {
      return;
    }
    e.preventDefault();
    if (e.repeat) {
      const now = Date.now();
      if (now - lastRepeatAt.current < REPEAT_INTERVAL_MS) return;
      lastRepeatAt.current = now;
    } else {
      lastRepeatAt.current = 0;
    }
    if (next !== cursorIndex) moveCursor(next);
  };

  const rows = Array.from({ length: size }, (_, r) =>
    cells.slice(r * size, (r + 1) * size),
  );

  return (
    <div
      className="relative"
      id={id}
      aria-label={interactive ? undefined : label}
      style={{ "--cell": cellSize } as CSSProperties}
    >
      <div
        role={interactive ? "grid" : undefined}
        aria-label={interactive ? label : undefined}
        aria-readonly={interactive ? true : undefined}
        onKeyDown={interactive ? onKeyDown : undefined}
        className="border-3 border-ink grid"
        style={{ gridTemplateColumns: `repeat(${size}, var(--cell))` }}
      >
        {rows.map((rowCells, r) => (
          <div
            key={r}
            role={interactive ? "row" : undefined}
            style={{ display: "contents" }}
          >
            {rowCells.map((cell, c) => {
              const i = r * size + c;
              const isCursor = interactive && i === cursorIndex;
              const state = isCursor
                ? `border-[5px] border-accent shadow-hard-accent relative z-[2] ${cell.marked ? "bg-ink text-paper" : ""}`
                : cell.marked
                  ? "border-[1.5px] border-ink bg-ink text-paper relative"
                  : "border-[1.5px] border-ink";
              return (
                <div
                  key={i}
                  role={interactive ? "gridcell" : undefined}
                  tabIndex={interactive ? (isCursor ? 0 : -1) : undefined}
                  aria-selected={interactive ? isCursor : undefined}
                  aria-label={interactive ? cellLabel?.(i) : undefined}
                  ref={(el) => {
                    cellRefs.current[i] = el;
                  }}
                  onClick={interactive ? () => moveCursor(i) : undefined}
                  className={`flex items-center justify-center font-mono font-bold outline-none ${state}`}
                  style={{
                    width: "var(--cell)",
                    height: "var(--cell)",
                    fontSize: "calc(var(--cell) * 0.4)",
                  }}
                >
                  {cell.value ?? ""}
                  {cell.marked && !isCursor && (
                    <span
                      aria-hidden="true"
                      className="absolute bg-paper"
                      style={{
                        top: "calc(var(--cell) * 0.0625)",
                        right: "calc(var(--cell) * 0.0625)",
                        width: "calc(var(--cell) * 0.125)",
                        height: "calc(var(--cell) * 0.125)",
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {lineStrokes.map((stroke, i) =>
        stroke.type === "diag" || stroke.type === "anti" ? (
          <div
            key={i}
            aria-hidden="true"
            className="absolute bg-accent z-[3] left-1/2 top-1/2"
            style={{
              width: `calc(var(--cell) * ${size} * 1.38)`,
              height: 6,
              transform: `translate(-50%, -50%) rotate(${stroke.type === "diag" ? 45 : -45}deg)`,
            }}
          />
        ) : stroke.type === "row" ? (
          <div
            key={i}
            aria-hidden="true"
            className="absolute bg-accent z-[3]"
            style={{
              left: "calc(var(--cell) * 0.083)",
              right: "calc(var(--cell) * 0.083)",
              top: `calc(var(--cell) * ${stroke.index + 0.5} - 3px)`,
              height: 6,
            }}
          />
        ) : (
          <div
            key={i}
            aria-hidden="true"
            className="absolute bg-accent z-[3]"
            style={{
              top: "calc(var(--cell) * 0.083)",
              bottom: "calc(var(--cell) * 0.083)",
              left: `calc(var(--cell) * ${stroke.index + 0.5} - 3px)`,
              width: 6,
            }}
          />
        ),
      )}
    </div>
  );
}
