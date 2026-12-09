// Ride or Die game server: "Chuyền lốp" (a hot-potato game: a tyre about to burst) over Socket.IO.
//
// The server owns the game: who holds the bomb, when it explodes (hidden from players),
// the quick questions and their answers. Players prove who they are with a short-lived
// token signed by the Next.js app (GAME_SECRET); finished games are sent back to the app
// (APP_URL/api/game/result) to build the leaderboard.
//
// Env: GAME_SECRET (shared with the app), APP_URL (e.g. https://ride.example.com),
//      ALLOWED_ORIGINS (comma separated, defaults to APP_URL), PORT (Render sets it).

import { createServer } from "node:http";
import { randomInt, randomUUID } from "node:crypto";
import { Server } from "socket.io";
import { jwtVerify } from "jose";

const PORT = Number(process.env.PORT || 4000);
const SECRET = process.env.GAME_SECRET;
const APP_URL = (process.env.APP_URL || "").replace(/\/$/, "");
const ORIGINS = (process.env.ALLOWED_ORIGINS || APP_URL)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
if (!SECRET) {
  console.error("GAME_SECRET is not set");
  process.exit(1);
}
const key = new TextEncoder().encode(SECRET);

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 12;
const FUSE_MIN_MS = 15_000;
const FUSE_MAX_MS = 40_000;
const WRONG_LOCK_MS = 2_000;
const BETWEEN_ROUNDS_MS = 4_000;
const EMPTY_ROOM_TTL_MS = 5 * 60_000;

/* --------------------------------- questions -------------------------------- */

const COLORS = [
  { name: "ĐỎ", hex: "#ef4444" },
  { name: "XANH LÁ", hex: "#22c55e" },
  { name: "XANH DƯƠNG", hex: "#3b82f6" },
  { name: "VÀNG", hex: "#eab308" },
  { name: "TÍM", hex: "#a855f7" },
  { name: "CAM", hex: "#f97316" },
  { name: "HỒNG", hex: "#ec4899" },
];
const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** A quick question: { id, kind, prompt, color?, options: string[] } + the answer kept on the server. */
function makeQuestion() {
  const id = randomUUID();
  if (randomInt(2) === 0) {
    // mental maths
    const op = randomInt(3);
    let a, b, answer, prompt;
    if (op === 0) {
      a = randomInt(2, 10);
      b = randomInt(2, 10);
      answer = a * b;
      prompt = `${a} × ${b}`;
    } else if (op === 1) {
      a = randomInt(11, 60);
      b = randomInt(11, 40);
      answer = a + b;
      prompt = `${a} + ${b}`;
    } else {
      a = randomInt(30, 99);
      b = randomInt(11, a);
      answer = a - b;
      prompt = `${a} − ${b}`;
    }
    const wrong = new Set();
    while (wrong.size < 3) {
      const w = answer + (randomInt(2) ? 1 : -1) * randomInt(1, 11);
      if (w !== answer && w >= 0) wrong.add(w);
    }
    const options = shuffle([answer, ...wrong].map(String));
    return { q: { id, kind: "math", prompt: `${prompt} = ?`, options }, answer: String(answer) };
  }
  // colour of the ink, not the word
  const [word, ink, ...rest] = shuffle(COLORS);
  const options = shuffle([ink, word, rest[0], rest[1]]).map((c) => c.name);
  return {
    q: { id, kind: "color", prompt: word.name, color: ink.hex, options },
    answer: ink.name,
  };
}

/* ----------------------------------- rooms ---------------------------------- */

/**
 * room: { code, hostId, state: "lobby"|"playing"|"between"|"ended", players: Map<userId, player>,
 *         holderId, roundStartedAt, fuseTimer, nextTimer, question, answer, lockedUntil, passReady,
 *         booms: userId[] (order of elimination), winnerId, emptySince }
 * player: { id, name, avatarUrl, socketId, connected, alive }
 */
const rooms = new Map();

function newCode() {
  for (;;) {
    const code = String(randomInt(1000, 10000));
    if (!rooms.has(code)) return code;
  }
}

/** What every player sees (no fuse time, no answers). */
function publicState(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    state: room.state,
    holderId: room.holderId,
    roundStartedAt: room.roundStartedAt,
    tyreOwner: room.tyreOwner,
    winnerId: room.winnerId,
    booms: room.booms,
    players: [...room.players.values()].map((p) => ({
      id: p.id,
      name: p.name,
      avatarUrl: p.avatarUrl,
      connected: p.connected,
      alive: p.alive,
    })),
  };
}

const broadcast = (room) => io.to(room.code).emit("room", publicState(room));

