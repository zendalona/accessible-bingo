/* Headless two-client smoke test of the full multiplayer flow. */
import { io, type Socket } from "socket.io-client";

const URL = `http://localhost:${process.env.PORT ?? 4123}`;
const A_ID = "smoke-player-aaaa-1111";
const B_ID = "smoke-player-bbbb-2222";

const results: string[] = [];
function check(label: string, ok: boolean) {
  results.push(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) console.error(`FAILED: ${label}`);
}

function connect(playerId: string, name: string): Socket {
  return io(URL, { auth: { playerId, name }, transports: ["websocket"] });
}

function once<T>(s: Socket, event: string, timeoutMs = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout waiting for ${event}`)), timeoutMs);
    s.once(event, (payload: T) => {
      clearTimeout(t);
      resolve(payload);
    });
  });
}

function emitAck<T>(s: Socket, event: string, payload: unknown): Promise<T> {
  return new Promise((resolve) => s.emit(event, payload, resolve));
}

const identity = Array.from({ length: 9 }, (_, i) => i + 1);
const reversed = [...identity].reverse();

async function main() {
  const a = connect(A_ID, "Ana");
  const b = connect(B_ID, "Bea");
  await Promise.all([once(a, "connect"), once(b, "connect")]);

  // Create + join
  const created = (await emitAck(a, "create_room", { name: "Ana", size: 3 })) as {
    ok: boolean;
    data: { code: string };
  };
  check("create_room acks with a two-word code", created.ok && /^[A-Z]+-[A-Z]+$/.test(created.data.code));
  const code = created.data.code;

  const joinedPromise = once<{ name: string }>(a, "player_joined");
  const joined = (await emitAck(b, "join_room", { code, name: "Bea" })) as {
    ok: boolean;
    data: { players: { name: string }[]; status: string };
  };
  check("join_room acks with 2 players in lobby", joined.ok && joined.data.players.length === 2);
  check("host receives player_joined", (await joinedPromise).name === "Bea");

  const badJoin = (await emitAck(connect("smoke-ghost-9999", "Ghost"), "join_room", {
    code: "NO-SUCHROOM",
    name: "Ghost",
  })) as { ok: boolean; error?: { code: string } };
  check("joining a missing room fails with not_found", !badJoin.ok && badJoin.error?.code === "not_found");

  // Ready + start
  a.emit("player_ready", { ready: true });
  b.emit("player_ready", { ready: true });
  await once(a, "room_updated");
  const started = once<{ status: string }>(b, "game_started");
  a.emit("start_game");
  check("start_game broadcasts game_started(setup)", (await started).status === "setup");

  // Submit boards → auto-start
  const aState = once<{ status: string; yourBoard?: number[] }>(a, "game_state_updated");
  a.emit("submit_board", { board: identity });
  check("first submit stays in setup", (await aState).status === "setup");

  const badBoard = once<{ code: string }>(b, "error");
  b.emit("submit_board", { board: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  check("duplicate-filled board rejected", (await badBoard).code === "bad_board");

  const playing = once<{ status: string; yourBoard?: number[]; currentTurnSeat: number }>(b, "game_state_updated");
  b.emit("submit_board", { board: reversed });
  const playState = await playing;
  check("all boards in → status playing, seat 0 turn", playState.status === "playing" && playState.currentTurnSeat === 0);
  check("personalized state carries own board only", JSON.stringify(playState.yourBoard) === JSON.stringify(reversed));

  // Turn validation
  const notYourTurn = once<{ code: string }>(b, "error");
  b.emit("call_number", { number: 5 });
  check("out-of-turn call rejected", (await notYourTurn).code === "not_your_turn");

  const turnChange = once<{ seat: number }>(a, "turn_changed");
  a.emit("call_number", { number: 1 });
  check("valid call passes the turn to seat 1", (await turnChange).seat === 1);

  const repeat = once<{ code: string }>(b, "error");
  b.emit("call_number", { number: 1 });
  check("repeat call rejected (turn keeps)", (await repeat).code === "already_called");

  // Play until someone wins (identical line-sets → caller wins the tie).
  const winner: { current: { winnerId: string; results: { letters: number }[] } | null } = { current: null };
  a.on("winner_declared", (w) => (winner.current = w));
  if (process.env.DEBUG) {
    for (const [label, s] of [["A", a], ["B", b]] as const) {
      s.on("error", (e) => console.log(`[${label}] error:`, e));
      s.on("turn_changed", (t) => console.log(`[${label}] turn_changed:`, t));
      s.on("winner_declared", (w) => console.log(`[${label}] winner:`, w.winnerId));
    }
  }
  // Track the turn from the server's own broadcasts — no local guessing.
  let turnSeat = 1;
  a.on("turn_changed", (t: { seat: number }) => (turnSeat = t.seat));
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let lastCaller = "";
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9]) {
    if (winner.current) break;
    const caller = turnSeat === 0 ? a : b;
    lastCaller = turnSeat === 0 ? A_ID : B_ID;
    const before = turnSeat;
    caller.emit("call_number", { number: n });
    const deadline = Date.now() + 2000;
    while (!winner.current && turnSeat === before && Date.now() < deadline) {
      await sleep(25);
    }
  }
  await new Promise((r) => setTimeout(r, 300));
  check("winner declared", winner.current !== null);
  check("tie goes to the caller", winner.current?.winnerId === lastCaller);
  check("results include both players' lines", winner.current?.results.length === 2);

  // Reconnection: a brand-new socket with A's UUID restores full state.
  a.disconnect();
  const a2 = connect(A_ID, "Ana");
  await once(a2, "connect");
  const rejoin = (await emitAck(a2, "join_room", { code, name: "Ana" })) as {
    ok: boolean;
    data: { status: string; yourBoard?: number[]; calledNumbers: number[] };
  };
  check(
    "reconnect restores status/board/called numbers",
    rejoin.ok &&
      rejoin.data.status === "finished" &&
      JSON.stringify(rejoin.data.yourBoard) === JSON.stringify(identity) &&
      rejoin.data.calledNumbers.length > 0,
  );

  // Rematch resets to setup for everyone.
  const rematchState = once<{ status: string }>(b, "game_started");
  a2.emit("rematch", { size: 4 });
  const rem = await rematchState;
  check("rematch returns everyone to setup at new size", rem.status === "setup");

  console.log("\n" + results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL")).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error("SMOKE TEST ERROR:", e);
  console.log(results.join("\n"));
  process.exit(1);
});
