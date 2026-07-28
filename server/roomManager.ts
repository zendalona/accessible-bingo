import { MAX_PLAYERS, MIN_PLAYERS, type Player, type PlayerResult, type Room } from "./types";
import { evaluate, validateBoard } from "./bingoGame";
import { randomRoomCode } from "./words";
import { ValidationError, validateSize } from "./validators";

export { MAX_PLAYERS, MIN_PLAYERS };
export const DISCONNECT_GRACE_MS = 60_000;

/**
 * Storage boundary. In-memory for now; a Redis adapter can implement the same
 * async interface later without touching RoomManager call sites.
 */
export interface RoomStore {
  get(code: string): Promise<Room | undefined>;
  set(room: Room): Promise<void>;
  delete(code: string): Promise<void>;
  has(code: string): Promise<boolean>;
}

export class InMemoryRoomStore implements RoomStore {
  private rooms = new Map<string, Room>();
  async get(code: string) {
    return this.rooms.get(code);
  }
  async set(room: Room) {
    this.rooms.set(room.code, room);
  }
  async delete(code: string) {
    this.rooms.delete(code);
  }
  async has(code: string) {
    return this.rooms.has(code);
  }
}

export interface RemovalOutcome {
  /** undefined when the room was deleted (last player left). */
  room?: Room;
  removed: Player;
  /** Set when a mid-game removal left one player standing — they win. */
  walkover?: { winnerId: string; results: PlayerResult[] };
}

