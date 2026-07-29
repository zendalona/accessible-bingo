"use client";

import { useCallback, useEffect, useMemo } from "react";
import { evaluate, generateBoard } from "@/server/bingoGame";
import type { GridCell, LineStroke } from "@/components/ui/BingoGrid";
import { SEAT_SYMBOLS, wordForSize } from "@/lib/levels";
import { playSound } from "@/lib/audio";
import { announce } from "@/lib/announcer";
import { hintFromNearest } from "@/lib/announceText";
import { getOrCreatePlayerId } from "@/lib/player";
import { useGameStore } from "@/lib/gameStore";
import { useBingoSocket } from "./useBingoSocket";

const EMPTY_MARKS: ReadonlySet<number> = new Set();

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
    announce("Board shuffled.", "polite");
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
    markedIndices: evaluation?.markedIndices ?? EMPTY_MARKS,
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
