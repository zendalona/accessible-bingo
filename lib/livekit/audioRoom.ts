"use client";

// Singleton LiveKit voice-room service, following the announcer.ts pattern:
// module state + subscribe/getSnapshot for useSyncExternalStore. Components
// never touch livekit-client directly; livekit-client itself is only loaded
// dynamically inside connectVoice, so it stays out of the main bundle and
// never runs during SSR.

import type { Room } from "livekit-client";
import type { GameError } from "@/server/types";
import { getSocket } from "@/lib/hooks/useBingoSocket";
import { announce } from "@/lib/announcer";
import { playMicEarcon } from "@/lib/audio";

export type VoiceState =
  | "idle" // not connected, no attempt in progress
  | "connecting"
  | "connected"
  | "reconnecting" // transport dropped or retrying with fresh tokens
  | "unavailable" // not configured / server unreachable / unsupported browser
  | "mic_denied" // connected as listener, mic permission refused
  | "superseded"; // duplicate identity — voice moved to another tab

export interface VoiceParticipant {
  id: string; // LiveKit identity = persistent playerId
  name: string;
  isLocal: boolean;
  micOn: boolean;
  speaking: boolean;
  audioLevel: number; // 0..1, quantized to 0.05 steps
}

export interface AudioRoomSnapshot {
  state: VoiceState;
  isMicOpen: boolean; // push-to-talk currently held and transmitting
  participants: VoiceParticipant[];
  error: GameError | null; // last voice error, for status text
}

const IDLE_SNAPSHOT: AudioRoomSnapshot = {
  state: "idle",
  isMicOpen: false,
  participants: [],
  error: null,
};

type LiveKit = typeof import("livekit-client");

interface ServiceState {
  snapshot: AudioRoomSnapshot;
  listeners: Set<() => void>;
  roomCode: string | null; // target room; null = voice intentionally off
  room: Room | null;
  lk: LiveKit | null;
  seq: number; // connect epoch — stale async work checks it
  retryTimer: ReturnType<typeof setTimeout> | null;
  retryAttempt: number;
  everConnected: boolean; // distinguishes "reconnecting" from first connect
  announcedConnected: boolean;
  desiredMic: boolean;
  micOpInFlight: boolean;
  audioHost: HTMLElement | null;
  unlockBound: boolean;
}

// Survives dev hot-reload: a re-evaluated module must adopt the live Room
// instead of orphaning it (an orphan would duplicate-identity-kick ourselves).
const GLOBAL_KEY = Symbol.for("bingo.audioRoom");

function getState(): ServiceState {
  const g = globalThis as { [GLOBAL_KEY]?: ServiceState };
  return (g[GLOBAL_KEY] ??= {
    snapshot: IDLE_SNAPSHOT,
    listeners: new Set(),
    roomCode: null,
    room: null,
    lk: null,
    seq: 0,
    retryTimer: null,
    retryAttempt: 0,
    everConnected: false,
    announcedConnected: false,
    desiredMic: false,
    micOpInFlight: false,
    audioHost: null,
    unlockBound: false,
  });
}

export function subscribeAudioRoom(onChange: () => void) {
  const s = getState();
  s.listeners.add(onChange);
  return () => {
    s.listeners.delete(onChange);
  };
}

export function getAudioRoomSnapshot(): AudioRoomSnapshot {
  return getState().snapshot;
}

/** Server-render snapshot for useSyncExternalStore. */
export function getIdleAudioRoomSnapshot(): AudioRoomSnapshot {
  return IDLE_SNAPSHOT;
}

function patch(partial: Partial<AudioRoomSnapshot>) {
  const s = getState();
  s.snapshot = { ...s.snapshot, ...partial };
  s.listeners.forEach((l) => l());
}

const quantize = (level: number) => Math.round(level * 20) / 20;

