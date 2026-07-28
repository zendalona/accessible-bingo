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
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink gap-4 flex-wrap shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">
          BINGO · <span className="font-mono">{code}</span>
        </span>
        <span className="font-bold text-base text-ink-soft">
          Set up your board · 1 of 3 ready
        </span>
      </header>
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-center gap-8 px-6 py-4">
        <BingoGrid
          size={GRID_SIZE}
          cells={cells}
          cellSize={`min(88px, calc((100dvh - 160px) / ${GRID_SIZE}))`}
          label="Your board, 5 by 5, entering numbers"
        />
        <div className="flex flex-col gap-4 w-full max-w-[480px]">
          <h1 className="text-3xl font-extrabold m-0">Fill your 5×5 board</h1>
          <div className="flex gap-3 items-center flex-wrap">
            <Button className="h-12 px-6 text-lg">Fill randomly</Button>
            <Button variant="secondary" className="h-12 px-5 text-base">
              Shuffle again
            </Button>
          </div>
          <span className="text-base font-bold text-ink-soft">
            or continue entering manually on the board
          </span>
          <div
            role="status"
            className="text-lg font-extrabold bg-surface border-3 border-ink rounded px-4 py-2 shadow-hard w-fit"
          >
            Cell 7 of 25 · Row 2, Column 2
          </div>
          <Panel className="px-4 py-3 flex flex-col gap-2">
            <span className="text-base font-extrabold">
              Remaining numbers — {setupRemaining.length} left
            </span>
            <div className="flex flex-wrap gap-1.5 font-mono font-bold text-base">
              {setupRemaining.map((n) => (
                <span
                  key={n}
                  className="border-3 border-ink rounded px-2 py-0.5"
                >
                  {n}
                </span>
              ))}
            </div>
          </Panel>
          <Button disabled className="h-12 px-8 text-lg w-fit">
            Ready — board incomplete
          </Button>
        </div>
      </main>
    </div>
  );
}
