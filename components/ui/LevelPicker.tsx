import { levels } from "@/lib/mock";

export function LevelPicker({ selected }: { selected: number }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-xl font-extrabold">Level</span>
      <div
        role="radiogroup"
        aria-label="Level"
        className="flex border-3 border-ink rounded overflow-hidden w-fit"
      >
        {levels.map(({ level, grid, word }, i) => {
          const isSelected = level === selected;
          return (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`px-5 py-3.5 text-lg cursor-pointer ${i < levels.length - 1 ? "border-r-3 border-ink" : ""} ${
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
