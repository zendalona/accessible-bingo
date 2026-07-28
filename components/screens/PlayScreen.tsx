"use client";

import { BingoGrid } from "@/components/ui/BingoGrid";
import { WordStrip } from "@/components/ui/WordStrip";
import { PlayersPanel } from "@/components/ui/PlayersPanel";
import { CalledList } from "@/components/ui/CalledList";
import { CallControls } from "@/components/ui/CallControls";
import type { SeatPlayer } from "@/components/ui/PlayerCard";
import { SEAT_SYMBOLS } from "@/lib/levels";
import type { useBingoGame } from "@/lib/hooks/useBingoGame";

export function PlayScreen({
  code,
  game,
}: {
  code: string;
  game: ReturnType<typeof useBingoGame>;
}) {
  const {
    size,
    word,
    letters,
    cells,
    lineStrokes,
    players,
    playerId,
    isMyTurn,
    currentPlayer,
    completeCount,
    lineHint,
    callHistory,
    callNumber,
  } = game;

  const total = size * size;
  const mySymbol = SEAT_SYMBOLS[players.find((p) => p.id === playerId)?.seat ?? 0];
  const turnSymbol = currentPlayer ? SEAT_SYMBOLS[currentPlayer.seat] : "•";
  const turnLabel = isMyTurn
    ? `${mySymbol} Your turn — call a number`
    : `${turnSymbol} ${currentPlayer?.name ?? "…"}’s turn`;

  const seatList: SeatPlayer[] = players.map((p) => ({
    symbol: SEAT_SYMBOLS[p.seat],
    name: p.id === playerId ? "You" : p.name,
    letters: p.letters,
    micOn: true,
    connected: p.connected,
  }));

  const statusText = (
    <>
      {completeCount} {completeCount === 1 ? "line" : "lines"} complete.{" "}
      <strong>{lineHint}</strong>
      {!isMyTurn && currentPlayer && (
        <> Waiting for {currentPlayer.name} to call…</>
      )}
    </>
  );

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      {/* ============ Desktop (1d / 1e-in-light) ============ */}
      <div className="hidden xl:flex flex-col flex-1 min-h-0">
        <header className="flex items-stretch border-b-3 border-ink shrink-0">
          <span className="flex items-center px-5 font-extrabold text-lg border-r-3 border-ink font-mono">
            {code}
          </span>
          {isMyTurn ? (
            <div className="flex-1 flex items-center gap-4 bg-accent text-paper px-5 py-3">
              <span className="text-xl font-extrabold">{turnLabel}</span>
            </div>
          ) : (
            <div className="flex-1 flex items-center gap-4 px-5 py-3">
              <span className="text-xl font-extrabold text-ink-soft">
                {turnLabel}
              </span>
            </div>
          )}
        </header>
        <div className="grid grid-cols-[240px_1fr_280px] flex-1 min-h-0">
          <PlayersPanel players={seatList} totalLetters={size} />
          <main className="px-6 py-3 flex flex-col items-center justify-center gap-3 min-h-0">
            <WordStrip
              word={word}
              struck={letters}
              size="clamp(36px, 7vh, 72px)"
            />
            <BingoGrid
              size={size}
              cells={cells}
              cellSize={`min(88px, calc((100dvh - ${isMyTurn ? 380 : 280}px) / ${size}))`}
              lineStrokes={lineStrokes}
              label={`Your board, ${size} by ${size}`}
            />
            <div className="w-full max-w-[600px] bg-surface border-3 border-ink rounded shadow-hard px-4 py-2 text-lg font-bold">
              {statusText}
            </div>
            {isMyTurn && <CallControls max={total} onCall={callNumber} />}
          </main>
          <CalledList calls={callHistory} total={total} />
        </div>
      </div>

      {/* ============ Mobile stack (1f) ============ */}
      <div className="xl:hidden flex flex-col flex-1 min-h-0 w-full max-w-[420px] mx-auto">
        <header className="flex justify-between items-center px-4 py-2 border-b-3 border-ink shrink-0">
          <span className="font-extrabold text-base font-mono">{code}</span>
        </header>
        <div className="flex justify-center pt-3 pb-1 px-4">
          <WordStrip word={word} struck={letters} size="clamp(28px, 5vh, 48px)" />
        </div>
        {isMyTurn ? (
          <div className="mx-4 my-2 bg-accent text-paper border-3 border-ink rounded px-4 py-2 text-lg font-extrabold text-center">
            {turnLabel}
          </div>
        ) : (
          <div className="mx-4 my-2 bg-surface text-ink-soft border-3 border-ink rounded px-4 py-2 text-lg font-extrabold text-center">
            {turnLabel}
          </div>
        )}
        <div className="flex justify-center py-1">
          <BingoGrid
            size={size}
            cells={cells}
            cellSize={`min(64px, calc((100dvh - ${isMyTurn ? 400 : 340}px) / ${size}), calc((100vw - 40px) / ${size}))`}
            lineStrokes={lineStrokes}
            label={`Your board, ${size} by ${size}`}
          />
        </div>
        <div className="mx-4 my-2 bg-surface border-3 border-ink rounded px-3.5 py-2 text-base font-bold">
          {statusText}
        </div>
        {isMyTurn && (
          <div className="mx-4 mb-2">
            <CallControls max={total} onCall={callNumber} compact />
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
              Called — {callHistory.length} of {total}
            </span>
            <span className="text-ink-soft">▸ expand</span>
          </div>
        </div>
      </div>
    </div>
  );
}
