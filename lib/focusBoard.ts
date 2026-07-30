/**
 * Find the visible board's cursor cell (skip link and the B shortcut).
 * Desktop and mobile grids are both in the DOM; only one is displayed, so
 * pick the match that actually has layout.
 *
 * Returns the element rather than a boolean so callers can also read its
 * aria-label — the cell label is the single source of truth for what a cell
 * should announce.
 */
export function findBoardCell(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  for (const el of document.querySelectorAll<HTMLElement>(
    '[role="gridcell"][tabindex="0"]',
  )) {
    if (el.offsetParent !== null) return el;
  }
  return null;
}

/** Focus the visible board's cursor cell. Returns whether one was found. */
export function focusBoardCell(): boolean {
  const cell = findBoardCell();
  cell?.focus();
  return cell !== null;
}
