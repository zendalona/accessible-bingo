import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { BingoGrid, type GridCell } from "@/components/ui/BingoGrid";
import {
  GRID_SIZE,
  setupEntered,
  setupCursorIndex,
  setupRemaining,
} from "@/lib/mock";

export function SetupScreen({ code }: { code: string }) {
  const cells: GridCell[] = Array.from(
    { length: GRID_SIZE * GRID_SIZE },
    (_, i) => {
      if (i < setupEntered.length) return { value: setupEntered[i] };
      if (i === setupCursorIndex)
        return {
          value: <span className="text-ink-soft">_</span>,
          isCursor: true,
        };
      return {};
    },
  );

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center px-10 py-5 border-b-3 border-ink gap-4 flex-wrap">
        <span className="font-extrabold text-[22px] tracking-[0.04em]">
          BINGO · <span className="font-mono">{code}</span>
        </span>
        <span className="font-bold text-lg text-ink-soft">
          Set up your board · 1 of 3 ready
        </span>
      </header>
      <main className="w-full max-w-[960px] mx-auto px-6 pt-12 pb-16 flex flex-col gap-8 items-center">
        <h1 className="text-4xl font-extrabold m-0">Fill your 5×5 board</h1>
        <div className="flex gap-5 items-center flex-wrap justify-center">
          <Button className="h-20 px-10 text-2xl">Fill randomly</Button>
          <Button variant="secondary" className="h-20 px-8 text-[22px]">
            Shuffle again
          </Button>
          <span className="text-lg font-bold text-ink-soft">
            or continue entering manually ↓
          </span>
        </div>
        <div
          role="status"
          className="text-2xl font-extrabold bg-surface border-3 border-ink rounded px-7 py-3.5 shadow-hard"
        >
          Cell 7 of 25 · Row 2, Column 2
        </div>
        <BingoGrid
          size={GRID_SIZE}
          cells={cells}
          cellPx={92}
          label="Your board, 5 by 5, entering numbers"
        />
        <Panel className="w-full max-w-[760px] px-6 py-5 flex flex-col gap-3">
          <span className="text-lg font-extrabold">
            Remaining numbers — {setupRemaining.length} left
          </span>
          <div className="flex flex-wrap gap-2 font-mono font-bold text-xl">
            {setupRemaining.map((n) => (
              <span key={n} className="border-3 border-ink rounded px-2.5 py-1">
                {n}
              </span>
            ))}
          </div>
        </Panel>
        <Button disabled className="h-20 px-16 text-2xl">
          Ready — board incomplete
        </Button>
      </main>
    </div>
  );
}
