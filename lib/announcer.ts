import { MAX_PLAYERS, type RoomSnapshot } from "@/server/types";
import { evaluate, positionOf, WORD_BY_SIZE } from "@/server/bingoGame";
import { displayCode, levelForSize } from "@/lib/levels";
import { hintFromNearest } from "@/lib/announceText";
import {
  getMicMode,
  getSpeechEnabled,
  setMicMode,
  setSpeechEnabled,
  type MicMode,
} from "@/lib/settings";

// Spoken announcements for game events, mirroring lib/audio.ts: derived from
// server snapshot diffs, never from optimistic local state. Each announcement
// goes to the aria-live regions (screen readers) and, when enabled, to
// speechSynthesis so the game is playable by ear without a screen reader.

export type Politeness = "polite" | "assertive";

export interface Announcement {
  text: string;
  politeness: Politeness;
  /** Monotonic counter so identical texts still re-render the live region. */
  seq: number;
}

interface AnnounceOptions {
  /** "tts-only" skips the live region — used where focus + aria-label
   *  or an existing role="status" already informs screen readers. */
  channel?: "both" | "tts-only";
  /** Not worth repeating with R (grid cursor moves). */
  transient?: boolean;
}

let current: Announcement | null = null;
let seq = 0;
let lastSpokenText = "";
let lastPoliteness: Politeness = "polite";
const listeners = new Set<() => void>();