function computeParticipants(): VoiceParticipant[] {
  const s = getState();
  const room = s.room;
  if (!room || !s.lk || room.state === s.lk.ConnectionState.Disconnected) return [];
  const list: VoiceParticipant[] = [];
  const local = room.localParticipant;
  list.push({
    id: local.identity,
    name: local.name || "You",
    isLocal: true,
    micOn: local.isMicrophoneEnabled,
    speaking: local.isSpeaking,
    audioLevel: quantize(local.audioLevel),
  });
  for (const p of room.remoteParticipants.values()) {
    list.push({
      id: p.identity,
      name: p.name || "Someone",
      isLocal: false,
      micOn: p.isMicrophoneEnabled,
      speaking: p.isSpeaking,
      audioLevel: quantize(p.audioLevel),
    });
  }
  return list;
}

function participantsChanged(a: VoiceParticipant[], b: VoiceParticipant[]) {
  if (a.length !== b.length) return true;
  return a.some((pa, i) => {
    const pb = b[i];
    return (
      pa.id !== pb.id ||
      pa.name !== pb.name ||
      pa.micOn !== pb.micOn ||
      pa.speaking !== pb.speaking ||
      pa.audioLevel !== pb.audioLevel
    );
  });
}

function refreshParticipants() {
  const s = getState();
  const next = computeParticipants();
  if (participantsChanged(s.snapshot.participants, next)) {
    patch({ participants: next });
  }
}

// ---------------------------------------------------------------------------
// Token + connection lifecycle
// ---------------------------------------------------------------------------

const RETRY_DELAYS_MS = [1000, 2000, 5000, 10000, 30000];
/** After this many failed first-time attempts, surface "unavailable" (retries
 *  continue in the background so a late-starting LiveKit server still works). */
const UNAVAILABLE_AFTER_ATTEMPTS = 3;
const TOKEN_TIMEOUT_MS = 8000;

class VoiceError extends Error {
  constructor(public gameError: GameError) {
    super(gameError.message);
  }
}

function requestToken(): Promise<{ token: string; identity: string }> {
  return new Promise((resolve, reject) => {
    getSocket()
      .timeout(TOKEN_TIMEOUT_MS)
      .emit("request_audio_token", (err, res) => {
        if (err) {
          reject(new VoiceError({ code: "token_timeout", message: "Voice token request timed out." }));
        } else if (res.ok) {
          resolve(res.data);
        } else {
          reject(new VoiceError(res.error));
        }
      });
  });
}

function clearRetry() {
  const s = getState();
  if (s.retryTimer) {
    clearTimeout(s.retryTimer);
    s.retryTimer = null;
  }
}

function scheduleRetry(seq: number) {
  const s = getState();
  if (seq !== s.seq || !s.roomCode) return;
  clearRetry();
  const delay =
    RETRY_DELAYS_MS[Math.min(s.retryAttempt, RETRY_DELAYS_MS.length - 1)];
  s.retryAttempt += 1;
  if (!s.everConnected && s.retryAttempt >= UNAVAILABLE_AFTER_ATTEMPTS) {
    if (s.snapshot.state !== "unavailable") {
      patch({ state: "unavailable" });
      announce("Voice unavailable. The game works without it.", "polite");
    }
  }
  s.retryTimer = setTimeout(() => {
    s.retryTimer = null;
    void attemptConnect(seq);
  }, delay);
}

