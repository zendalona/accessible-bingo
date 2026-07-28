import type { CSSProperties, ReactNode } from "react";

export interface GridCell {
  value?: ReactNode;
  marked?: boolean;
  isCursor?: boolean;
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
}

export function BingoGrid({
  size,
  cells,
  cellSize,
  lineStrokes = [],
  label,
}: BingoGridProps) {
  return (
    <div
      className="relative"
      aria-label={label}
      style={{ "--cell": cellSize } as CSSProperties}
    >
      <div
        className="border-3 border-ink grid"
        style={{ gridTemplateColumns: `repeat(${size}, var(--cell))` }}
      >
        {cells.map((cell, i) => {
          const state = cell.isCursor
            ? `border-[5px] border-accent shadow-hard-accent relative z-[2] ${cell.marked ? "bg-ink text-paper" : ""}`
            : cell.marked
              ? "border-[1.5px] border-ink bg-ink text-paper relative"
              : "border-[1.5px] border-ink";
          return (
            <div
              key={i}
              className={`flex items-center justify-center font-mono font-bold ${state}`}
              style={{
                width: "var(--cell)",
                height: "var(--cell)",
                fontSize: "calc(var(--cell) * 0.4)",
              }}
            >
              {cell.value ?? ""}
              {cell.marked && !cell.isCursor && (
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
