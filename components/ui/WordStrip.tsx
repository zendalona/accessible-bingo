const colors = {
  accent: "bg-accent",
  success: "bg-success",
} as const;

interface WordStripProps {
  word: string;
  struck: number;
  // Any CSS length for the letter size, e.g. "clamp(40px, 7vh, 72px)".
  // Strike bar, underline, and gaps scale in em from it.
  size: string;
  color?: keyof typeof colors;
}

export function WordStrip({
  word,
  struck,
  size,
  color = "accent",
}: WordStripProps) {
  const struckLetters = word.slice(0, struck).split("").join(", ");
  const label =
    struck >= word.length
      ? `${word}. All ${word.length} letters earned.`
      : `${word}. ${struck} of ${word.length} letters earned${struck > 0 ? `: ${struckLetters}` : ""}.`;

  return (
    <div
      className="flex items-baseline"
      style={{ fontSize: size, gap: "0.18em" }}
      aria-label={label}
    >
      {word.split("").map((letter, i) =>
        i < struck ? (
          <span
            key={i}
            aria-hidden="true"
            className="font-extrabold relative leading-none"
          >
            {letter}
            <span
              className={`absolute top-1/2 -translate-y-1/2 ${colors[color]}`}
              style={{ left: "-0.055em", right: "-0.055em", height: "0.08em" }}
            />
          </span>
        ) : (
          <span
            key={i}
            aria-hidden="true"
            className="font-extrabold leading-none text-ink-soft"
            style={{ borderBottom: "0.055em dotted var(--color-ink-soft)" }}
          >
            {letter}
          </span>
        ),
      )}
    </div>
  );
}