async function attemptConnect(seq: number) {
  const s = getState();
  const code = s.roomCode;
  if (seq !== s.seq || !code) return;

  const url = process.env.NEXT_PUBLIC_LIVEKIT_URL;
  if (!url) {
    patch({
      state: "unavailable",
      error: { code: "voice_unavailable", message: "Voice chat is not configured." },
    });
    return;
  }

  if (s.snapshot.state !== "reconnecting" && s.snapshot.state !== "unavailable") {
    patch({ state: s.everConnected ? "reconnecting" : "connecting" });
  }

  try {
    // Fresh token every attempt — doubles as expired-token recovery.
    const grant = await requestToken();
    if (seq !== s.seq || s.roomCode !== code) return;

    s.lk ??= await import("livekit-client");
    if (seq !== s.seq || s.roomCode !== code) return;
    const lk = s.lk;

    const room = new lk.Room({
      // Video-oriented optimizations, explicitly off for an audio-only room.
      adaptiveStream: false,
      dynacast: false,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    wireRoomEvents(room, lk, seq);

    await room.connect(url, grant.token);
    if (seq !== s.seq || s.roomCode !== code) {
      // Target changed while we were connecting — abandon this room.
      void room.disconnect();
      return;
    }

    s.room = room;
    s.retryAttempt = 0;
    const reconnected = s.everConnected;
    s.everConnected = true;
    patch({ state: "connected", error: null });
    refreshParticipants();
    ensurePlayback(room);
    if (reconnected) {
      announce("Voice reconnected.", "polite");
    } else if (!s.announcedConnected) {
      s.announcedConnected = true;
      announce("Voice connected. Hold Space to talk.", "polite");
    }
    // PTT pressed while we were still connecting.
    if (s.desiredMic) void pumpMic();
  } catch (e) {
    if (seq !== s.seq || s.roomCode !== code) return;
    if (e instanceof VoiceError && e.gameError.code === "voice_unavailable") {
      patch({ state: "unavailable", error: e.gameError });
      announce("Voice unavailable. The game works without it.", "polite");
      return; // terminal — the server has no LiveKit credentials
    }
    patch({ error: e instanceof VoiceError ? e.gameError : null });
    scheduleRetry(seq);
  }
}

function wireRoomEvents(room: Room, lk: LiveKit, seq: number) {
  const s = getState();
  const live = () => seq === s.seq && s.room === room;
  const R = lk.RoomEvent;

  room.on(R.ParticipantConnected, (p) => {
    if (!live()) return;
    refreshParticipants();
    announce(`${p.name || "Someone"} joined voice.`, "polite");
  });
  room.on(R.ParticipantDisconnected, () => live() && refreshParticipants());
  room.on(R.ActiveSpeakersChanged, () => live() && refreshParticipants());
  room.on(R.TrackMuted, () => live() && refreshParticipants());
  room.on(R.TrackUnmuted, () => live() && refreshParticipants());
  room.on(R.LocalTrackPublished, () => live() && refreshParticipants());
  room.on(R.LocalTrackUnpublished, () => live() && refreshParticipants());

  room.on(R.TrackSubscribed, (track) => {
    if (!live() || track.kind !== lk.Track.Kind.Audio) return;
    getAudioHost()?.appendChild(track.attach());
  });
  room.on(R.TrackUnsubscribed, (track) => {
    for (const el of track.detach()) el.remove();
  });

  room.on(R.AudioPlaybackStatusChanged, () => live() && ensurePlayback(room));

  room.on(R.Reconnecting, () => {
    if (!live()) return;
    patch({ state: "reconnecting" });
    announce("Voice reconnecting.", "polite");
  });
  room.on(R.Reconnected, () => {
    if (!live()) return;
    patch({ state: "connected", error: null });
    refreshParticipants();
    announce("Voice reconnected.", "polite");
  });

  room.on(R.Disconnected, (reason) => {
    if (!live()) return;
    s.room = null;
    forceMicClosed();
    if (reason === lk.DisconnectReason.DUPLICATE_IDENTITY) {
      // Reconnecting would kick the newer tab and ping-pong forever.
      s.roomCode = null;
      patch({ state: "superseded", participants: [] });
      announce("Voice moved to another tab.", "polite");
      return;
    }
    if (!s.roomCode) return; // we initiated the disconnect
    patch({ state: "reconnecting", participants: [] });
    scheduleRetry(seq);
  });
}

/** Hidden container for remote <audio> elements. */
function getAudioHost(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const s = getState();
  if (!s.audioHost || !s.audioHost.isConnected) {
    let host = document.getElementById("lk-audio");
    if (!host) {
      host = document.createElement("div");
      host.id = "lk-audio";
      host.style.display = "none";
      document.body.appendChild(host);
    }
    s.audioHost = host;
  }
  return s.audioHost;
}

/**
 * Autoplay safety net: if the browser blocked playback (no gesture yet),
 * resume on the next interaction — same shape as unlockAudio(). In practice
 * the user has already typed/clicked long before voice connects.
 */
function ensurePlayback(room: Room) {
  const s = getState();
  if (room.canPlaybackAudio || s.unlockBound) return;
  s.unlockBound = true;
  const unlock = () => {
    s.unlockBound = false;
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    void room.startAudio().catch(() => {
      // Will retry on the next AudioPlaybackStatusChanged.
    });
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Target a voice room. Idempotent per room code — safe under StrictMode
 * double-effects. Joins listening-only; the mic stays off until push-to-talk.
 */
export async function connectVoice(roomCode: string): Promise<void> {
  if (typeof window === "undefined") return;
  const s = getState();
  if (s.roomCode === roomCode && s.snapshot.state !== "idle") return;

  if (!navigator.mediaDevices?.getUserMedia) {
    patch({
      state: "unavailable",
      error: { code: "unsupported", message: "This browser does not support voice chat." },
    });
    return;
  }

  await disconnectVoice();
  s.roomCode = roomCode;
  const seq = ++s.seq;
  s.retryAttempt = 0;
  await attemptConnect(seq);
}

/** Leave voice entirely (room left / view unmounted). */
export async function disconnectVoice(): Promise<void> {
  const s = getState();
  s.seq += 1; // invalidate in-flight work
  s.roomCode = null;
  clearRetry();
  s.retryAttempt = 0;
  s.everConnected = false;
  s.announcedConnected = false;
  s.desiredMic = false;
  const room = s.room;
  s.room = null;
  if (s.audioHost) s.audioHost.replaceChildren();
  if (s.snapshot !== IDLE_SNAPSHOT) patch(IDLE_SNAPSHOT);
  if (room) {
    try {
      await room.disconnect();
    } catch {
      // Already closed — nothing to clean up.
    }
  }
}

function forceMicClosed() {
  const s = getState();
  s.desiredMic = false;
  if (s.snapshot.isMicOpen) patch({ isMicOpen: false });
}

/**
 * Push-to-talk: toggle the local microphone track. Never reconnects — this
 * must stay cheap enough to call on every key press/release.
 */
export async function setMicOpen(open: boolean): Promise<void> {
  const s = getState();
  s.desiredMic = open;
  await pumpMic();
}

/** Serialized mic driver: applies desiredMic, coalescing rapid press/release. */
async function pumpMic(): Promise<void> {
  const s = getState();
  if (s.micOpInFlight) return;
  s.micOpInFlight = true;
  try {
    while (s.room && s.lk && s.room.state === s.lk.ConnectionState.Connected) {
      const want = s.desiredMic;
      const local = s.room.localParticipant;
      if (local.isMicrophoneEnabled === want) {
        if (s.snapshot.isMicOpen !== want) {
          patch({ isMicOpen: want });
        }
        return;
      }
      try {
        await local.setMicrophoneEnabled(want);
        // Only report state the user can rely on: mic truly open/closed.
        if (want === s.desiredMic) {
          playMicEarcon(want);
          patch({
            isMicOpen: want,
            ...(s.snapshot.state === "mic_denied" ? { state: "connected" as const } : {}),
          });
          refreshParticipants();
        }
        if (want === s.desiredMic) return;
        // desiredMic flipped while awaiting — loop and apply the new value.
      } catch (e) {
        s.desiredMic = false;
        const denied =
          e instanceof DOMException &&
          (e.name === "NotAllowedError" || e.name === "SecurityError");
        if (denied) {
          patch({
            state: "mic_denied",
            isMicOpen: false,
            error: { code: "mic_denied", message: "Microphone permission was denied." },
          });
          announce(
            "Microphone blocked. Check browser permissions. The game continues without your voice.",
            "polite",
          );
        } else {
          patch({
            isMicOpen: false,
            error: { code: "mic_error", message: "Could not open the microphone." },
          });
        }
        return;
      }
    }
    // Not connected (yet) — connect completion re-pumps if desiredMic is set.
    if (!s.desiredMic && s.snapshot.isMicOpen) patch({ isMicOpen: false });
  } finally {
    s.micOpInFlight = false;
  }
}
