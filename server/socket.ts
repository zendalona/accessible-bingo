import type { Server, Socket } from "socket.io";
import type {
  ClientToServerEvents,
  GameError,
  PublicPlayer,
  Room,
  RoomSnapshot,
  ServerToClientEvents,
  SocketData,
} from "./types";
import { authenticateSocket } from "./auth";
import { evaluate } from "./bingoGame";
import { LiveKitTokenService, loadLiveKitConfig } from "./livekit/tokenService";
import { RoomManager, type RemovalOutcome } from "./roomManager";
import { ValidationError, normalizeRoomCode, validateSize } from "./validators";

type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<never, never>, SocketData>;
type Sock = Socket<ClientToServerEvents, ServerToClientEvents, Record<never, never>, SocketData>;

const channel = (code: string) => `room:${code}`;

/** Node fires anything longer than this immediately. */
const MAX_TIMER_MS = 2_147_483_647;

function toGameError(e: unknown): GameError {
  if (e instanceof ValidationError) return { code: e.code, message: e.message };
  console.error("[socket] unexpected error:", e);
  return { code: "internal", message: "Something went wrong. Please try again." };
}

function toPublicPlayer(room: Room, playerId: string): PublicPlayer {
  const p = room.players.find((pl) => pl.id === playerId)!;
  const called = new Set(room.calledNumbers);
  return {
    id: p.id,
    name: p.name,
    seat: p.seat,
    ready: p.ready,
    connected: p.connected,
    letters: p.board ? evaluate(p.board, called, room.size).letters : 0,
  };
}

/** Public view: everyone's status + letters, nobody's board. */
function publicSnapshot(room: Room): RoomSnapshot {
  return {
    code: room.code,
    size: room.size,
    status: room.status,
    hostId: room.hostId,
    players: room.players
      .slice()
      .sort((a, b) => a.seat - b.seat)
      .map((p) => toPublicPlayer(room, p.id)),
    currentTurnSeat: room.currentTurnSeat,
    calledNumbers: [...room.calledNumbers],
    callHistory: [...room.callHistory],
    winnerId: room.winnerId,
  };
}

