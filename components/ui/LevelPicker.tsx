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
  return (
    <div className="flex flex-col gap-2">
      <span className="text-lg font-extrabold">Level</span>
      <div
        role="radiogroup"
        aria-label="Level"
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
              disabled={disabled}
              onClick={() => onSelect?.(size)}
              className={`px-4 py-2.5 text-base ${disabled ? "cursor-default" : "cursor-pointer"} ${i < levels.length - 1 ? "border-r-3 border-ink" : ""} ${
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
