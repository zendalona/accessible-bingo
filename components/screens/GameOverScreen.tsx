import { Button } from "@/components/ui/Button";
import { WordStrip } from "@/components/ui/WordStrip";
import { WORD, gameOverRows } from "@/lib/mock";

export function GameOverScreen({
  code,
  onRematch,
  onNextLevel,
}: {
  code: string;
  onRematch?: () => void;
  onNextLevel?: () => void;
}) {
  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink gap-4 flex-wrap shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">
          BINGO · <span className="font-mono">{code}</span>
        </span>
        <span className="font-bold text-base text-success">
          🎙 Voice chat still connected
        </span>
      </header>
      <main className="w-full max-w-[880px] mx-auto px-6 py-4 flex-1 min-h-0 flex flex-col justify-center gap-5 items-center">
        <h1 className="text-4xl font-extrabold m-0">▲ Priya wins</h1>
        <WordStrip
          word={WORD}
          struck={WORD.length}
          size="clamp(48px, 11vh, 96px)"
          color="success"
        />
        <div className="w-full flex flex-col gap-2">
          <h2 className="text-xl font-extrabold m-0">How it ended</h2>
          {gameOverRows.map((row) => (
            <div
              key={row.label}
              className="flex justify-between items-center border-3 border-ink rounded bg-surface px-5 py-2.5 text-base font-bold gap-4 flex-wrap"
            >
              <span>{row.label}</span>
              <span className="text-ink-soft font-mono">{row.detail}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-5 flex-wrap justify-center">
          <Button className="h-16 px-10 text-xl" onClick={onRematch}>
            Rematch
          </Button>
          <Button
            variant="secondary"
            className="h-16 px-10 text-xl"
            onClick={onNextLevel}
          >
            Next level — 6×6 · WINNER
          </Button>
        </div>
      </main>
    </div>
  );
}