/** The holder's own view: the question to answer, or the people to throw the bomb at. */
function sendHolderTurn(room) {
  const holder = room.players.get(room.holderId);
  if (!holder?.socketId) return;
  io.to(holder.socketId).emit("turn", {
    question: room.passReady ? null : room.question,
    lockedUntil: room.lockedUntil,
    passReady: room.passReady,
  });
}

const alive = (room) => [...room.players.values()].filter((p) => p.alive);
const reachable = (room) => alive(room).filter((p) => p.connected);

function giveBomb(room, userId) {
  room.holderId = userId;
  const { q, answer } = makeQuestion();
  room.question = q;
  room.answer = answer;
  room.lockedUntil = 0;
  room.passReady = false;
  broadcast(room);
  sendHolderTurn(room);
}

function startRound(room) {
  clearTimeout(room.nextTimer);
  const candidates = reachable(room);
  if (candidates.length < 2) return endGame(room);
  room.state = "playing";
  room.roundStartedAt = Date.now();
  // whose tyre it is this round: anyone in the group (names sent by the app), for fun
  const pool = room.names?.length ? room.names : [...room.players.values()].map((p) => p.name);
  room.tyreOwner = pool[randomInt(pool.length)];
  clearTimeout(room.fuseTimer);
  room.fuseTimer = setTimeout(() => explode(room), randomInt(FUSE_MIN_MS, FUSE_MAX_MS + 1));
  giveBomb(room, candidates[randomInt(candidates.length)].id);
}

function explode(room) {
  if (room.state !== "playing") return;
  const victim = room.players.get(room.holderId);
  if (victim) victim.alive = false;
  room.booms.push(room.holderId);
  io.to(room.code).emit("boom", { victimId: room.holderId });
  room.holderId = null;
  room.question = null;
  room.answer = null;
  if (alive(room).length <= 1) return endGame(room);
  room.state = "between";
  broadcast(room);
  room.nextTimer = setTimeout(() => startRound(room), BETWEEN_ROUNDS_MS);
}

function endGame(room) {
  clearTimeout(room.fuseTimer);
  clearTimeout(room.nextTimer);
  const left = alive(room);
  room.winnerId = left.length === 1 ? left[0].id : null;
  room.state = "ended";
  room.holderId = null;
  broadcast(room);
  if (room.winnerId && room.booms.length > 0) report(room);
}