export function registerSocketHandlers(io: IO) {
  const manager = new RoomManager();
  // Read lazily here — registerSocketHandlers runs after app.prepare(), by
  // which point Next's loadEnvConfig has populated process.env.
  const lkConfig = loadLiveKitConfig();
  const audioTokens = lkConfig ? new LiveKitTokenService(lkConfig) : null;
  if (!audioTokens) {
    console.warn(
      "[livekit] LIVEKIT_API_KEY/LIVEKIT_API_SECRET not set — voice chat disabled.",
    );
  }
  // Latest socket per authenticated user id — used for personalized
  // (board-carrying) emits. One account is one player, so a second tab
  // supersedes the first rather than becoming a second seat.
  const socketsByPlayer = new Map<string, string>();

  /** game_state_updated carries each recipient's own board and nothing more. */
  function emitPersonalized(room: Room) {
    const snap = publicSnapshot(room);
    for (const p of room.players) {
      const socketId = socketsByPlayer.get(p.id);
      if (socketId) {
        io.to(socketId).emit("game_state_updated", { ...snap, yourBoard: p.board });
      }
    }
  }

  function broadcastRemoval(code: string, outcome: RemovalOutcome) {
    io.to(channel(code)).emit("player_left", {
      playerId: outcome.removed.id,
      name: outcome.removed.name,
    });
    if (!outcome.room) return; // room deleted
    io.to(channel(code)).emit("room_updated", publicSnapshot(outcome.room));
    emitPersonalized(outcome.room);
    if (outcome.walkover) io.to(channel(code)).emit("winner_declared", outcome.walkover);
  }

  // Nothing reaches a handler until the Supabase session behind the handshake
  // has been verified. Every later handler can therefore trust socket.data.
  io.use(async (socket, next) => {
    try {
      const identity = await authenticateSocket(socket.handshake.auth?.accessToken);
      socket.data.userId = identity.userId;
      socket.data.username = identity.username;
      socket.data.expiresAtMs = identity.expiresAtMs;
      next();
    } catch (e) {
      // socket.io serializes `message` to the client's connect_error handler.
      next(e instanceof Error ? e : new Error("Please sign in to play."));
    }
  });

  io.on("connection", (socket: Sock) => {
    const playerId = socket.data.userId;

    // The same account elsewhere: tell the older socket instead of leaving it
    // on a board that quietly stops receiving personalized updates.
    const prior = socketsByPlayer.get(playerId);
    if (prior && prior !== socket.id) {
      io.to(prior).emit("session_superseded");
    }
    socketsByPlayer.set(playerId, socket.id);

    // A verified session does not last forever. Dropping the socket at expiry
    // forces a reconnect with a fresh token; the 60s disconnect grace in
    // RoomManager covers the gap, so the seat, board and progress survive.
    //
    // Only scheduled when the token actually carries a sane expiry: a missing
    // one would otherwise drop the socket immediately and put the client in a
    // reconnect loop, and a nonsense one past Node's 32-bit timer limit would
    // fire straight away for the same reason.
    const ttl = socket.data.expiresAtMs - Date.now();
    const expiryTimer =
      ttl > 0 && ttl <= MAX_TIMER_MS
        ? setTimeout(() => socket.disconnect(true), ttl)
        : null;

    socket.on("create_room", async (payload, ack) => {
      try {
        const name = socket.data.username;
        const size = validateSize(payload?.size);
        const room = await manager.createRoom(playerId, name, size);
        socket.data.roomCode = room.code;
        await socket.join(channel(room.code));
        socket.emit("room_created", publicSnapshot(room));
        ack?.({ ok: true, data: { code: room.code } });
      } catch (e) {
        ack?.({ ok: false, error: toGameError(e) });
      }
    });

    socket.on("join_room", async (payload, ack) => {
      try {
        const code = normalizeRoomCode(payload?.code);
        const name = socket.data.username;
        const { room, player, rejoined } = await manager.joinRoom(code, playerId, name);
        socket.data.roomCode = code;
        await socket.join(channel(code));
        if (!rejoined) {
          socket.to(channel(code)).emit("player_joined", toPublicPlayer(room, player.id));
        }
        io.to(channel(code)).emit("room_updated", publicSnapshot(room));
        // Reconnection restore: the joiner's snapshot carries their own board.
        ack?.({ ok: true, data: { ...publicSnapshot(room), yourBoard: player.board } });
      } catch (e) {
        ack?.({ ok: false, error: toGameError(e) });
      }
    });

    socket.on("player_ready", async (payload) => {
      await guarded(socket, async (code) => {
        const room = await manager.setReady(code, playerId, payload?.ready === true);
        io.to(channel(code)).emit("room_updated", publicSnapshot(room));
      });
    });

    socket.on("set_level", async (payload) => {
      await guarded(socket, async (code) => {
        const room = await manager.setLevel(code, playerId, payload?.size);
        io.to(channel(code)).emit("room_updated", publicSnapshot(room));
      });
    });

    socket.on("start_game", async () => {
      await guarded(socket, async (code) => {
        const room = await manager.startGame(code, playerId);
        io.to(channel(code)).emit("game_started", publicSnapshot(room));
      });
    });

    socket.on("submit_board", async (payload) => {
      await guarded(socket, async (code) => {
        const { room, gameStarted } = await manager.submitBoard(code, playerId, payload?.board);
        emitPersonalized(room);
        if (gameStarted) {
          const current = room.players.find((p) => p.seat === room.currentTurnSeat);
          if (current) {
            io.to(channel(code)).emit("turn_changed", {
              seat: room.currentTurnSeat,
              playerId: current.id,
            });
          }
        }
      });
    });

    socket.on("call_number", async (payload) => {
      await guarded(socket, async (code) => {
        const { room, winner } = await manager.callNumber(code, playerId, payload?.number);
        emitPersonalized(room);
        if (winner) {
          io.to(channel(code)).emit("winner_declared", winner);
        } else {
          const current = room.players.find((p) => p.seat === room.currentTurnSeat);
          if (current) {
            io.to(channel(code)).emit("turn_changed", {
              seat: room.currentTurnSeat,
              playerId: current.id,
            });
          }
        }
      });
    });

    socket.on("rematch", async (payload) => {
      await guarded(socket, async (code) => {
        const room = await manager.rematch(code, playerId, payload?.size);
        io.to(channel(code)).emit("game_started", publicSnapshot(room));
        emitPersonalized(room);
      });
    });

    socket.on("leave_room", async () => {
      await guarded(socket, async (code) => {
        const outcome = await manager.removePlayer(code, playerId);
        socket.data.roomCode = undefined;
        await socket.leave(channel(code));
        broadcastRemoval(code, outcome);
      });
    });

    // Ack-style like join_room (not `guarded` — failures must flow through
    // the ack, not the error event, so the caller can react in place).
    socket.on("request_audio_token", async (ack) => {
      try {
        const code = socket.data.roomCode;
        if (!code) throw new ValidationError("no_room", "Join a room first.");
        if (!audioTokens || !lkConfig) {
          throw new ValidationError(
            "voice_unavailable",
            "Voice chat is not configured on this server.",
          );
        }
        const token = await audioTokens.createToken({
          identity: playerId,
          name: socket.data.username,
          roomCode: code,
        });
        ack?.({
          ok: true,
          data: { token, identity: playerId, ttlSeconds: lkConfig.tokenTtlSeconds },
        });
      } catch (e) {
        ack?.({ ok: false, error: toGameError(e) });
      }
    });

    socket.on("disconnect", async () => {
      if (expiryTimer) clearTimeout(expiryTimer);
      // A newer socket for the same account (reload, second tab) may already own
      // this player. Everything below must stay inside the guard: marking the
      // player disconnected while a live socket holds it would show them offline
      // and hand their turn away, because nextTurnSeat prefers connected players.
      if (socketsByPlayer.get(playerId) !== socket.id) return;
      socketsByPlayer.delete(playerId);

      const code = socket.data.roomCode;
      if (!code) return;
      const room = await manager.markDisconnected(code, playerId, (outcome) =>
        broadcastRemoval(code, outcome),
      );
      if (room) io.to(channel(code)).emit("room_updated", publicSnapshot(room));
    });
  });

  /** Runs a handler that needs an active room; failures go to the `error` event. */
  async function guarded(socket: Sock, fn: (code: string) => Promise<void>) {
    try {
      const code = socket.data.roomCode;
      if (!code) throw new ValidationError("no_room", "Join a room first.");
      await fn(code);
    } catch (e) {
      socket.emit("error", toGameError(e));
    }
  }
}
