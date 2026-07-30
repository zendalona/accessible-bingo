"use client";

import { useState } from "react";
import { BingoGrid } from "@/components/ui/BingoGrid";
import { WordStrip } from "@/components/ui/WordStrip";
import { PlayersPanel } from "@/components/ui/PlayersPanel";
import { CalledList } from "@/components/ui/CalledList";
import { CallConfirmDialog } from "@/components/ui/CallConfirmDialog";
import type { SeatPlayer } from "@/components/ui/PlayerCard";
import { SEAT_SYMBOLS } from "@/lib/levels";
import type { useBingoGame } from "@/lib/hooks/useBingoGame";
import { useGridCursor } from "@/lib/hooks/useGridCursor";
import { useFocusOnMount } from "@/lib/hooks/useFocusOnMount";
import { useAudioRoom } from "@/lib/hooks/useAudioRoom";
import { focusBoardCell } from "@/lib/focusBoard";
import { announce } from "@/lib/announcer";

/**
 * With the number input gone, the board IS the input — so say how to use it.
 * aria-hidden because both routes are already in the grid's own label; this
 * text exists for sighted mouse users, who have no other cue.
 */
function CallHint() {
  return (
    <div
      aria-hidden="true"
      className="w-full max-w-150 text-base font-bold text-ink-soft text-center"
    >
      Double-click a number to call it — or move with the arrow keys and press
      Enter.
    </div>
  );
}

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
    board,
    players,
    playerId,
    isMyTurn,
    currentPlayer,
    completeCount,
    lineHint,
    callHistory,
    calledNumbers,
    callNumber,
  } = game;

  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const cursor = useGridCursor(size, board);
  const [playersOpen, setPlayersOpen] = useState(false);
  const [calledOpen, setCalledOpen] = useState(false);
  const [pendingIdx, setPendingIdx] = useState<number | null>(null);

  const total = size * size;
  const mySymbol = SEAT_SYMBOLS[players.find((p) => p.id === playerId)?.seat ?? 0];
  const turnSymbol = currentPlayer ? SEAT_SYMBOLS[currentPlayer.seat] : "•";
  const turnLabel = (
    <>
      <span aria-hidden="true">{isMyTurn ? mySymbol : turnSymbol} </span>
      {isMyTurn
        ? "Your turn — call a number"
        : `${currentPlayer?.name ?? "…"}’s turn`}
    </>
  );

  const voice = useAudioRoom();
  const voiceById = new Map(voice.participants.map((p) => [p.id, p]));
  const seatList: SeatPlayer[] = players.map((p) => ({
    id: p.id,
    symbol: SEAT_SYMBOLS[p.seat],
    name: p.id === playerId ? "You" : p.name,
    letters: p.letters,
    micOn: voiceById.get(p.id)?.micOn ?? false,
    speaking: voiceById.get(p.id)?.speaking,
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

  // Enter or double-click on a cell. Blocked activations say why rather than
  // opening a dialog that can only be cancelled — one keystroke, one answer.
  const activateCell = (idx: number) => {
    if (!board) return;
    if (!isMyTurn) {
      announce(
        `Not your turn. Waiting for ${currentPlayer?.name ?? "the other player"} to call.`,
        "assertive",
      );
      return;
    }
    const number = board[idx];
    if (calledNumbers.includes(number)) {
      announce(`Number ${number} has already been called.`, "assertive");
      return;
    }
    setPendingIdx(idx);
  };

  // Focus lands in the dialog while it is open; put it back on the cell the
  // player was working on, either way it closes.
  const closePending = () => {
    setPendingIdx(null);
    focusBoardCell();
  };

  const confirmPending = () => {
    if (pendingIdx !== null && board) callNumber(board[pendingIdx]);
    closePending();
  };

  const gridProps = {
    size,
    cells,
    lineStrokes,
    label: `Your board, ${size} by ${size}. Arrow keys to move, Enter to call the selected number.`,
    interactive: true,
    cursorIndex: cursor.cursorIndex,
    onCursorMove: cursor.onCursorMove,
    cellLabel: cursor.cellLabel,
    onActivate: activateCell,
  };

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <h1 ref={headingRef} tabIndex={-1} className="sr-only">
        Game on — room {code}
      </h1>
      <a
        href="#board-desktop"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          focusBoardCell();
        }}
      >
        Skip to your board
      </a>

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
              {...gridProps}
              id="board-desktop"
              cellSize={`min(88px, calc((100dvh - ${isMyTurn ? 330 : 280}px) / ${size}))`}
            />
            <div className="w-full max-w-150 bg-surface border-3 border-ink rounded shadow-hard px-4 py-2 text-lg font-bold">
              {statusText}
            </div>
            {isMyTurn && <CallHint />}
          </main>
          <CalledList calls={callHistory} total={total} />
        </div>
      </div>

      {/* ============ Mobile stack (1f) ============ */}
      <div className="xl:hidden flex flex-col flex-1 min-h-0 w-full max-w-105 mx-auto">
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
            {...gridProps}
            cellSize={`min(64px, calc((100dvh - ${isMyTurn ? 370 : 340}px) / ${size}), calc((100vw - 40px) / ${size}))`}
          />
        </div>
        <div className="mx-4 my-2 bg-surface border-3 border-ink rounded px-3.5 py-2 text-base font-bold">
          {statusText}
        </div>
        {isMyTurn && (
          <div className="mx-4 mb-2">
            <CallHint />
          </div>
        )}
        <div className="mt-auto shrink-0 min-h-0 overflow-y-auto">
          <button
            type="button"
            aria-expanded={playersOpen}
            aria-label={`Players — ${seatList
              .map((p) => `${p.name}, ${p.letters} letters`)
              .join("; ")}`}
            onClick={() => setPlayersOpen((v) => !v)}
            className="w-full flex justify-between items-center border-t-3 border-ink px-4 py-2.5 text-base font-extrabold bg-transparent cursor-pointer"
          >
            <span aria-hidden="true">
              Players —{" "}
              {seatList.map((p) => `${p.symbol}${p.letters}`).join(" ")}
            </span>
            <span className="text-ink-soft" aria-hidden="true">
              {playersOpen ? "▾ collapse" : "▸ expand"}
            </span>
          </button>
          {playersOpen && <PlayersPanel players={seatList} totalLetters={size} />}
          <button
            type="button"
            aria-expanded={calledOpen}
            aria-label={`Called numbers — ${callHistory.length} of ${total}${
              callHistory.length
                ? `. Most recent: ${callHistory[callHistory.length - 1].n}`
                : ""
            }`}
            onClick={() => setCalledOpen((v) => !v)}
            className="w-full flex justify-between items-center border-t-3 border-ink px-4 py-2.5 text-base font-extrabold bg-transparent cursor-pointer"
          >
            <span>
              Called — {callHistory.length} of {total}
            </span>
            <span className="text-ink-soft" aria-hidden="true">
              {calledOpen ? "▾ collapse" : "▸ expand"}
            </span>
          </button>
          {calledOpen && <CalledList calls={callHistory} total={total} />}
        </div>
      </div>

      {/* One dialog for both layouts — only one grid is ever displayed. */}
      <CallConfirmDialog
        index={pendingIdx}
        board={board}
        size={size}
        onConfirm={confirmPending}
        onCancel={closePending}
      />
    </div>
  );
}
