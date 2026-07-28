import type { ReactNode } from "react";

export interface GridCell {
  value?: ReactNode;
  marked?: boolean;
  isCursor?: boolean;
}

export interface LineStroke {
  type: "row" | "col";
  index: number; // 0-based row/column index
}

interface BingoGridProps {
  size: number;
  cells: GridCell[];
  cellPx: number;
  lineStrokes?: LineStroke[];
  label?: string;
}

export function BingoGrid({
  size,
  cells,
  cellPx,
  lineStrokes = [],
  label,
}: BingoGridProps) {
  const compact = cellPx < 90;
  const fontSize = compact ? 24 : cellPx >= 96 ? 38 : 34;
  const cornerSize = compact ? 9 : 12;
  const cornerOffset = compact ? 4 : 6;
  const strokeThickness = compact ? 5 : 6;
  const strokeInset = compact ? 5 : 8;
  const cursorShadow = compact ? "shadow-hard-accent-sm" : "shadow-hard-accent";

  return (
    <div className="relative" aria-label={label}>
      <div
        className="border-3 border-ink grid"
        style={{ gridTemplateColumns: `repeat(${size}, ${cellPx}px)` }}
      >
        {cells.map((cell, i) => {
          const base =
            "flex items-center justify-center font-mono font-bold";
          const state = cell.isCursor
            ? `border-[5px] border-accent ${cursorShadow} relative z-[2] ${cell.marked ? "bg-ink text-paper" : ""}`
            : cell.marked
              ? "border-[1.5px] border-ink bg-ink text-paper relative"
              : "border-[1.5px] border-ink";
          return (
            <div
              key={i}
              className={`${base} ${state}`}
              style={{ width: cellPx, height: cellPx, fontSize }}
            >
              {cell.value ?? ""}
              {cell.marked && !cell.isCursor && (
                <span
                  aria-hidden="true"
                  className="absolute bg-paper"
                  style={{
                    top: cornerOffset,
                    right: cornerOffset,
                    width: cornerSize,
                    height: cornerSize,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      {lineStrokes.map((stroke, i) =>
        stroke.type === "row" ? (
          <div
            key={i}
            aria-hidden="true"
            className="absolute bg-accent z-[3]"
            style={{
              left: strokeInset,
              right: strokeInset,
              top: cellPx * (stroke.index + 0.5) - strokeThickness / 2,
              height: strokeThickness,
            }}
          />
        ) : (
          <div
            key={i}
            aria-hidden="true"
            className="absolute bg-accent z-[3]"
            style={{
              top: strokeInset,
              bottom: strokeInset,
              left: cellPx * (stroke.index + 0.5) - strokeThickness / 2,
              width: strokeThickness,
            }}
          />
        ),
      )}
    </div>
  );
}
