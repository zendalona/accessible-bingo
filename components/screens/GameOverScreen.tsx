"use client";

import { Button } from "@/components/ui/Button";
import { WordStrip } from "@/components/ui/WordStrip";
import { MAX_SIZE } from "@/server/bingoGame";
import { SEAT_SYMBOLS, wordForSize } from "@/lib/levels";
import { formatLines, speakLines } from "@/lib/announceText";
import type { useBingoGame } from "@/lib/hooks/useBingoGame";
import type { useGameRoom } from "@/lib/hooks/useGameRoom";
import { useFocusOnMount } from "@/lib/hooks/useFocusOnMount";

export function GameOverScreen({
  code,
  game,
  room,
}: {
  code: string;
  game: ReturnType<typeof useBingoGame>;
  room: ReturnType<typeof useGameRoom>;
}) {
  const { size, word, winner, results, players, playerId } = game;
  const { isHost, rematch } = room;
  const headingRef = useFocusOnMount<HTMLHeadingElement>();

  const winnerSymbol = winner ? SEAT_SYMBOLS[winner.seat] : "";
  const titleText = winner
    ? winner.id === playerId
      ? "You win"
      : `${winner.name} wins`
    : "Game over";

  // Full breakdown arrives with winner_declared; fall back to letter counts.
  const rows = (
    results ??
    players.map((p) => ({
      playerId: p.id,
      name: p.name,
      seat: p.seat,
      letters: p.letters,
      lines: [],
    }))
  )
    .slice()
    .sort((a, b) => b.letters - a.letters);

  const nextSize = size + 1;

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink gap-4 flex-wrap shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">
          BINGO · <span className="font-mono">{code}</span>
        </span>
        <span className="font-bold text-base text-ink-soft">
          Everyone stays in the room
        </span>
      </header>
      <main className="w-full max-w-[880px] mx-auto px-6 py-3 flex-1 min-h-0 flex flex-col justify-center gap-[clamp(8px,2.2vh,20px)] items-center">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-extrabold m-0 text-[clamp(26px,5vh,36px)] outline-none"
        >
          {winnerSymbol && <span aria-hidden="true">{winnerSymbol} </span>}
          {titleText}
        </h1>
        <WordStrip
          word={word}
          struck={word.length}
          size="clamp(48px, 11vh, 96px)"
          color="success"
        />
        <div className="w-full flex flex-col gap-2">
          <h2 className="text-xl font-extrabold m-0">How it ended</h2>
          {rows.map((row) => (
            <div
              key={row.playerId}
              className="flex justify-between items-center border-3 border-ink rounded bg-surface px-5 py-2.5 text-base font-bold gap-4 flex-wrap"
            >
              <span>
                <span aria-hidden="true">{SEAT_SYMBOLS[row.seat]} </span>
                {row.playerId === playerId ? "You" : row.name} — {row.letters}{" "}
                of {size}
              </span>
              <span
                className="text-ink-soft font-mono"
                aria-label={speakLines(row.lines)}
              >
                {formatLines(row.lines)}
              </span>
            </div>
          ))}
        </div>
        <div className="flex gap-5 flex-wrap justify-center items-center">
          <Button
            className="h-[clamp(48px,8vh,64px)] px-10 text-xl"
            softDisabled={!isHost}
            aria-label={isHost ? undefined : "Rematch. Only the host can start it."}
            onClick={() => isHost && rematch()}
          >
            Rematch
          </Button>
          {nextSize <= MAX_SIZE && (
            <Button
              variant="secondary"
              className="h-[clamp(48px,8vh,64px)] px-10 text-xl"
              softDisabled={!isHost}
              aria-label={
                isHost
                  ? undefined
                  : `Next level, ${nextSize} by ${nextSize}, word ${wordForSize(nextSize)}. Only the host can start it.`
              }
              onClick={() => isHost && rematch(nextSize)}
            >
              Next level — {nextSize}×{nextSize} · {wordForSize(nextSize)}
            </Button>
          )}
          {!isHost && (
            <span className="text-base font-bold text-ink-soft">
              The host picks the next game.
            </span>
          )}
        </div>
      </main>
    </div>
  );
}
