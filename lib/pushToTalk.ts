// Pure push-to-talk key controller — no React, no DOM types, so the
// hold/release edge cases are unit-testable with plain objects. A future
// gamepad or touch source can drive the same onOpen/onClose pair directly.

/** Minimal keyboard-event shape the controller needs. */
export interface PttEvent {
  code: string;
  repeat: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  /** DOM EventTarget in the browser; any object with tagName/isContentEditable in tests. */
  target: unknown;
  preventDefault(): void;
}

export interface PushToTalkController {
  handleKeyDown(e: PttEvent): void;
  handleKeyUp(e: PttEvent): void;
  /** Close unconditionally — blur, tab hidden, disable, unmount. */
  forceClose(): void;
  readonly isDown: boolean;
}

function isTypingTarget(target: unknown): boolean {
  if (!target || typeof target !== "object") return false;
  const t = target as { tagName?: unknown; isContentEditable?: unknown };
  const tag = typeof t.tagName === "string" ? t.tagName.toUpperCase() : "";
  return tag === "INPUT" || tag === "TEXTAREA" || t.isContentEditable === true;
}

export function createPushToTalkController(opts: {
  /** Physical key (KeyboardEvent.code) — layout-independent. */
  key?: string;
  onOpen(): void;
  onClose(): void;
}): PushToTalkController {
  const key = opts.key ?? "Space";
  // If the bound key IS a modifier (e.g. ControlLeft), pressing it sets its
  // own modifier flag — the chord guard must not swallow it.
  const chordGuards = [
    { flag: "metaKey" as const, self: key.startsWith("Meta") },
    { flag: "ctrlKey" as const, self: key.startsWith("Control") },
    { flag: "altKey" as const, self: key.startsWith("Alt") },
  ];
  let down = false;

  function close() {
    if (!down) return;
    down = false;
    opts.onClose();
  }

  return {
    handleKeyDown(e) {
      if (e.code !== key) return;
      // OS auto-repeat re-fires keydown ~30ms apart while held.
      if (e.repeat || down) return;
      if (chordGuards.some((g) => !g.self && e[g.flag])) return;
      if (e.defaultPrevented) return;
      // Typing must produce spaces, not transmit audio.
      if (isTypingTarget(e.target)) return;
      // Stops page scroll AND Space-activating a focused button.
      e.preventDefault();
      down = true;
      opts.onOpen();
    },
    handleKeyUp(e) {
      if (e.code !== key) return;
      // Closing is unconditionally safe, even if the keydown context differed
      // (e.g. hold started outside an input, released while focused in one).
      close();
    },
    forceClose: close,
    get isDown() {
      return down;
    },
  };
}
