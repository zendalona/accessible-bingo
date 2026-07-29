"use client";

import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { BingoGrid } from "@/components/ui/BingoGrid";
import type { useBingoGame } from "@/lib/hooks/useBingoGame";
import { useFocusOnMount } from "@/lib/hooks/useFocusOnMount";
import { useGridCursor } from "@/lib/hooks/useGridCursor";

export function SetupScreen({
  code,
  game,
}: {
  code: string;
  game: ReturnType<typeof useBingoGame>;
}) {
  const { size, cells, players, submitted, board, markedIndices } = game;
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const cursor = useGridCursor(size, board, markedIndices);
  const total = size * size;
  const readyCount = players.filter((p) => p.ready).length;

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink gap-4 flex-wrap shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">
          BINGO · <span className="font-mono">{code}</span>
        </span>
        <span className="font-bold text-base text-ink-soft">
          Set up your board · {readyCount} of {players.length} ready
        </span>
      </header>
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-center gap-8 px-6 py-4">
        <BingoGrid
          size={size}
          cells={cells}
          cellSize={`min(88px, calc((100dvh - 160px) / ${size}))`}
          label={`Your board, ${size} by ${size}. Use W A S D or arrow keys to move.`}
          interactive
          cursorIndex={cursor.cursorIndex}
          onCursorMove={cursor.onCursorMove}
          cellLabel={cursor.cellLabel}
        />
        <div className="flex flex-col gap-4 w-full max-w-[480px]">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-extrabold m-0 outline-none"
          >
            Fill your {size}×{size} board
          </h1>
          <div className="flex gap-3 items-center flex-wrap">
            <Button
              className="h-12 px-6 text-lg"
              disabled={submitted}
              onClick={game.regenerateBoard}
            >
              Fill randomly
            </Button>
            <Button
              variant="secondary"
              className="h-12 px-5 text-base"
              disabled={submitted}
              onClick={game.regenerateBoard}
            >
              Shuffle again
            </Button>
          </div>
          <span className="text-base font-bold text-ink-soft">
            Your arrangement stays secret — shuffle until it feels right.
          </span>
          <div
            role="status"
            className="text-lg font-extrabold bg-surface border-3 border-ink rounded px-4 py-2 shadow-hard w-fit"
          >
            {submitted
              ? "Board submitted ✓"
              : `Board filled · ${total} of ${total}`}
          </div>
          <Panel className="px-4 py-3 flex flex-col gap-2">
            <span className="text-base font-extrabold">
              Remaining numbers — 0 left
            </span>
            <span className="text-base font-bold text-ink-soft">
              All numbers placed.
            </span>
          </Panel>
          <Button
            disabled={submitted}
            className="h-12 px-8 text-lg w-fit"
            onClick={game.submitBoard}
          >
            {submitted ? "Waiting for others…" : "Ready"}
          </Button>
        </div>
      </main>
    </div>
  );
}
