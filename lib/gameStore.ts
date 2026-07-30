import { create } from "zustand";
import type {
  GameError,
  PlayerResult,
  RoomSnapshot,
} from "@/server/types";
import { handleSnapshotAudio } from "@/lib/audio";
import { announce, handleSnapshotSpeech } from "@/lib/announcer";
import { speakLines } from "@/lib/announceText";

// All room/game state lives here, written only by socket listeners and acks.
// Components read through the hooks — business logic stays out of JSX.

interface GameStoreState {
  /**
   * The signed-in player's id, so non-React code (the socket listeners below)
   * can tell "you" from "them". Resolved on the server and seeded once, just
   * before the socket connects — the server is still the only authority on who
   * you are; this is purely for rendering and speech.
   */
  viewerId: string | null;
  snapshot: RoomSnapshot | null;
  /** Your own board as confirmed by the server (never anyone else's). */
  yourBoard: number[] | null;
  /** Locally generated board during setup, before submit_board. */
  draftBoard: number[] | null;
  /** Winner breakdown from winner_declared. */
  results: PlayerResult[] | null;
  lastError: GameError | null;
  /** Join failure for the current room page (room not found / full / started). */
  joinError: GameError | null;

  setViewer: (id: string) => void;
  applySnapshot: (snap: RoomSnapshot) => void;
  setDraftBoard: (board: number[] | null) => void;
  setResults: (results: PlayerResult[]) => void;
  setError: (error: GameError) => void;
  clearError: () => void;
  setJoinError: (error: GameError | null) => void;
  reset: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  viewerId: null,
  snapshot: null,
  yourBoard: null,
  draftBoard: null,
  results: null,
  lastError: null,
  joinError: null,

  setViewer: (id) => set({ viewerId: id }),

  applySnapshot: (snap) => {
    const prev = get().snapshot;
    // Earcons and speech are derived from the server-state diff, so what you
    // hear always reflects confirmed game state.
    const playerId = get().viewerId ?? "";
    handleSnapshotAudio(prev, snap, playerId);
    handleSnapshotSpeech(
      prev,
      snap,
      playerId,
      snap.yourBoard ?? get().yourBoard ?? get().draftBoard,
    );
    // A fresh setup phase (game start / rematch) invalidates old boards & results.
    const freshSetup = snap.status === "setup" && prev?.status !== "setup";
    set({
      snapshot: snap,
      joinError: null,
      yourBoard: snap.yourBoard ?? (freshSetup ? null : get().yourBoard),
      draftBoard: freshSetup ? null : get().draftBoard,
      results: snap.status === "finished" ? get().results : null,
    });
  },
  setDraftBoard: (board) => set({ draftBoard: board }),
  setResults: (results) => {
    // The finished snapshot already announced win/lose assertively; follow up
    // with the winner's line breakdown once the full results arrive.
    const winnerId = get().snapshot?.winnerId;
    const winner = results.find((r) => r.playerId === winnerId);
    if (winner) {
      const who = winnerId === get().viewerId ? "You" : winner.name;
      announce(`${who} won with ${speakLines(winner.lines)}.`, "polite");
    }
    set({ results });
  },
  setError: (error) => {
    // The banner is role="alert", but that only reaches screen readers —
    // announce so a rejected action is audible when playing purely by ear.
    // Covers not_your_turn, already_called, bad_number and bad_state in one place.
    announce(error.message, "assertive");
    set({ lastError: error });
  },
  clearError: () => set({ lastError: null }),
  setJoinError: (error) => set({ joinError: error }),
  // viewerId is identity, not room state — leaveRoom() calls reset() and the
  // signed-in player has not changed.
  reset: () =>
    set({
      snapshot: null,
      yourBoard: null,
      draftBoard: null,
      results: null,
      lastError: null,
      joinError: null,
    }),
}));
