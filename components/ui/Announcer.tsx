"use client";

import { useEffect, useState } from "react";
import {
  getAnnouncement,
  subscribeAnnouncements,
  type Announcement,
} from "@/lib/announcer";

/**
 * Visually-hidden aria-live regions for screen readers. Must be mounted (and
 * empty) before the first announcement and stay mounted across phase changes —
 * render it once at the RoomView root, never inside a display:none wrapper.
 */
export function Announcer() {
  const [polite, setPolite] = useState<Announcement | null>(null);
  const [assertive, setAssertive] = useState<Announcement | null>(null);

  useEffect(() => {
    return subscribeAnnouncements(() => {
      const next = getAnnouncement();
      if (!next) return;
      if (next.politeness === "assertive") setAssertive(next);
      else setPolite(next);
    });
  }, []);

  // Clear after a few seconds so an identical follow-up message re-announces.
  useEffect(() => {
    if (!polite) return;
    const timer = setTimeout(() => setPolite(null), 5000);
    return () => clearTimeout(timer);
  }, [polite]);
  useEffect(() => {
    if (!assertive) return;
    const timer = setTimeout(() => setAssertive(null), 5000);
    return () => clearTimeout(timer);
  }, [assertive]);

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {polite?.text ?? ""}
      </div>
      <div className="sr-only" role="alert" aria-atomic="true">
        {assertive?.text ?? ""}
      </div>
    </>
  );
}
