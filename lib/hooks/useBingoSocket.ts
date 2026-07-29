"use client";

import { useEffect, useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@/server/types";
import { getOrCreatePlayerId, getPlayerName } from "@/lib/player";
import { unlockAudio } from "@/lib/audio";
import { warmUpSpeech } from "@/lib/announcer";
import { useGameStore } from "@/lib/gameStore";

export type BingoSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: BingoSocket | null = null;
let listenersBound = false;

/** Singleton same-origin socket, authenticated by the localStorage UUID. */
export function getSocket(): BingoSocket {
  if (!socket) {
    socket = io({
      autoConnect: false,
      auth: { playerId: getOrCreatePlayerId(), name: getPlayerName() },
    });
    bindStoreListeners(socket);
  }
  return socket;
}

// Server events → store. Bound exactly once; hooks/components only read the store.
function bindStoreListeners(s: BingoSocket) {
  if (listenersBound) return;
  listenersBound = true;
  const store = () => useGameStore.getState();

  s.on("room_created", (snap) => store().applySnapshot(snap));
  s.on("room_updated", (snap) => store().applySnapshot(snap));
  s.on("game_started", (snap) => store().applySnapshot(snap));
  s.on("game_state_updated", (snap) => store().applySnapshot(snap));
  s.on("winner_declared", ({ results }) => store().setResults(results));
  s.on("error", (error) => store().setError(error));
  // player_joined / player_left / turn_changed also arrive alongside snapshot
  // events; they exist for the phase-3 audio announcer.
}

function subscribeConnection(onChange: () => void) {
  const s = getSocket();
  s.on("connect", onChange);
  s.on("disconnect", onChange);
  return () => {
    s.off("connect", onChange);
    s.off("disconnect", onChange);
  };
}

export function useBingoSocket() {
  const connected = useSyncExternalStore(
    subscribeConnection,
    () => getSocket().connected,
    () => false,
  );

  useEffect(() => {
    const s = getSocket();
    if (!s.connected) s.connect();
    // Browsers gate audio and speech behind a user gesture — the first
    // interaction unlocks earcons and primes speechSynthesis.
    const unlock = () => {
      unlockAudio();
      warmUpSpeech();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  return { socket: getSocket(), connected };
}
