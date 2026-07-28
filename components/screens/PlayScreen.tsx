import { BingoGrid, type GridCell } from "@/components/ui/BingoGrid";
import { WordStrip } from "@/components/ui/WordStrip";
import { PlayersPanel } from "@/components/ui/PlayersPanel";
import { CalledList } from "@/components/ui/CalledList";
import { TimerDisplay } from "@/components/ui/TimerDisplay";
import { CallControls } from "@/components/ui/CallControls";
import {
  GRID_SIZE,
  WORD,
  board,
  calledNumbers,
  calledOrder,
  completedLines,
  cursorIndex,
  lineStatus,
  players,
} from "@/lib/mock";

export type PlayVariant = "your-turn" | "waiting";

export function PlayScreen({
  code,
  variant,
}: {
  code: string;
  variant: PlayVariant;
}) {
  const yourTurn = variant === "your-turn";
  // In the waiting mock (1e) you aren't muted; the muted state belongs to 1d.
  const seatList = players.map((p) =>
    p.name === "You" ? { ...p, micOn: !yourTurn } : p,
  );
  const cells: GridCell[] = board.map((value, i) => ({
    value,
    marked: calledNumbers.has(value),
    isCursor: i === cursorIndex,
  }));
  const struck = 2;
  const statusText = (
    <>
      {lineStatus.complete} lines complete. <strong>{lineStatus.hint}</strong>
      {!yourTurn && <> Waiting for Priya to call…</>}
    </>
  );
  const timer = yourTurn
    ? { time: "0:07", fraction: 0.23, alert: true }
    : { time: "0:24", fraction: 0.8, alert: false };

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      {/* ============ Desktop (1d / 1e-in-light) ============ */}
      <div className="hidden xl:flex flex-col flex-1 min-h-0">
        <header className="flex items-stretch border-b-3 border-ink shrink-0">
          <span className="flex items-center px-5 font-extrabold text-lg border-r-3 border-ink font-mono">
            {code}
          </span>
          {yourTurn ? (
            <div className="flex-1 flex items-center gap-4 bg-accent text-paper px-5 py-2 border-r-3 border-ink">
              <span className="text-xl font-extrabold">
                ◆ Your turn — call a number
              </span>
              <span className="border-3 border-danger bg-paper text-danger font-extrabold text-base px-3 py-1 rounded">
                ⊘ You are muted (M)
              </span>
            </div>
          ) : (
            <div className="flex-1 flex items-center gap-4 px-5 py-2 border-r-3 border-ink">
              <span className="text-xl font-extrabold text-ink-soft">
                ▲ Priya’s turn
              </span>
            </div>
          )}
          <TimerDisplay {...timer} />
        </header>
        <div className="grid grid-cols-[240px_1fr_280px] flex-1 min-h-0">
          <PlayersPanel players={seatList} totalLetters={GRID_SIZE} />
          <main className="px-6 py-3 flex flex-col items-center justify-center gap-3 min-h-0">
            <WordStrip
              word={WORD}
              struck={struck}
              size="clamp(36px, 7vh, 72px)"
            />
            <BingoGrid
              size={GRID_SIZE}
              cells={cells}
              cellSize={`min(88px, calc((100dvh - ${yourTurn ? 380 : 280}px) / ${GRID_SIZE}))`}
              lineStrokes={completedLines}
              label={`Your board, ${GRID_SIZE} by ${GRID_SIZE}`}
            />
            <div className="w-full max-w-[600px] bg-surface border-3 border-ink rounded shadow-hard px-4 py-2 text-lg font-bold">
              {statusText}
            </div>
            {yourTurn && <CallControls value="17" />}
          </main>
          <CalledList calls={calledOrder} total={GRID_SIZE * GRID_SIZE} />
        </div>
      </div>

      {/* ============ Mobile stack (1f) ============ */}
      <div className="xl:hidden flex flex-col flex-1 min-h-0 w-full max-w-[420px] mx-auto">
        <header className="flex justify-between items-center px-4 py-2 border-b-3 border-ink shrink-0">
          <span className="font-extrabold text-base font-mono">{code}</span>
          <span
            className={`font-mono font-bold text-xl ${timer.alert ? "text-danger" : ""}`}
          >
            {timer.time}
          </span>
        </header>
        <div className="flex justify-center pt-3 pb-1 px-4">
          <WordStrip
            word={WORD}
            struck={struck}
            size="clamp(28px, 5vh, 48px)"
          />
        </div>
        {yourTurn ? (
          <div className="mx-4 my-2 bg-accent text-paper border-3 border-ink rounded px-4 py-2 text-lg font-extrabold text-center">
            ◆ Your turn — call a number
          </div>
        ) : (
          <div className="mx-4 my-2 bg-surface text-ink-soft border-3 border-ink rounded px-4 py-2 text-lg font-extrabold text-center">
            ▲ Priya’s turn
          </div>
        )}
        <div className="flex justify-center py-1">
          <BingoGrid
            size={GRID_SIZE}
            cells={cells}
            cellSize={`min(64px, calc((100dvh - ${yourTurn ? 400 : 340}px) / ${GRID_SIZE}), calc((100vw - 40px) / ${GRID_SIZE}))`}
            lineStrokes={completedLines}
            label={`Your board, ${GRID_SIZE} by ${GRID_SIZE}`}
          />
        </div>
        <div className="mx-4 my-2 bg-surface border-3 border-ink rounded px-3.5 py-2 text-base font-bold">
          {statusText}
        </div>
        {yourTurn && (
          <div className="mx-4 mb-2">
            <CallControls value="17" compact showConfirm={false} />
          </div>
        )}
        <div className="mt-auto shrink-0">
          <div className="flex justify-between items-center border-t-3 border-ink px-4 py-2.5 text-base font-extrabold">
            <span>
              Players —{" "}
              {seatList.map((p) => `${p.symbol}${p.letters}`).join(" ")}
            </span>
            <span className="text-ink-soft">▸ expand</span>
          </div>
          <div className="flex justify-between items-center border-t-3 border-ink px-4 py-2.5 text-base font-extrabold">
            <span>
              Called — {calledOrder.length} of {GRID_SIZE * GRID_SIZE}
            </span>
            <span className="text-ink-soft">▸ expand</span>
          </div>
        </div>
      </div>
    </div>
  );
}