/** Tell the app who played, who won and who blew up (for the leaderboard). */
async function report(room) {
  if (!APP_URL) return;
  try {
    const res = await fetch(`${APP_URL}/api/game/result`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${SECRET}` },
      body: JSON.stringify({
        game: "bomb",
        roomCode: room.code,
        playerIds: [...room.players.keys()],
        winnerId: room.winnerId,
        boomIds: room.booms,
      }),
    });
    if (!res.ok) console.error("report failed", res.status);
  } catch (e) {
    console.error("report failed", e.message);
  }
}

function resetToLobby(room) {
  clearTimeout(room.fuseTimer);
  clearTimeout(room.nextTimer);
  // people who left during the game are dropped now
  for (const [id, p] of room.players) if (!p.connected) room.players.delete(id);
  for (const p of room.players.values()) p.alive = true;
  Object.assign(room, { state: "lobby", holderId: null, booms: [], winnerId: null, question: null, answer: null });
  broadcast(room);
}

/* ---------------------------------- server ---------------------------------- */

const http = createServer((req, res) => {
  // Render health check, and the app's "wake up" ping when the game page opens.
  res.writeHead(200, {
    "content-type": "text/plain",
    "access-control-allow-origin": "*",
  });
  res.end("ok");
});

const io = new Server(http, { cors: { origin: ORIGINS.length ? ORIGINS : true } });

io.use(async (socket, next) => {
  try {
    const { payload } = await jwtVerify(String(socket.handshake.auth?.token ?? ""), key, { audience: "game" });
    socket.data.user = { id: String(payload.sub), name: String(payload.name ?? "?"), avatarUrl: String(payload.avatar ?? "") };
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});

io.on("connection", (socket) => {
  const me = socket.data.user;
  let room = null;

  const fail = (ack, error) => typeof ack === "function" && ack({ error });

  function enter(r, ack) {
    let p = r.players.get(me.id);
    if (!p) {
      if (r.state !== "lobby") return fail(ack, "Phòng đang chơi, chờ ván sau nhé");
      if (r.players.size >= MAX_PLAYERS) return fail(ack, `Phòng đã đủ ${MAX_PLAYERS} người`);
      p = { ...me, alive: true };
      r.players.set(me.id, p);
    }
    // the same person on a new tab / after a reconnect takes the seat over
    if (p.socketId && p.socketId !== socket.id) io.sockets.sockets.get(p.socketId)?.leave(r.code);
    Object.assign(p, { socketId: socket.id, connected: true, name: me.name, avatarUrl: me.avatarUrl });
    r.emptySince = 0;
    room = r;
    socket.join(r.code);
    if (typeof ack === "function") ack({ ok: true, code: r.code });
    broadcast(r);
    if (r.holderId === me.id) sendHolderTurn(r);
  }

  socket.on("create", (data, ack) => {
    const code = newCode();
    // the group's names, for "Lốp xe của … sắp nổ"
    const names = Array.isArray(data?.names)
      ? [...new Set(data.names.map((n) => String(n).trim().slice(0, 40)).filter(Boolean))].slice(0, 300)
      : [];
    const r = { code, hostId: me.id, state: "lobby", players: new Map(), booms: [], holderId: null, winnerId: null, names };
    rooms.set(code, r);
    enter(r, ack);
  });

  socket.on("join", (data, ack) => {
    const r = rooms.get(String(data?.code ?? "").trim());
    if (!r) return fail(ack, "Không tìm thấy phòng này");
    enter(r, ack);
  });

  socket.on("start", (_, ack) => {
    if (!room || room.hostId !== me.id) return fail(ack, "Chỉ chủ phòng bắt đầu được");
    if (room.state === "ended") resetToLobby(room);
    if (room.state !== "lobby") return fail(ack, "Ván đang chơi");
    if (reachable(room).length < MIN_PLAYERS) return fail(ack, `Cần ít nhất ${MIN_PLAYERS} người`);
    room.booms = [];
    room.winnerId = null;
    for (const p of room.players.values()) p.alive = true;
    startRound(room);
    typeof ack === "function" && ack({ ok: true });
  });

  socket.on("again", () => {
    if (room?.hostId === me.id && room.state === "ended") resetToLobby(room);
  });

  socket.on("answer", (data, ack) => {
    if (!room || room.state !== "playing" || room.holderId !== me.id || room.passReady) return;
    if (data?.questionId !== room.question?.id) return;
    if (Date.now() < room.lockedUntil) return;
    if (String(data?.choice) === room.answer) {
      room.passReady = true;
      typeof ack === "function" && ack({ correct: true });
    } else {
      room.lockedUntil = Date.now() + WRONG_LOCK_MS;
      const { q, answer } = makeQuestion();
      room.question = q;
      room.answer = answer;
      typeof ack === "function" && ack({ correct: false });
    }
    sendHolderTurn(room);
  });

  socket.on("pass", (data) => {
    if (!room || room.state !== "playing" || room.holderId !== me.id || !room.passReady) return;
    const to = room.players.get(String(data?.to ?? ""));
    if (!to || to.id === me.id || !to.alive || !to.connected) return;
    io.to(room.code).emit("passed", { from: me.id, to: to.id });
    giveBomb(room, to.id);
  });

  socket.on("leave", () => leave(true));
  socket.on("disconnect", () => leave(false));

  /** `forReal`: pressed "Rời phòng" (else a dropped connection, which may come back). */
  function leave(forReal) {
    const r = room;
    if (!r) return;
    const p = r.players.get(me.id);
    if (!p || p.socketId !== socket.id) return; // taken over by a newer connection
    socket.leave(r.code);
    room = null;
    if (r.state === "lobby" && forReal) r.players.delete(me.id);
    else p.connected = false;
    p.socketId = null;
    // a new host if the host left
    if (r.hostId === me.id) {
      const next = [...r.players.values()].find((x) => x.connected);
      if (next) r.hostId = next.id;
    }
    if (r.state === "playing") {
      if (reachable(r).length < 2) endGame(r);
      else if (r.holderId === me.id) {
        // the bomb can't sit with someone who's gone: it jumps to someone else
        const others = reachable(r);
        giveBomb(r, others[randomInt(others.length)].id);
      }
    }
    if (![...r.players.values()].some((x) => x.connected)) r.emptySince = Date.now();
    broadcast(r);
  }
});

// Forget rooms nobody has been in for a while.
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    if (r.emptySince && now - r.emptySince > EMPTY_ROOM_TTL_MS) {
      clearTimeout(r.fuseTimer);
      clearTimeout(r.nextTimer);
      rooms.delete(code);
    }
  }
}, 60_000).unref();

http.listen(PORT, () => console.log(`game server on :${PORT} (origins: ${ORIGINS.join(", ") || "any"})`));
