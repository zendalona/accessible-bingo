// Phase-1 fixture data, matching the "Bingo Screens" design mockups exactly.
// Phase 2 replaces this with the real engine + transport state.

export const ROOM_CODE = "TIGER MOON";
export const WORD = "BINGO";
export const GRID_SIZE = 5;

export type SeatSymbol = "◆" | "▲" | "■";

export interface MockPlayer {
  symbol: SeatSymbol;
  name: string;
  letters: number;
  micOn: boolean;
  speaking?: boolean;
}

export const players: MockPlayer[] = [
  { symbol: "◆", name: "You", letters: 2, micOn: false },
  { symbol: "▲", name: "Priya", letters: 1, micOn: true, speaking: true },
  { symbol: "■", name: "Anil", letters: 3, micOn: true },
];

// Board layout from screen 1d, row-major.
export const board = [
  14, 3, 22, 8, 17,
  6, 19, 11, 24, 2,
  21, 9, 15, 4, 12,
  7, 25, 18, 1, 23,
  10, 16, 5, 20, 13,
];

// Call history in order, matching the "Called — 11 of 25" panel.
export const calledOrder: { n: number; symbol: SeatSymbol; name: string }[] = [
  { n: 7, symbol: "■", name: "Anil" },
  { n: 20, symbol: "◆", name: "You" },
  { n: 21, symbol: "▲", name: "Priya" },
  { n: 1, symbol: "◆", name: "You" },
  { n: 4, symbol: "■", name: "Anil" },
  { n: 8, symbol: "▲", name: "Priya" },
  { n: 24, symbol: "◆", name: "You" },
  { n: 2, symbol: "■", name: "Anil" },
  { n: 11, symbol: "▲", name: "Priya" },
  { n: 19, symbol: "◆", name: "You" },
  { n: 6, symbol: "■", name: "Anil" },
];

export const calledNumbers = new Set(calledOrder.map((c) => c.n));

// Cursor sits on 15 (row 3, column 3); completed lines are row 2 and column 4.
export const cursorIndex = 12;
export const completedLines: { type: "row" | "col"; index: number }[] = [
  { type: "row", index: 1 },
  { type: "col", index: 3 },
];

export const lineStatus = {
  complete: 2,
  hint: "Column 1 needs 14 and 10.",
};

// Setup screen (1c): first six cells entered, cursor on cell 7.
export const setupEntered = [7, 14, 3, 22, 18, 11];
export const setupCursorIndex = 6;
export const setupRemaining = [
  1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 15, 16, 17, 19, 20, 21, 23, 24, 25,
];

export const levels = [
  { level: 1, grid: "3×3", word: "BUS" },
  { level: 2, grid: "4×4", word: "GAME" },
  { level: 3, grid: "5×5", word: "BINGO" },
  { level: 4, grid: "6×6", word: "WINNER" },
  { level: 5, grid: "7×7", word: "JACKPOT" },
  { level: 6, grid: "8×8", word: "CHAMPION" },
];

export const gameOverRows = [
  { label: "▲ Priya — 5 of 5", detail: "rows 1·4, cols 2·5, diagonal ↘" },
  { label: "■ Anil — 4 of 5", detail: "rows 2·3, col 1, diagonal ↗" },
  { label: "◆ You — 3 of 5", detail: "row 2, cols 3·4" },
];
