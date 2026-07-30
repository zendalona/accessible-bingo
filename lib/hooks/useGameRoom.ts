"use client";

import { useCallback, useEffect } from "react";
import { MIN_PLAYERS, type Ack, type GameError, type RoomSnapshot } from "@/server/types";
import { useGameStore } from "@/lib/gameStore";
import { getSocket, useBingoSocket, type BingoSocket } from "./useBingoSocket";

function emitWhenConnected(s: BingoSocket, fn: () => void) {
  if (s.connected) fn();
  else {
    s.connect();
    s.once("connect", fn);
  }
}

/**
 * Room lifecycle: create/join/ready/level/start/leave/rematch.
 * Pass the canonical room code ("TIGER-MOON") to join it on mount and
 * automatically rejoin after any reconnect — the authenticated account id is
 * the reconnection key, so the seat, board and progress come back.
 *
 * `viewerId` is the signed-in player's id, resolved on the server.
 */
export function useGameRoom(canonicalCode?: string, viewerId?: string) {
  const { socket, connected } = useBingoSocket(viewerId);
  const snapshot = useGameStore((s) => s.snapshot);
  const joinError = useGameStore((s) => s.joinError);
  const lastError = useGameStore((s) => s.lastError);
  const clearError = useGameStore((s) => s.clearError);

  const playerId = useGameStore((s) => s.viewerId) ?? "";

  useEffect(() => {
    if (!canonicalCode) return;
    const s = getSocket();
    // No name in the payload: the server takes it from the authenticated
    // handshake, so there is nothing to gate on here.
    const join = () => {
      s.emit("join_room", { code: canonicalCode }, (res: Ack<RoomSnapshot>) => {
        if (res.ok) useGameStore.getState().applySnapshot(res.data);
        else useGameStore.getState().setJoinError(res.error);
      });
    };
    if (s.connected) join();
    s.on("connect", join); // rejoin on every reconnect
    return () => {
      s.off("connect", join);
    };
  }, [canonicalCode]);

  const createRoom = useCallback(
    (size: number) =>
      new Promise<string>((resolve, reject) => {
        const s = getSocket();
        emitWhenConnected(s, () => {
          s.emit("create_room", { size }, (res: Ack<{ code: string }>) => {
            if (res.ok) resolve(res.data.code);
            else reject(res.error satisfies GameError);
          });
        });
      }),
    [],
  );

  const setReady = useCallback(
    (ready: boolean) => socket.emit("player_ready", { ready }),
    [socket],
  );
  const setLevel = useCallback(
    (size: number) => socket.emit("set_level", { size }),
    [socket],
  );
  const startGame = useCallback(() => socket.emit("start_game"), [socket]);
  const rematch = useCallback(
    (size?: number) => socket.emit("rematch", { size }),
    [socket],
  );
  const leaveRoom = useCallback(() => {
    socket.emit("leave_room");
    useGameStore.getState().reset();
  }, [socket]);

  const players = snapshot?.players ?? [];
  const me = players.find((p) => p.id === playerId);
  const isHost = snapshot?.hostId === playerId;
  const canStart =
    isHost &&
    snapshot?.status === "lobby" &&
    players.length >= MIN_PLAYERS &&
    players.every((p) => p.ready);

  return {
    connected,
    snapshot,
    status: snapshot?.status,
    players,
    playerId,
    me,
    isHost,
    canStart: canStart === true,
    joinError,
    lastError,
    clearError,
    createRoom,
    setReady,
    setLevel,
    startGame,
    rematch,
    leaveRoom,
  };
}
