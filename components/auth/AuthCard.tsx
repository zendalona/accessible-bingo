"use client";

import { Panel } from "@/components/ui/Panel";
import { useFocusOnMount } from "@/lib/hooks/useFocusOnMount";

/**
 * One card, one h1. The heading takes focus on mount so a keyboard or screen
 * reader user starts at the top of the form rather than wherever the previous
 * page left them — the same pattern every game screen uses.
 */
export function AuthCard({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();

  return (
    <Panel className="p-6 flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-extrabold m-0 tracking-tight text-[clamp(24px,4.5vh,32px)] outline-none"
        >
          {title}
        </h1>
        {intro && <p className="text-base text-ink-soft m-0">{intro}</p>}
      </div>
      {children}
      {footer && (
        <div className="flex flex-col gap-2 pt-4 border-t-3 border-ink text-base">
          {footer}
        </div>
      )}
    </Panel>
  );
}
