"use client";

import { useCallback, useEffect, useMemo } from "react";
import type { LineDescriptor } from "@/server/types";
import { evaluate, generateBoard, type NearLine } from "@/server/bingoGame";
import type { GridCell, LineStroke } from "@/components/ui/BingoGrid";
import { SEAT_SYMBOLS, wordForSize } from "@/lib/levels";
import { playSound } from "@/lib/audio";
import { getOrCreatePlayerId } from "@/lib/player";
import { useGameStore } from "@/lib/gameStore";
import { useBingoSocket } from "./useBingoSocket";

function lineLabel(line: LineDescriptor): string {
  switch (line.type) {
    case "row":
      return `Row ${line.index + 1}`;
    case "col":
      return `Column ${line.index + 1}`;
    case "diag":
      return "The diagonal";
    case "anti":
      return "The other diagonal";
  }
}

function hintFromNearest(nearest: NearLine[]): string {
  const best = nearest[0];
  if (!best) return "";
  const numbers =
    best.missing.length <= 3
      ? best.missing.join(" and ")
      : `${best.missing.length} more numbers`;
  return `${lineLabel(best.line)} needs ${numbers}.`;
}

/** "rows 1·4, cols 2·5, diagonal ↘" — the game-over breakdown format. */
export function formatLines(lines: LineDescriptor[]): string {
  const rows = lines.filter((l) => l.type === "row").map((l) => l.index + 1);
  const cols = lines.filter((l) => l.type === "col").map((l) => l.index + 1);
  const parts: string[] = [];
  if (rows.length) parts.push(`${rows.length === 1 ? "row" : "rows"} ${rows.join("·")}`);
  if (cols.length) parts.push(`${cols.length === 1 ? "col" : "cols"} ${cols.join("·")}`);
  if (lines.some((l) => l.type === "diag")) parts.push("diagonal ↘");
  if (lines.some((l) => l.type === "anti")) parts.push("diagonal ↗");
  return parts.join(", ") || "no lines";
}

/**
 * Everything the game screens render, derived from server state.
 * The client recomputes marks/lines locally with the same pure engine for
 * instant feedback, but only ever displays server-provided facts.
 */
export function useBingoGame() {
  const { socket } = useBingoSocket();
  const snapshot = useGameStore((s) => s.snapshot);
  const yourBoard = useGameStore((s) => s.yourBoard);
  const draftBoard = useGameStore((s) => s.draftBoard);
  const results = useGameStore((s) => s.results);

  const playerId = typeof window !== "undefined" ? getOrCreatePlayerId() : "";
  const size = snapshot?.size ?? 5;
  const word = wordForSize(size);
  const status = snapshot?.status;
  const players = useMemo(() => snapshot?.players ?? [], [snapshot?.players]);
  const me = players.find((p) => p.id === playerId);
  const submitted = status === "setup" && me?.ready === true;

  // During setup the draft is local; once submitted the server's copy rules.
  const board = yourBoard ?? draftBoard;

  const calledSet = useMemo(
    () => new Set(snapshot?.calledNumbers ?? []),
    [snapshot?.calledNumbers],
  );

  const evaluation = useMemo(
    () => (board ? evaluate(board, calledSet, size) : null),
    [board, calledSet, size],
  );

  const cells: GridCell[] = useMemo(
    () =>
      board?.map((value, i) => ({
        value,
        marked: evaluation?.markedIndices.has(i) ?? false,
      })) ?? [],
    [board, evaluation],
  );

  const lineStrokes: LineStroke[] = useMemo(
    () =>
      evaluation?.completedLines.map((l) => ({ type: l.type, index: l.index })) ??
      [],
    [evaluation],
  );

  // Explicit shuffle (button press) gets its earcon; the automatic first
  // fill on entering setup stays silent under the game-start sound.
  const regenerateBoard = useCallback(() => {
    useGameStore.getState().setDraftBoard(generateBoard(size));
    playSound("board-shuffled");
  }, [size]);

  useEffect(() => {
    if (status === "setup" && !draftBoard && !submitted) {
      useGameStore.getState().setDraftBoard(generateBoard(size));
    }
  }, [status, draftBoard, submitted, size]);

  const submitBoard = useCallback(() => {
    const draft = useGameStore.getState().draftBoard;
    if (draft) socket.emit("submit_board", { board: draft });
  }, [socket]);

  const callNumber = useCallback(
    (number: number) => socket.emit("call_number", { number }),
    [socket],
  );

  const currentPlayer = players.find((p) => p.seat === snapshot?.currentTurnSeat);
  const isMyTurn =
    status === "playing" && me !== undefined && me.seat === snapshot?.currentTurnSeat;

  const callHistory = useMemo(
    () =>
      (snapshot?.callHistory ?? []).map((call) => {
        const caller = players.find((p) => p.id === call.playerId);
        return {
          n: call.number,
          symbol: caller ? SEAT_SYMBOLS[caller.seat] : "•",
          name: caller ? (caller.id === playerId ? "You" : caller.name) : "?",
        };
      }),
    [snapshot?.callHistory, players, playerId],
  );

  const winner = players.find((p) => p.id === snapshot?.winnerId);

  return {
    size,
    word,
    status,
    players,
    playerId,
    me,
    board,
    cells,
    lineStrokes,
    letters: evaluation?.letters ?? 0,
    completeCount: evaluation?.completedLines.length ?? 0,
    lineHint: evaluation ? hintFromNearest(evaluation.nearest) : "",
    calledNumbers: snapshot?.calledNumbers ?? [],
    callHistory,
    currentPlayer,
    isMyTurn,
    submitted,
    winner,
    results,
    regenerateBoard,
    submitBoard,
    callNumber,
  };
}
