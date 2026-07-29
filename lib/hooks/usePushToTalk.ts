"use client";

import { useEffect } from "react";
import { createPushToTalkController } from "@/lib/pushToTalk";
import { setMicOpen } from "@/lib/livekit/audioRoom";

/**
 * Hold Space to talk. Inactive while typing in inputs (the controller checks
 * the event target) and force-closes the mic on blur, tab-hide, disable, and
 * unmount so it can never stick open.
 */
export function usePushToTalk({ enabled }: { enabled: boolean }): void {
  useEffect(() => {
    if (!enabled) return;
    const ctl = createPushToTalkController({
      onOpen: () => void setMicOpen(true),
      onClose: () => void setMicOpen(false),
    });

    const onKeyDown = (e: KeyboardEvent) => ctl.handleKeyDown(e);
    const onKeyUp = (e: KeyboardEvent) => ctl.handleKeyUp(e);
    const onBlur = () => ctl.forceClose();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") ctl.forceClose();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      ctl.forceClose();
    };
  }, [enabled]);
}
