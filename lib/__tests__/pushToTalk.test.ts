import { describe, expect, it, vi } from "vitest";
import { createPushToTalkController, type PttEvent } from "../pushToTalk";

function makeEvent(overrides: Partial<PttEvent> = {}): PttEvent {
  return {
    code: "Space",
    repeat: false,
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    defaultPrevented: false,
    target: { tagName: "BODY" },
    preventDefault: vi.fn(),
    ...overrides,
  };
}

function makeController(key?: string) {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  const ctl = createPushToTalkController({ key, onOpen, onClose });
  return { ctl, onOpen, onClose };
}

describe("createPushToTalkController", () => {
  it("opens once on keydown and prevents default", () => {
    const { ctl, onOpen } = makeController();
    const e = makeEvent();
    ctl.handleKeyDown(e);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(e.preventDefault).toHaveBeenCalledTimes(1);
    expect(ctl.isDown).toBe(true);
  });

  it("ignores auto-repeat keydowns while held", () => {
    const { ctl, onOpen } = makeController();
    ctl.handleKeyDown(makeEvent());
    ctl.handleKeyDown(makeEvent({ repeat: true }));
    ctl.handleKeyDown(makeEvent()); // even a non-repeat dup while down
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("closes on keyup, once", () => {
    const { ctl, onOpen, onClose } = makeController();
    ctl.handleKeyDown(makeEvent());
    ctl.handleKeyUp(makeEvent());
    ctl.handleKeyUp(makeEvent());
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(ctl.isDown).toBe(false);
  });

  it("keyup without a prior open is a no-op", () => {
    const { ctl, onClose } = makeController();
    ctl.handleKeyUp(makeEvent());
    expect(onClose).not.toHaveBeenCalled();
  });

  it("ignores keydown with modifier keys", () => {
    const { ctl, onOpen } = makeController();
    ctl.handleKeyDown(makeEvent({ metaKey: true }));
    ctl.handleKeyDown(makeEvent({ ctrlKey: true }));
    ctl.handleKeyDown(makeEvent({ altKey: true }));
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("ignores keydown when default already prevented", () => {
    const { ctl, onOpen } = makeController();
    const e = makeEvent({ defaultPrevented: true });
    ctl.handleKeyDown(e);
    expect(onOpen).not.toHaveBeenCalled();
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it("ignores keydown while typing, but keyup still closes", () => {
    const { ctl, onOpen, onClose } = makeController();
    for (const target of [
      { tagName: "INPUT" },
      { tagName: "textarea" },
      { tagName: "DIV", isContentEditable: true },
    ]) {
      const e = makeEvent({ target });
      ctl.handleKeyDown(e);
      expect(e.preventDefault).not.toHaveBeenCalled();
    }
    expect(onOpen).not.toHaveBeenCalled();

    // Hold started on the body, released while focus moved into an input.
    ctl.handleKeyDown(makeEvent());
    ctl.handleKeyUp(makeEvent({ target: { tagName: "INPUT" } }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ignores other keys", () => {
    const { ctl, onOpen, onClose } = makeController();
    ctl.handleKeyDown(makeEvent({ code: "KeyA" }));
    expect(onOpen).not.toHaveBeenCalled();
    ctl.handleKeyDown(makeEvent());
    ctl.handleKeyUp(makeEvent({ code: "KeyA" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("supports a configurable key", () => {
    const { ctl, onOpen } = makeController("ControlLeft");
    ctl.handleKeyDown(makeEvent()); // Space no longer matches
    expect(onOpen).not.toHaveBeenCalled();
    // ControlLeft sets ctrlKey — the chord guard must not eat the PTT key itself.
    ctl.handleKeyDown(makeEvent({ code: "ControlLeft", ctrlKey: true }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("forceClose closes and later keyup does not double-fire", () => {
    const { ctl, onClose } = makeController();
    ctl.handleKeyDown(makeEvent());
    ctl.forceClose();
    expect(onClose).toHaveBeenCalledTimes(1);
    ctl.handleKeyUp(makeEvent());
    expect(onClose).toHaveBeenCalledTimes(1);
    ctl.forceClose();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
