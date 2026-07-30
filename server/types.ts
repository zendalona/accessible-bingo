// Shared types for server and client. Client code must only import types
// (and the pure engine) from server/ — never runtime server modules.

export type GameStatus = "lobby" | "setup" | "playing" | "finished";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 3;

export interface Player {
  id: string; // auth.users.id — verified at the handshake, never client-supplied
  name: string; // username from public.profiles, derived from the signup email
  seat: number; // 0..2, clockwise turn order by join order
  ready: boolean; // lobby: ready to start · setup: board submitted
  board?: number[]; // flat, length size² — never sent to other players
  connected: boolean;
  disconnectedAt?: number;
}

export interface Room {
  code: string; // canonical "TIGER-MOON"
  size: number; // grid size N (3..8)
  status: GameStatus;
  hostId: string;
  players: Player[];
  currentTurnSeat: number;
  calledNumbers: number[];
  callHistory: CallRecord[];
  winnerId?: string;
}

export interface CallRecord {
  number: number;
  playerId: string;
}

export type LineType = "row" | "col" | "diag" | "anti";

export interface LineDescriptor {
  type: LineType;
  index: number; // row/col index; 0 for diagonals
  cells: number[]; // board indices forming the line
}

// What everyone may see about a player — no board.
export interface PublicPlayer {
  id: string;
  name: string;
  seat: number;
  ready: boolean;
  connected: boolean;
  letters: number; // completed lines, capped at size
}

// Room state as sent to clients. `yourBoard` is only present on
// personalized emits — each socket receives its own board, nobody else's.
export interface RoomSnapshot {
  code: string;
  size: number;
  status: GameStatus;
  hostId: string;
  players: PublicPlayer[];
  currentTurnSeat: number;
  calledNumbers: number[];
  callHistory: CallRecord[];
  winnerId?: string;
  yourBoard?: number[];
}

export interface PlayerResult {
  playerId: string;
  name: string;
  seat: number;
  letters: number;
  lines: LineDescriptor[];
}

export interface GameError {
  code: string;
  message: string;
}

export type Ack<T> =
  | { ok: true; data: T }
  | { ok: false; error: GameError };

// Grant for joining the LiveKit voice room that mirrors the game room.
export interface AudioTokenGrant {
  token: string; // LiveKit JWT
  identity: string; // = playerId, so the client can sanity-check
  ttlSeconds: number;
}

export interface ClientToServerEvents {
  // Neither event carries a name: the player's identity comes from the
  // authenticated handshake, so there is nothing client-supplied to trust.
  create_room: (
    payload: { size: number },
    ack: (res: Ack<{ code: string }>) => void,
  ) => void;
  join_room: (
    payload: { code: string },
    ack: (res: Ack<RoomSnapshot>) => void,
  ) => void;
  player_ready: (payload: { ready: boolean }) => void;
  set_level: (payload: { size: number }) => void;
  start_game: () => void;
  submit_board: (payload: { board: number[] }) => void;
  call_number: (payload: { number: number }) => void;
  rematch: (payload: { size?: number }) => void;
  leave_room: () => void;
  // No payload: room comes from socket.data.roomCode, identity from the
  // authenticated socket — nothing client-supplied to trust.
  request_audio_token: (ack: (res: Ack<AudioTokenGrant>) => void) => void;
}

export interface ServerToClientEvents {
  room_created: (snapshot: RoomSnapshot) => void;
  player_joined: (player: PublicPlayer) => void;
  player_left: (payload: { playerId: string; name: string }) => void;
  room_updated: (snapshot: RoomSnapshot) => void;
  game_started: (snapshot: RoomSnapshot) => void;
  game_state_updated: (snapshot: RoomSnapshot) => void;
  turn_changed: (payload: { seat: number; playerId: string }) => void;
  winner_declared: (payload: {
    winnerId: string;
    results: PlayerResult[];
  }) => void;
  error: (error: GameError) => void;
  /**
   * The same account connected somewhere else and now owns this player. Sent to
   * the older socket, which would otherwise sit on a board that silently stops
   * updating. Mirrors LiveKit's DUPLICATE_IDENTITY handling.
   */
  session_superseded: () => void;
}

export interface SocketData {
  /** auth.users.id, set by the handshake middleware. */
  userId: string;
  /** Display name from the authenticated profile — never from a payload. */
  username: string;
  /** Access-token expiry in ms; the socket is dropped when it passes. */
  expiresAtMs: number;
  roomCode?: string;
}