export class RoomManager {
  private removalTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private store: RoomStore = new InMemoryRoomStore()) {}

  async createRoom(playerId: string, name: string, size: number): Promise<Room> {
    validateSize(size);
    let code = randomRoomCode();
    while (await this.store.has(code)) code = randomRoomCode();

    const room: Room = {
      code,
      size,
      status: "lobby",
      hostId: playerId,
      players: [this.newPlayer(playerId, name, 0)],
      currentTurnSeat: 0,
      calledNumbers: [],
      callHistory: [],
    };
    await this.store.set(room);
    return room;
  }

  async getRoom(code: string): Promise<Room> {
    const room = await this.store.get(code);
    if (!room) throw new ValidationError("not_found", "Room not found.");
    return room;
  }

  async joinRoom(
    code: string,
    playerId: string,
    name: string,
  ): Promise<{ room: Room; player: Player; rejoined: boolean }> {
    const room = await this.getRoom(code);

    // Reconnection: the same UUID re-enters at any game status.
    const existing = room.players.find((p) => p.id === playerId);
    if (existing) {
      existing.connected = true;
      existing.disconnectedAt = undefined;
      existing.name = name;
      this.cancelRemoval(code, playerId);
      await this.store.set(room);
      return { room, player: existing, rejoined: true };
    }

    if (room.status !== "lobby") {
      throw new ValidationError("in_progress", "This game has already started.");
    }
    if (room.players.length >= MAX_PLAYERS) {
      throw new ValidationError("room_full", "This room is full.");
    }

    const takenSeats = new Set(room.players.map((p) => p.seat));
    let seat = 0;
    while (takenSeats.has(seat)) seat++;
    const player = this.newPlayer(playerId, name, seat);
    room.players.push(player);
    await this.store.set(room);
    return { room, player, rejoined: false };
  }

  async setReady(code: string, playerId: string, ready: boolean): Promise<Room> {
    const room = await this.getRoom(code);
    if (room.status !== "lobby") {
      throw new ValidationError("bad_state", "Ready is only used in the lobby.");
    }
    this.requirePlayer(room, playerId).ready = ready;
    await this.store.set(room);
    return room;
  }

  async setLevel(code: string, playerId: string, size: number): Promise<Room> {
    const room = await this.getRoom(code);
    this.requireHost(room, playerId);
    if (room.status !== "lobby") {
      throw new ValidationError("bad_state", "The level can only change in the lobby.");
    }
    room.size = validateSize(size);
    await this.store.set(room);
    return room;
  }

  async startGame(code: string, playerId: string): Promise<Room> {
    const room = await this.getRoom(code);
    this.requireHost(room, playerId);
    if (room.status !== "lobby") {
      throw new ValidationError("bad_state", "The game has already started.");
    }
    if (room.players.length < MIN_PLAYERS) {
      throw new ValidationError("not_enough_players", "Need at least 2 players.");
    }
    if (!room.players.every((p) => p.ready)) {
      throw new ValidationError("not_ready", "Everyone must be ready first.");
    }
    this.enterSetup(room);
    await this.store.set(room);
    return room;
  }

  async submitBoard(
    code: string,
    playerId: string,
    board: unknown,
  ): Promise<{ room: Room; gameStarted: boolean }> {
    const room = await this.getRoom(code);
    if (room.status !== "setup") {
      throw new ValidationError("bad_state", "Boards are submitted during setup.");
    }
    if (!validateBoard(board, room.size)) {
      throw new ValidationError(
        "bad_board",
        `The board must contain each number 1–${room.size * room.size} exactly once.`,
      );
    }
    const player = this.requirePlayer(room, playerId);
    player.board = board;
    player.ready = true; // in setup, ready == board submitted

    // Every submitted board auto-starts the game.
    let gameStarted = false;
    if (room.players.every((p) => p.ready)) {
      room.status = "playing";
      room.currentTurnSeat = Math.min(...room.players.map((p) => p.seat));
      gameStarted = true;
    }
    await this.store.set(room);
    return { room, gameStarted };
  }

  async callNumber(
    code: string,
    playerId: string,
    number: number,
  ): Promise<{ room: Room; winner?: { winnerId: string; results: PlayerResult[] } }> {
    const room = await this.getRoom(code);
    if (room.status !== "playing") {
      throw new ValidationError("bad_state", "The game is not active.");
    }
    const player = this.requirePlayer(room, playerId);
    if (player.seat !== room.currentTurnSeat) {
      throw new ValidationError("not_your_turn", "It is not your turn.");
    }
    if (!Number.isInteger(number) || number < 1 || number > room.size * room.size) {
      throw new ValidationError("bad_number", `Numbers go from 1 to ${room.size * room.size}.`);
    }
    if (room.calledNumbers.includes(number)) {
      // Repeat call: rejected, turn does NOT pass.
      throw new ValidationError("already_called", `${number} was already called.`);
    }

    room.calledNumbers.push(number);
    room.callHistory.push({ number, playerId });

    // Marking is server-derived: every board is checked against the call list.
    const called = new Set(room.calledNumbers);
    const finished = room.players.filter(
      (p) => p.board && evaluate(p.board, called, room.size).won,
    );

    let winner: { winnerId: string; results: PlayerResult[] } | undefined;
    if (finished.length > 0) {
      // Tie-break: the caller wins their own call; otherwise lowest seat.
      const winnerPlayer =
        finished.find((p) => p.id === playerId) ??
        finished.reduce((a, b) => (a.seat < b.seat ? a : b));
      room.status = "finished";
      room.winnerId = winnerPlayer.id;
      winner = { winnerId: winnerPlayer.id, results: this.buildResults(room) };
    } else {
      room.currentTurnSeat = this.nextTurnSeat(room, room.currentTurnSeat);
    }

    await this.store.set(room);
    return { room, winner };
  }

  async rematch(code: string, playerId: string, size?: number): Promise<Room> {
    const room = await this.getRoom(code);
    this.requireHost(room, playerId);
    if (room.status !== "finished") {
      throw new ValidationError("bad_state", "Rematch is available after a game ends.");
    }
    if (size !== undefined) room.size = validateSize(size);
    this.enterSetup(room);
    await this.store.set(room);
    return room;
  }

  /**
   * Disconnect grace: the player stays in the room for 60s so a reload or
   * network blip can reconnect with the same UUID and restore state.
   */
  async markDisconnected(
    code: string,
    playerId: string,
    onExpired: (outcome: RemovalOutcome) => void,
  ): Promise<Room | undefined> {
    const room = await this.store.get(code);
    const player = room?.players.find((p) => p.id === playerId);
    if (!room || !player) return undefined;

    player.connected = false;
    player.disconnectedAt = Date.now();
    await this.store.set(room);

    this.cancelRemoval(code, playerId);
    const timer = setTimeout(async () => {
      this.removalTimers.delete(this.timerKey(code, playerId));
      const current = await this.store.get(code);
      const stillGone = current?.players.find((p) => p.id === playerId)?.connected === false;
      if (!stillGone) return;
      onExpired(await this.removePlayer(code, playerId));
    }, DISCONNECT_GRACE_MS);
    this.removalTimers.set(this.timerKey(code, playerId), timer);
    return room;
  }

  cancelRemoval(code: string, playerId: string) {
    const key = this.timerKey(code, playerId);
    const timer = this.removalTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.removalTimers.delete(key);
    }
  }

  async removePlayer(code: string, playerId: string): Promise<RemovalOutcome> {
    const room = await this.getRoom(code);
    const removed = this.requirePlayer(room, playerId);
    this.cancelRemoval(code, playerId);
    room.players = room.players.filter((p) => p.id !== playerId);

    if (room.players.length === 0) {
      await this.store.delete(code);
      return { removed };
    }

    // Host hand-off to the lowest remaining seat.
    if (room.hostId === playerId) {
      room.hostId = room.players.reduce((a, b) => (a.seat < b.seat ? a : b)).id;
    }

    let walkover: RemovalOutcome["walkover"];
    if (room.status === "playing") {
      if (room.players.length < MIN_PLAYERS) {
        const survivor = room.players[0];
        room.status = "finished";
        room.winnerId = survivor.id;
        walkover = { winnerId: survivor.id, results: this.buildResults(room) };
      } else if (removed.seat === room.currentTurnSeat) {
        room.currentTurnSeat = this.nextTurnSeat(room, removed.seat);
      }
    } else if (room.status === "setup") {
      if (room.players.length < MIN_PLAYERS) {
        room.status = "lobby";
        room.players.forEach((p) => {
          p.ready = false;
          p.board = undefined;
        });
      } else if (room.players.every((p) => p.ready)) {
        // The leaver was the last unsubmitted board — start without them.
        room.status = "playing";
        room.currentTurnSeat = Math.min(...room.players.map((p) => p.seat));
      }
    }

    await this.store.set(room);
    return { room, removed, walkover };
  }

  buildResults(room: Room): PlayerResult[] {
    const called = new Set(room.calledNumbers);
    return room.players
      .slice()
      .sort((a, b) => a.seat - b.seat)
      .map((p) => {
        const ev = p.board ? evaluate(p.board, called, room.size) : undefined;
        return {
          playerId: p.id,
          name: p.name,
          seat: p.seat,
          letters: ev?.letters ?? 0,
          lines: ev?.completedLines ?? [],
        };
      });
  }

  /** Next occupied seat clockwise, preferring connected players. */
  private nextTurnSeat(room: Room, fromSeat: number): number {
    const seats = room.players.map((p) => p.seat).sort((a, b) => a - b);
    const ordered = [...seats.filter((s) => s > fromSeat), ...seats.filter((s) => s <= fromSeat)];
    const connectedNext = ordered.find(
      (s) => room.players.find((p) => p.seat === s)?.connected,
    );
    return connectedNext ?? ordered[0];
  }

  private enterSetup(room: Room) {
    room.status = "setup";
    room.calledNumbers = [];
    room.callHistory = [];
    room.winnerId = undefined;
    room.currentTurnSeat = 0;
    room.players.forEach((p) => {
      p.ready = false;
      p.board = undefined;
    });
  }

  private newPlayer(id: string, name: string, seat: number): Player {
    return { id, name, seat, ready: false, connected: true };
  }

  private requirePlayer(room: Room, playerId: string): Player {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) throw new ValidationError("not_in_room", "You are not in this room.");
    return player;
  }

  private requireHost(room: Room, playerId: string) {
    if (room.hostId !== playerId) {
      throw new ValidationError("not_host", "Only the room creator can do that.");
    }
  }

  private timerKey(code: string, playerId: string) {
    return `${code}:${playerId}`;
  }
}
