"use client";

import { useEffect, useRef } from "react";

/**
 * Move focus to the returned element on mount. Screens mount fresh on every
 * phase change, so putting this on a heading lands keyboard and screen-reader
 * focus at the top of each new screen.
 *
 * Only claims focus when nothing else holds it. A screen can mount late (the
 * first snapshot arrives over the socket), and stealing focus from a control
 * the user already tabbed to reads as "Tab is broken". On a real phase change
 * the old screen's focused element is unmounted, so focus is back on <body>
 * by the time this runs and the heading still gets it.
 */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body) return;
      ref.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  return ref;
}
