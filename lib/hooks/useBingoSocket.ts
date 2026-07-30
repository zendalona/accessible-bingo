"use client";

import { useEffect, useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@/server/types";
import { createClient } from "@/utils/supabase/client";
import { unlockAudio } from "@/lib/audio";
import { announce, warmUpSpeech } from "@/lib/announcer";
import { useGameStore } from "@/lib/gameStore";
import { safePath } from "@/lib/safePath";

export type BingoSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: BingoSocket | null = null;
let listenersBound = false;

/** Singleton same-origin socket, authenticated by the Supabase session. */
export function getSocket(): BingoSocket {
  if (!socket) {
    socket = io({
      autoConnect: false,
      // A function, not an object: socket.io re-evaluates it on every connect
      // attempt, so a reconnect always carries a current token. An object would
      // be captured once and go stale (the previous bug here).
      //
      // getSession() refreshes an expiring token and persists the new cookies
      // from the browser, which is the only place that can be done safely — the
      // server verifies the token it is handed and never refreshes.
      auth: (cb: (data: { accessToken: string }) => void) => {
        void createClient()
          .auth.getSession()
          .then(({ data }) => cb({ accessToken: data.session?.access_token ?? "" }))
          .catch(() => cb({ accessToken: "" }));
      },
    });
    bindStoreListeners(socket);
  }
  return socket;
}

function sendToLogin() {
  const next = safePath(window.location.pathname + window.location.search);
  // The reason travels in the URL rather than being announced here: this
  // navigation tears the page down immediately, so an announcement made now
  // would be cut off. The login page states it instead.
  window.location.assign(
    `/login?error=session_expired&next=${encodeURIComponent(next)}`,
  );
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

  // A rejected handshake is terminal: socket.io destroys the socket and will
  // not retry, so without this the game would sit silently on "Connecting…".
  // Transient failures (server down) leave the socket active and retry on their
  // own, so only the terminal case is worth interrupting the player for.
  s.on("connect_error", (err) => {
    if (s.active) return;
    console.warn("[socket] handshake refused:", err.message);
    sendToLogin();
  });

  s.on("disconnect", (reason) => {
    // The server drops the socket when the access token expires. socket.io does
    // not auto-reconnect after a server-initiated disconnect, so ask for a new
    // one: the auth callback above fetches a fresh token. The 60s disconnect
    // grace on the server keeps the seat, board and progress meanwhile.
    if (reason === "io server disconnect") {
      announce("Reconnecting…", "polite");
      setTimeout(() => s.connect(), 500);
    }
  });

  s.on("session_superseded", () => {
    // The same account opened the game elsewhere and now owns this player.
    announce(
      "This game moved to another tab or device. This copy is no longer live.",
      "assertive",
    );
  });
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

/**
 * Connects the socket and reports its state. Pass the signed-in player so the
 * store knows who "you" is before any snapshot arrives.
 */
export function useBingoSocket(viewerId?: string) {
  const connected = useSyncExternalStore(
    subscribeConnection,
    () => getSocket().connected,
    () => false,
  );

  useEffect(() => {
    // Seeded before connect(), so every snapshot — which can only arrive after a
    // connection — is diffed against a known viewer.
    if (viewerId) useGameStore.getState().setViewer(viewerId);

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
  }, [viewerId]);

  return { socket: getSocket(), connected };
}
