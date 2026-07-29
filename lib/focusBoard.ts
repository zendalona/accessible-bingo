/**
 * Focus the visible board's cursor cell (skip link and the G shortcut).
 * Desktop and mobile grids are both in the DOM; only one is displayed, so
 * pick the match that actually has layout.
 */
export function focusBoardCell(): boolean {
  return focusVisible('[role="gridcell"][tabindex="0"]');
}

/** Focus the visible call input (C shortcut). */
export function focusCallInput(): boolean {
  return focusVisible("[data-call-input]");
}

function focusVisible(selector: string): boolean {
  if (typeof document === "undefined") return false;
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    if (el.offsetParent !== null) {
      el.focus();
      return true;
    }
  }
  return false;
}
