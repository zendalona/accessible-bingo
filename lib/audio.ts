import { MIN_PLAYERS, type RoomSnapshot } from "@/server/types";

// Earcons for game events, served from public/audio/<name>.wav.
// Sounds are derived from server snapshot diffs (never from optimistic local
// state), so what you hear always matches what actually happened.

export type GameSound =
  | "room-created"
  | "lobby-joined"
  | "ready-confirmed"
  | "everyone-ready"
  | "game-start"
  | "board-shuffled"
  | "board-submitted"
  | "your-turn"
  | "number-called"
  | "number-marked"
  | "line-complete"
  | "letter-earned"
  | "you-win"
  | "you-lose";

const ALL_SOUNDS: GameSound[] = [
  "room-created",
  "lobby-joined",
  "ready-confirmed",
  "everyone-ready",
  "game-start",
  "board-shuffled",
  "board-submitted",
  "your-turn",
  "number-called",
  "number-marked",
  "line-complete",
  "letter-earned",
  "you-win",
  "you-lose",
];

const cache = new Map<GameSound, HTMLAudioElement>();
let unlocked = false;

function getAudio(name: GameSound): HTMLAudioElement {
  let audio = cache.get(name);
  if (!audio) {
    audio = new Audio(`/audio/${name}.wav`);
    audio.preload = "auto";
    cache.set(name, audio);
  }
  return audio;
}

/**
 * Browsers block audio until the user interacts with the page. Call this from
 * a first pointer/key event: it primes playback and preloads every earcon.
 */
export function unlockAudio() {
  if (unlocked || typeof window === "undefined") return;
  unlocked = true;
  for (const name of ALL_SOUNDS) {
    const audio = getAudio(name);
    audio.load();
  }
  // Prime the autoplay permission with a silent play inside the user gesture.
  const primer = getAudio("number-called");
  primer.muted = true;
  void primer
    .play()
    .then(() => {
      primer.pause();
      primer.currentTime = 0;
      primer.muted = false;
    })
    .catch(() => {
      primer.muted = false;
    });
}

export function playSound(name: GameSound, volume = 0.5) {
  if (typeof window === "undefined") return;
  try {
    const audio = getAudio(name);
    audio.volume = volume;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Autoplay not unlocked yet or file missing — announcements still carry
      // the information, so failing silently is correct.
    });
  } catch {
    // Never let audio break game state handling.
  }
}

let earconCtx: AudioContext | null = null;

/**
 * Push-to-talk earcon: a short oscillator blip, rising for mic open and
 * falling for mic close. Synthesized (no wav asset) and deliberately quiet —
 * a spoken "Mic on" would be captured by the mic it announces.
 */
export function playMicEarcon(open: boolean) {
  if (typeof window === "undefined") return;
  try {
    earconCtx ??= new AudioContext();
    const ctx = earconCtx;
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = "sine";
    osc.frequency.setValueAtTime(open ? 440 : 660, now);
    osc.frequency.linearRampToValueAtTime(open ? 660 : 440, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    // Never let audio break voice state handling.
  }
}

const lettersOf = (snap: RoomSnapshot, playerId: string) =>
  snap.players.find((p) => p.id === playerId)?.letters ?? 0;

const allReady = (snap: RoomSnapshot) =>
  snap.players.length >= MIN_PLAYERS && snap.players.every((p) => p.ready);

/**
 * Maps a snapshot transition to at most ONE earcon, most important first —
 * overlapping sounds are muddier than a single clear cue.
 */
export function handleSnapshotAudio(
  prev: RoomSnapshot | null,
  next: RoomSnapshot,
  playerId: string,
) {
  if (typeof window === "undefined") return;
  const me = next.players.find((p) => p.id === playerId);

  // First snapshot: welcome sounds for lobby arrivals only.
  // Reconnects into a running game stay silent — state speaks for itself.
  if (!prev) {
    if (next.status === "lobby") {
      const isCreator = next.hostId === playerId && next.players.length === 1;
      playSound(isCreator ? "room-created" : "lobby-joined");
    }
    return;
  }

  // Entering setup covers both game start and rematch.
  if (next.status === "setup" && prev.status !== "setup") {
    playSound("game-start");
    return;
  }

  if (next.status === "finished" && prev.status !== "finished") {
    playSound(next.winnerId === playerId ? "you-win" : "you-lose");
    return;
  }

  if (next.status === "lobby") {
    if (allReady(next) && !allReady(prev)) {
      playSound("everyone-ready");
      return;
    }
    const prevMe = prev.players.find((p) => p.id === playerId);
    if (me?.ready && prevMe && !prevMe.ready) playSound("ready-confirmed");
    return;
  }

  if (next.status === "setup") {
    const prevMe = prev.players.find((p) => p.id === playerId);
    if (me?.ready && prevMe && !prevMe.ready) playSound("board-submitted");
    return;
  }

  if (next.status === "playing") {
    // Priority: your line > your turn > opponent letter > the call itself.
    if (lettersOf(next, playerId) > lettersOf(prev, playerId)) {
      playSound("line-complete");
      return;
    }
    const turnBecameMine =
      me !== undefined &&
      next.currentTurnSeat === me.seat &&
      (prev.status !== "playing" || prev.currentTurnSeat !== next.currentTurnSeat);
    if (turnBecameMine) {
      playSound("your-turn");
      return;
    }
    const opponentGained = next.players.some(
      (p) => p.id !== playerId && p.letters > lettersOf(prev, p.id),
    );
    if (opponentGained) {
      playSound("letter-earned");
      return;
    }
    if (next.calledNumbers.length > prev.calledNumbers.length) {
      const lastCall = next.callHistory[next.callHistory.length - 1];
      playSound(lastCall?.playerId === playerId ? "number-marked" : "number-called");
    }
  }
}