export function subscribeAnnouncements(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function getAnnouncement(): Announcement | null {
  return current;
}

function speak(text: string, politeness: Politeness) {
  if (typeof window === "undefined") return;
  if (!getSpeechEnabled()) return;
  if (!("speechSynthesis" in window)) return;
  try {
    // Assertive news (calls, wins) supersedes whatever is still being read.
    if (politeness === "assertive") window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  } catch {
    // Speech must never break game state handling.
  }
}

export function announce(
  text: string,
  politeness: Politeness,
  opts: AnnounceOptions = {},
) {
  if (typeof window === "undefined" || !text) return;
  if (!opts.transient) {
    lastSpokenText = text;
    lastPoliteness = politeness;
  }
  if (opts.channel !== "tts-only") {
    current = { text, politeness, seq: ++seq };
    listeners.forEach((l) => l());
  }
  speak(text, politeness);
}

/** Cursor moves faster than this are treated as passing through. */
export const CURSOR_ANNOUNCE_DELAY_MS = 130;

let cursorTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Speak a grid cell only once the cursor settles. Every keypress otherwise
 * queues another utterance and speech falls further and further behind the
 * cursor; the cell you land on is the only one worth hearing. Not recorded as
 * the "last announcement" — R should repeat the last game event, not a cell.
 */
export function announceCursor(text: string) {
  if (typeof window === "undefined") return;
  if (cursorTimer) clearTimeout(cursorTimer);
  cursorTimer = setTimeout(() => {
    cursorTimer = null;
    // Assertive so it cuts off any cell still being read.
    announce(text, "assertive", { channel: "tts-only", transient: true });
  }, CURSOR_ANNOUNCE_DELAY_MS);
}

/** Re-announce the most recent message (R shortcut). */
export function repeatLastAnnouncement() {
  if (!lastSpokenText) return;
  announce(lastSpokenText, lastPoliteness);
}

/** Flip spoken announcements (S shortcut and the toggle button). "Speech on"
 *  is spoken because TTS is enabled by the time announce runs; "Speech off"
 *  reaches screen readers through the live region. */
export function toggleSpeech(): boolean {
  const next = !getSpeechEnabled();
  setSpeechEnabled(next);
  announce(next ? "Speech on." : "Speech off.", "polite");
  return next;
}

/**
 * Flip between push-to-talk and always-on mic (M key and the toggle button).
 * Both directions name the mode that is now active, so you never have to
 * remember which state the toggle was in.
 */
export function toggleMicMode(): MicMode {
  const next: MicMode = getMicMode() === "always" ? "ptt" : "always";
  setMicMode(next);
  announce(
    next === "always"
      ? "Always Talk enabled."
      : "Always Talk disabled. Push-to-Talk enabled.",
    "polite",
  );
  return next;
}

let speechWarmed = false;

/**
 * speechSynthesis on some browsers (iOS Safari) only works after a speak()
 * inside a user gesture — prime it alongside unlockAudio.
 */
export function warmUpSpeech() {
  if (speechWarmed || typeof window === "undefined") return;
  if (!("speechSynthesis" in window)) return;
  speechWarmed = true;
  try {
    const primer = new SpeechSynthesisUtterance(" ");
    primer.volume = 0;
    window.speechSynthesis.speak(primer);
  } catch {
    // Best-effort warm-up only.
  }
}

const lettersOf = (snap: RoomSnapshot, playerId: string) =>
  snap.players.find((p) => p.id === playerId)?.letters ?? 0;

const nameOf = (snap: RoomSnapshot, playerId: string) =>
  snap.players.find((p) => p.id === playerId)?.name ?? "Someone";

function hintFor(board: number[], snap: RoomSnapshot): string {
  const evaluation = evaluate(board, new Set(snap.calledNumbers), snap.size);
  return hintFromNearest(evaluation.nearest);
}

/**
 * Maps a snapshot transition to ONE spoken sentence (possibly composed of
 * several facts, most important first) — the speech sibling of
 * handleSnapshotAudio.
 */
export function handleSnapshotSpeech(
  prev: RoomSnapshot | null,
  next: RoomSnapshot,
  playerId: string,
  board: number[] | null,
) {
  if (typeof window === "undefined") return;
  const me = next.players.find((p) => p.id === playerId);

  // First snapshot: orient lobby arrivals; reconnects stay silent.
  if (!prev) {
    if (next.status === "lobby") {
      announce(
        `Joined room ${displayCode(next.code)}. ${next.players.length} of ${MAX_PLAYERS} seats filled.`,
        "polite",
      );
    }
    return;
  }

  // Now that players can exit a room mid-game, departures have to be reported
  // in every phase — not just the lobby, which does its own richer join/leave
  // reporting below. Prefixed to whatever else this transition says.
  const departureNote =
    next.status === "lobby"
      ? ""
      : prev.players
          .filter((p) => !next.players.some((q) => q.id === p.id))
          .map((p) => `${p.name} left the room.`)
          .join(" ");
  const withDeparture = (text: string) =>
    departureNote ? `${departureNote} ${text}` : text;

  // Entering setup covers both game start and rematch.
  if (next.status === "setup" && prev.status !== "setup") {
    const word = WORD_BY_SIZE[next.size] ?? "BINGO";
    announce(
      `Game started. Level ${levelForSize(next.size)}, ${next.size} by ${next.size} board, word ${word}. Fill your board and press Ready.`,
      "assertive",
    );
    return;
  }

  if (next.status === "finished" && prev.status !== "finished") {
    // A departure can BE the reason the game ended (walkover), so it leads.
    if (next.winnerId === playerId) {
      const word = WORD_BY_SIZE[next.size] ?? "BINGO";
      announce(withDeparture(`${word}! You win!`), "assertive");
    } else {
      const winnerName = next.winnerId ? nameOf(next, next.winnerId) : "Someone";
      announce(
        withDeparture(
          `${winnerName} wins. You had ${lettersOf(next, playerId)} of ${next.size} letters.`,
        ),
        "assertive",
      );
    }
    return;
  }

  if (next.status === "lobby") {
    const joined = next.players.filter(
      (p) => !prev.players.some((q) => q.id === p.id),
    );
    const left = prev.players.filter(
      (p) => !next.players.some((q) => q.id === p.id),
    );
    const parts: string[] = [];
    for (const p of joined) {
      if (p.id === playerId) continue;
      parts.push(`${p.name} joined. ${next.players.length} of ${MAX_PLAYERS} seats filled.`);
    }
    for (const p of left) parts.push(`${p.name} left the room.`);
    const everyoneReadyNow =
      next.players.length >= 2 &&
      next.players.every((p) => p.ready) &&
      !(prev.players.length >= 2 && prev.players.every((p) => p.ready));
    if (everyoneReadyNow) parts.push("Everyone is ready.");
    else {
      for (const p of next.players) {
        if (p.id === playerId) continue;
        const before = prev.players.find((q) => q.id === p.id);
        if (before && p.ready && !before.ready) parts.push(`${p.name} is ready.`);
      }
    }
    if (parts.length) announce(parts.join(" "), "polite");
    return;
  }

  if (next.status === "setup") {
    const prevMe = prev.players.find((p) => p.id === playerId);
    if (me?.ready && prevMe && !prevMe.ready) {
      // SetupScreen's role="status" already tells screen readers — but a
      // departure has no other channel, so it goes to the live region too.
      announce(
        withDeparture("Board submitted. Waiting for the others."),
        "polite",
        departureNote ? undefined : { channel: "tts-only" },
      );
      return;
    }
    for (const p of next.players) {
      if (p.id === playerId) continue;
      const before = prev.players.find((q) => q.id === p.id);
      if (before && p.ready && !before.ready) {
        announce(withDeparture(`${p.name} is ready.`), "polite");
        return;
      }
    }
    if (departureNote) announce(departureNote, "polite");
    return;
  }

  if (next.status === "playing") {
    const parts: string[] = [];
    let assertive = false;
    if (departureNote) {
      parts.push(departureNote);
      assertive = true; // it may have just changed whose turn it is
    }

    const called = next.calledNumbers.length > prev.calledNumbers.length;
    if (called) {
      const lastCall = next.callHistory[next.callHistory.length - 1];
      if (lastCall) {
        assertive = true;
        if (lastCall.playerId === playerId) {
          parts.push(`Number ${lastCall.number} called and marked.`);
        } else {
          const caller = nameOf(next, lastCall.playerId);
          const idx = board ? board.indexOf(lastCall.number) : -1;
          if (board && idx >= 0) {
            const { row, col } = positionOf(idx, next.size);
            parts.push(
              `${caller} called ${lastCall.number} — on your board, row ${row}, column ${col}.`,
            );
          } else {
            parts.push(`${caller} called ${lastCall.number}, not on your board.`);
          }
        }
      }
    }

    const myLetters = lettersOf(next, playerId);
    if (myLetters > lettersOf(prev, playerId)) {
      const word = WORD_BY_SIZE[next.size] ?? "BINGO";
      const letter = word[myLetters - 1] ?? "";
      parts.unshift(`Line complete! Letter ${letter} — ${myLetters} of ${next.size}.`);
      assertive = true;
    }

    for (const p of next.players) {
      if (p.id !== playerId && p.letters > lettersOf(prev, p.id)) {
        parts.push(
          `${p.name} completed a line — ${p.letters} ${p.letters === 1 ? "letter" : "letters"}.`,
        );
      }
    }

    // Hint only when the call touched my board, to keep announcements short.
    const lastNumber = next.callHistory[next.callHistory.length - 1]?.number;
    if (called && board && lastNumber !== undefined && board.includes(lastNumber)) {
      const hint = hintFor(board, next);
      if (hint && hint !== hintFor(board, prev)) parts.push(hint);
    }

    const turnBecameMine =
      me !== undefined &&
      next.currentTurnSeat === me.seat &&
      (prev.status !== "playing" || prev.currentTurnSeat !== next.currentTurnSeat);
    if (turnBecameMine) {
      parts.push("Your turn — call a number.");
      assertive = true;
    } else if (
      prev.status !== "playing" ||
      prev.currentTurnSeat !== next.currentTurnSeat
    ) {
      const currentPlayer = next.players.find(
        (p) => p.seat === next.currentTurnSeat,
      );
      if (currentPlayer && currentPlayer.id !== playerId) {
        parts.push(`${currentPlayer.name}'s turn.`);
      }
    }

    if (parts.length) announce(parts.join(" "), assertive ? "assertive" : "polite");
  }
}
