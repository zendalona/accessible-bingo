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
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center px-10 py-5 border-b-3 border-ink gap-4 flex-wrap">
        <span className="font-extrabold text-[22px] tracking-[0.04em]">
          BINGO · <span className="font-mono">{code}</span>
        </span>
        <span className="font-bold text-lg text-success">
          🎙 Voice chat still connected
        </span>
      </header>
      <main className="w-full max-w-[880px] mx-auto px-6 pt-16 pb-20 flex flex-col gap-10 items-center">
        <h1 className="text-5xl font-extrabold m-0">▲ Priya wins</h1>
        <div className="overflow-x-auto max-w-full">
          <WordStrip
            word={WORD}
            struck={WORD.length}
            sizePx={112}
            color="success"
          />
        </div>
        <div className="w-full flex flex-col gap-3">
          <h2 className="text-2xl font-extrabold m-0">How it ended</h2>
          {gameOverRows.map((row) => (
            <div
              key={row.label}
              className="flex justify-between items-center border-3 border-ink rounded bg-surface px-6 py-4 text-[19px] font-bold gap-4 flex-wrap"
            >
              <span>{row.label}</span>
              <span className="text-ink-soft font-mono">{row.detail}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-6 flex-wrap justify-center">
          <Button className="h-24 px-14 text-[26px]" onClick={onRematch}>
            Rematch
          </Button>
          <Button
            variant="secondary"
            className="h-24 px-14 text-[26px]"
            onClick={onNextLevel}
          >
            Next level — 6×6 · WINNER
          </Button>
        </div>
      </main>
    </div>
  );
}
