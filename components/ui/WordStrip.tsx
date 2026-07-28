const colors = {
  accent: "bg-accent",
  success: "bg-success",
} as const;

interface WordStripProps {
  word: string;
  struck: number;
  sizePx: number; // letter font size: 104 desktop, 56 mobile, 112 game over
  color?: keyof typeof colors;
}

export function WordStrip({
  word,
  struck,
  sizePx,
  color = "accent",
}: WordStripProps) {
  const large = sizePx >= 100;
  const barHeight = Math.round(sizePx * 0.08);
  const overhang = large ? 6 : 4;
  const gap = large ? 20 : 10;
  const dotted = large ? 6 : 4;
  const struckLetters = word.slice(0, struck).split("").join(", ");
  const label =
    struck >= word.length
      ? `${word}. All ${word.length} letters earned.`
      : `${word}. ${struck} of ${word.length} letters earned${struck > 0 ? `: ${struckLetters}` : ""}.`;

  return (
    <div className="flex items-baseline" style={{ gap }} aria-label={label}>
      {word.split("").map((letter, i) =>
        i < struck ? (
          <span
            key={i}
            aria-hidden="true"
            className="font-extrabold relative leading-none"
            style={{ fontSize: sizePx }}
          >
            {letter}
            <span
              className={`absolute top-1/2 -translate-y-1/2 ${colors[color]}`}
              style={{ left: -overhang, right: -overhang, height: barHeight }}
            />
          </span>
        ) : (
          <span
            key={i}
            aria-hidden="true"
            className="font-extrabold leading-none text-ink-soft"
            style={{
              fontSize: sizePx,
              borderBottom: `${dotted}px dotted var(--color-ink-soft)`,
            }}
          >
            {letter}
          </span>
        ),
      )}
    </div>
  );
}
