"use client";

import { useRef, useState } from "react";
import { levels } from "@/lib/levels";

export function LevelPicker({
  selectedSize,
  onSelect,
  disabled = false,
}: {
  selectedSize: number;
  /** Host-only; omit to render read-only. */
  onSelect?: (size: number) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = Math.max(
    0,
    levels.findIndex((l) => l.size === selectedSize),
  );

  // Non-hosts may still read the levels, so the group stays in the tab order
  // and arrows move focus — `aria-readonly` says selection is not theirs to
  // make. Native `disabled` would hide the whole group from keyboard users.
  const readOnly = disabled || !onSelect;
  const [reviewIndex, setReviewIndex] = useState(selectedIndex);
  const activeIndex = readOnly ? reviewIndex : selectedIndex;

  const moveTo = (next: number) => {
    if (readOnly) setReviewIndex(next);
    else onSelect?.(levels[next].size);
    refs.current[next]?.focus();
  };

  // Roving tabindex: the group is one Tab stop, arrows move within it.
  const onKeyDown = (e: React.KeyboardEvent) => {
    let next: number;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      next = (activeIndex + 1) % levels.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      next = (activeIndex - 1 + levels.length) % levels.length;
    } else {
      return;
    }
    e.preventDefault();
    moveTo(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-lg font-extrabold">Level</span>
      <div
        role="radiogroup"
        aria-label={readOnly ? "Level, chosen by the host" : "Level"}
        aria-readonly={readOnly || undefined}
        onKeyDown={onKeyDown}
        className="flex border-3 border-ink rounded overflow-hidden w-fit flex-wrap"
      >
        {levels.map(({ level, size, grid, word }, i) => {
          const isSelected = size === selectedSize;
          return (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`Level ${level}, ${size} by ${size}, word ${word}`}
              tabIndex={i === activeIndex ? 0 : -1}
              ref={(el) => {
                refs.current[i] = el;
              }}
              onClick={() => moveTo(i)}
              className={`px-4 py-2.5 text-base ${readOnly ? "cursor-default" : "cursor-pointer"} ${i < levels.length - 1 ? "border-r-3 border-ink" : ""} ${
                isSelected
                  ? "font-extrabold bg-ink text-paper"
                  : "font-bold bg-transparent text-ink"
              }`}
            >
              {level} · {grid}
              {isSelected ? ` — ${word} ✓` : ""}
            </button>
          );
        })}
      </div>
    </div>
  );
}
