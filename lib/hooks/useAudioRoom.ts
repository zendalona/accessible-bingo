"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  connectVoice,
  disconnectVoice,
  getAudioRoomSnapshot,
  getIdleAudioRoomSnapshot,
  subscribeAudioRoom,
  type AudioRoomSnapshot,
} from "@/lib/livekit/audioRoom";

/**
 * Read (and optionally own) the voice-room connection.
 *
 * Pass a room code from exactly one place (RoomView) to manage the connect/
 * disconnect lifecycle; call with no argument anywhere else to just read
 * state. connectVoice is idempotent per code, so StrictMode double-effects
 * are harmless.
 */
export function useAudioRoom(roomCode?: string): AudioRoomSnapshot {
  const snapshot = useSyncExternalStore(
    subscribeAudioRoom,
    getAudioRoomSnapshot,
    getIdleAudioRoomSnapshot,
  );

  useEffect(() => {
    if (!roomCode) return;
    void connectVoice(roomCode);
    return () => {
      void disconnectVoice();
    };
  }, [roomCode]);

  return snapshot;
}
