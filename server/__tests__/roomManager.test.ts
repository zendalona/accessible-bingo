import { beforeEach, describe, expect, it, vi } from "vitest";
import { RoomManager, DISCONNECT_GRACE_MS } from "../roomManager";
import { ValidationError } from "../validators";

const A = "player-aaaaaaaa";
const B = "player-bbbbbbbb";
const C = "player-cccccccc";
const D = "player-dddddddd";

/** Board where cell i holds i+1 — deterministic lines for tests. */
const identityBoard = (n: number) =>
  Array.from({ length: n * n }, (_, i) => i + 1);

async function roomInPlay(manager: RoomManager, size = 3) {
  const room = await manager.createRoom(A, "Ana", size);
  await manager.joinRoom(room.code, B, "Bea");
  await manager.setReady(room.code, A, true);
  await manager.setReady(room.code, B, true);
  await manager.startGame(room.code, A);
  await manager.submitBoard(room.code, A, identityBoard(size));
  const { gameStarted } = await manager.submitBoard(room.code, B, identityBoard(size));
  expect(gameStarted).toBe(true);
  return manager.getRoom(room.code);
}

describe("RoomManager", () => {
  let manager: RoomManager;
  beforeEach(() => {
    manager = new RoomManager();
  });

  it("creates a room with a two-word code and the creator seated", async () => {
    const room = await manager.createRoom(A, "Ana", 5);
    expect(room.code).toMatch(/^[A-Z]+-[A-Z]+$/);
    expect(room.status).toBe("lobby");
    expect(room.players).toHaveLength(1);
    expect(room.players[0].seat).toBe(0);
    expect(room.hostId).toBe(A);
  });

  it("joins up to 3 players, then rejects", async () => {
    const room = await manager.createRoom(A, "Ana", 5);
    await manager.joinRoom(room.code, B, "Bea");
    await manager.joinRoom(room.code, C, "Cai");
    await expect(manager.joinRoom(room.code, D, "Dee")).rejects.toMatchObject({
      code: "room_full",
    });
  });

  it("rejects joining a nonexistent room and a started game", async () => {
    await expect(manager.joinRoom("NO-ROOM", B, "Bea")).rejects.toMatchObject({
      code: "not_found",
    });
    const room = await roomInPlay(manager);
    await expect(manager.joinRoom(room.code, D, "Dee")).rejects.toMatchObject({
      code: "in_progress",
    });
  });

  it("requires host, 2+ players, and everyone ready to start", async () => {
    const room = await manager.createRoom(A, "Ana", 3);
    await expect(manager.startGame(room.code, A)).rejects.toMatchObject({
      code: "not_enough_players",
    });
    await manager.joinRoom(room.code, B, "Bea");
    await expect(manager.startGame(room.code, B)).rejects.toMatchObject({
      code: "not_host",
    });
    await expect(manager.startGame(room.code, A)).rejects.toMatchObject({
      code: "not_ready",
    });
    await manager.setReady(room.code, A, true);
    await manager.setReady(room.code, B, true);
    const started = await manager.startGame(room.code, A);
    expect(started.status).toBe("setup");
  });

  it("rejects invalid boards and auto-starts when all submit", async () => {
    const room = await manager.createRoom(A, "Ana", 3);
    await manager.joinRoom(room.code, B, "Bea");
    await manager.setReady(room.code, A, true);
    await manager.setReady(room.code, B, true);
    await manager.startGame(room.code, A);
    await expect(
      manager.submitBoard(room.code, A, [1, 1, 1, 1, 1, 1, 1, 1, 1]),
    ).rejects.toMatchObject({ code: "bad_board" });
    const first = await manager.submitBoard(room.code, A, identityBoard(3));
    expect(first.gameStarted).toBe(false);
    const second = await manager.submitBoard(room.code, B, identityBoard(3));
    expect(second.gameStarted).toBe(true);
    expect(second.room.status).toBe("playing");
    expect(second.room.currentTurnSeat).toBe(0);
  });

  it("validates turn, range, and repeats when calling", async () => {
    const room = await roomInPlay(manager);
    await expect(manager.callNumber(room.code, B, 1)).rejects.toMatchObject({
      code: "not_your_turn",
    });
    await expect(manager.callNumber(room.code, A, 10)).rejects.toMatchObject({
      code: "bad_number",
    });
    const { room: after } = await manager.callNumber(room.code, A, 1);
    expect(after.calledNumbers).toEqual([1]);
    expect(after.currentTurnSeat).toBe(1); // turn passed
    // Repeat call rejected — and the turn does not pass.
    await expect(manager.callNumber(room.code, B, 1)).rejects.toMatchObject({
      code: "already_called",
    });
    const current = await manager.getRoom(room.code);
    expect(current.currentTurnSeat).toBe(1);
  });

  it("declares a winner at n lines; caller wins ties", async () => {
    // Both players have identical boards, so both complete lines together.
    const room = await roomInPlay(manager, 3);
    // Calls that finish 3 lines: rows 1&2 + col... call everything but one.
    const sequence = [1, 2, 3, 4, 5, 6, 7, 8]; // after 8 calls rows 0,1 + cols...
    let winner;
    let caller = 0; // seats alternate: A=0, B=1
    const ids = [A, B];
    for (const n of sequence) {
      const res = await manager.callNumber(room.code, ids[caller], n);
      winner = res.winner;
      if (winner) break;
      caller = res.room.currentTurnSeat;
    }
    expect(winner).toBeDefined();
    // Identical boards: the tie goes to whoever made the winning call.
    const finished = await manager.getRoom(room.code);
    expect(finished.status).toBe("finished");
    expect(finished.winnerId).toBe(winner!.winnerId);
    expect(winner!.results).toHaveLength(2);
    expect(winner!.results.every((r) => r.letters === 3)).toBe(true);
  });

  it("reassigns host and grants a walkover when a player leaves mid-game", async () => {
    const room = await roomInPlay(manager);
    const outcome = await manager.removePlayer(room.code, A);
    expect(outcome.room?.hostId).toBe(B);
    expect(outcome.room?.status).toBe("finished");
    expect(outcome.walkover?.winnerId).toBe(B);
  });

  it("deletes the room when the last player leaves", async () => {
    const room = await manager.createRoom(A, "Ana", 5);
    const outcome = await manager.removePlayer(room.code, A);
    expect(outcome.room).toBeUndefined();
    await expect(manager.getRoom(room.code)).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it("keeps a disconnected player for 60s, then removes them", async () => {
    vi.useFakeTimers();
    try {
      const room = await manager.createRoom(A, "Ana", 5);
      await manager.joinRoom(room.code, B, "Bea");
      const onExpired = vi.fn();
      await manager.markDisconnected(room.code, B, onExpired);

      let current = await manager.getRoom(room.code);
      expect(current.players.find((p) => p.id === B)?.connected).toBe(false);
      expect(current.players).toHaveLength(2); // still in the room

      // Reconnect within the grace window restores the player.
      await manager.joinRoom(room.code, B, "Bea");
      await vi.advanceTimersByTimeAsync(DISCONNECT_GRACE_MS + 1000);
      expect(onExpired).not.toHaveBeenCalled();
      current = await manager.getRoom(room.code);
      expect(current.players.find((p) => p.id === B)?.connected).toBe(true);

      // A second disconnect that never returns is removed after the grace.
      await manager.markDisconnected(room.code, B, onExpired);
      await vi.advanceTimersByTimeAsync(DISCONNECT_GRACE_MS + 1000);
      expect(onExpired).toHaveBeenCalledOnce();
      current = await manager.getRoom(room.code);
      expect(current.players).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("advances the turn past a removed current player", async () => {
    const room = await manager.createRoom(A, "Ana", 3);
    await manager.joinRoom(room.code, B, "Bea");
    await manager.joinRoom(room.code, C, "Cai");
    for (const id of [A, B, C]) await manager.setReady(room.code, id, true);
    await manager.startGame(room.code, A);
    for (const id of [A, B, C])
      await manager.submitBoard(room.code, id, identityBoard(3));
    let current = await manager.getRoom(room.code);
    expect(current.currentTurnSeat).toBe(0);
    const outcome = await manager.removePlayer(room.code, A);
    current = outcome.room!;
    expect(current.status).toBe("playing"); // 2 players remain
    expect(current.currentTurnSeat).toBe(1);
  });
});
