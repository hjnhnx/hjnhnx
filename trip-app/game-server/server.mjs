// Ride or Die game server (Socket.IO): the rooms, shared by every game.
//
// This file owns what all games have in common: who you are (a short-lived token signed by the
// Next.js app with GAME_SECRET), 4-digit rooms, the lobby, the host, leaving and coming back,
// timers, and sending finished games back to the app (APP_URL/api/game/result).
// Each game's rules live in games/<id>.mjs (tyre.mjs is the simplest example). Every player
// gets their OWN view of the room from the game, so secrets (e.g. Ma sói roles) never leave
// the server for people who shouldn't see them.
//
// Env: GAME_SECRET (shared with the app), APP_URL (e.g. https://ride.example.com),
//      ALLOWED_ORIGINS (comma separated, defaults to APP_URL), PORT (Render sets it).

import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { Server } from "socket.io";
import { jwtVerify } from "jose";
import tyre from "./games/tyre.mjs";
import werewolf from "./games/werewolf.mjs";
import duel from "./games/duel.mjs";
import { attachCity } from "./city.mjs";

const GAMES = Object.fromEntries([tyre, werewolf, duel].map((g) => [g.id, g]));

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

const MAX_ROOM = 20; // hard cap for any game (each game has its own, lower)
const EMPTY_ROOM_TTL_MS = 5 * 60_000;

/**
 * room: { code, game, hostId, state: "lobby"|"playing"|"ended", players: Map<userId, player>,
 *         names (the group's names, for fun texts), config (game settings, set in the lobby),
 *         g (the game's own state), timers: Set, emptySince }
 * player: { id, name, avatarUrl, socketId, connected }
 */
const rooms = new Map();

function newCode() {
  for (;;) {
    const code = String(randomInt(1000, 10000));
    if (!rooms.has(code)) return code;
  }
}

const mod = (room) => GAMES[room.game];
// p.bot: a player the game itself plays (no socket); never host, and doesn't keep a room alive
const playerList = (room) =>
  [...room.players.values()].map((p) => ({ id: p.id, name: p.name, avatarUrl: p.avatarUrl, connected: p.connected, bot: !!p.bot }));

/** Send every connected player their own view of the room. */
function broadcast(room) {
  const base = { code: room.code, game: room.game, hostId: room.hostId, state: room.state, players: playerList(room) };
  for (const p of room.players.values()) {
    if (!p.socketId) continue;
    io.to(p.socketId).emit("room", {
      ...base,
      config: mod(room).lobbyView?.(room, p.id) ?? null,
      view: room.state === "lobby" ? null : mod(room).view(room, p.id),
    });
  }
}

/** What a game may do with its room. */
function api(room) {
  return {
    update: () => broadcast(room),
    toRoom: (event, data) => io.to(room.code).emit(event, data),
    toUser: (userId, event, data) => {
      const s = room.players.get(userId)?.socketId;
      if (s) io.to(s).emit(event, data);
    },
    /** A timer that is cancelled when the game is reset or the room goes away. */
    later: (fn, ms) => {
      const t = setTimeout(() => {
        room.timers.delete(t);
        fn();
      }, ms);
      room.timers.add(t);
      return t;
    },
    clear: (t) => {
      if (!t) return;
      clearTimeout(t);
      room.timers.delete(t);
    },
    /** The game is over: the room shows the game's final view until the host plays again. */
    end: () => {
      clearTimers(room);
      room.state = "ended";
      broadcast(room);
    },
    report: (result) => report(result),
    name: (userId) => room.players.get(userId)?.name ?? "?",
    connected: (userId) => !!room.players.get(userId)?.connected,
  };
}

function clearTimers(room) {
  for (const t of room.timers) clearTimeout(t);
  room.timers.clear();
}

/** Tell the app how a game ended (for the leaderboards). */
async function report(result) {
  if (!APP_URL) return;
  try {
    const res = await fetch(`${APP_URL}/api/game/result`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${SECRET}` },
      body: JSON.stringify(result),
    });
    if (!res.ok) console.error("report failed", res.status);
  } catch (e) {
    console.error("report failed", e.message);
  }
}

function resetToLobby(room) {
  clearTimers(room);
  // people who left during the game are dropped now
  for (const [id, p] of room.players) if (!p.connected) room.players.delete(id);
  room.state = "lobby";
  room.g = null;
  mod(room).onLobby?.(room);
  broadcast(room);
}

/* ---------------------------------- server ---------------------------------- */

const http = createServer((req, res) => {
  // Render health check, and the app's "wake up" ping when the game page opens.
  res.writeHead(200, { "content-type": "text/plain", "access-control-allow-origin": "*" });
  res.end("ok");
});

const io = new Server(http, { cors: { origin: ORIGINS.length ? ORIGINS : true } });
// Ride or Die City: who is in town, where (its own namespace, see city.mjs)
attachCity(io, key);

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

  const reply = (ack, data) => typeof ack === "function" && ack(data);

  function enter(r, ack) {
    let p = r.players.get(me.id);
    if (!p) {
      if (r.state !== "lobby") return reply(ack, { error: "Phòng đang chơi, chờ ván sau nhé" });
      const max = Math.min(MAX_ROOM, mod(r).max);
      if (r.players.size >= max) return reply(ack, { error: `Phòng đã đủ ${max} người` });
      p = { ...me };
      r.players.set(me.id, p);
    }
    // the same person on a new tab / after a reconnect takes the seat over
    if (p.socketId && p.socketId !== socket.id) io.sockets.sockets.get(p.socketId)?.leave(r.code);
    Object.assign(p, { socketId: socket.id, connected: true, name: me.name, avatarUrl: me.avatarUrl });
    r.emptySince = 0;
    room = r;
    socket.join(r.code);
    reply(ack, { ok: true, code: r.code, game: r.game });
    if (r.state === "playing") mod(r).playerBack?.(r, me.id, api(r));
    broadcast(r);
  }

  socket.on("create", (data, ack) => {
    const game = GAMES[String(data?.game ?? "")];
    if (!game) return reply(ack, { error: "Không có game này" });
    // the group's names, for fun texts ("Lốp xe của … sắp nổ")
    const names = Array.isArray(data?.names)
      ? [...new Set(data.names.map((n) => String(n).trim().slice(0, 40)).filter(Boolean))].slice(0, 300)
      : [];
    const code = newCode();
    const r = { code, game: game.id, hostId: me.id, state: "lobby", players: new Map(), names, timers: new Set(), g: null };
    r.config = game.defaultConfig?.(r) ?? null;
    rooms.set(code, r);
    enter(r, ack);
  });

  socket.on("join", (data, ack) => {
    const r = rooms.get(String(data?.code ?? "").trim());
    if (!r) return reply(ack, { error: "Không tìm thấy phòng này" });
    enter(r, ack);
  });

  // Host, in the lobby: game settings (e.g. Ma sói: game master, roles).
  socket.on("config", (data, ack) => {
    if (!room || room.hostId !== me.id || room.state !== "lobby") return reply(ack, { error: "Chỉ chủ phòng đổi được" });
    const err = mod(room).configure?.(room, data ?? {});
    if (err) return reply(ack, { error: err });
    reply(ack, { ok: true });
    broadcast(room);
  });

  socket.on("start", (_, ack) => {
    if (!room || room.hostId !== me.id) return reply(ack, { error: "Chỉ chủ phòng bắt đầu được" });
    if (room.state === "ended") resetToLobby(room);
    if (room.state !== "lobby") return reply(ack, { error: "Ván đang chơi" });
    const err = mod(room).canStart(room);
    if (err) return reply(ack, { error: err });
    room.state = "playing";
    mod(room).start(room, api(room));
    reply(ack, { ok: true });
    broadcast(room);
  });

  socket.on("again", () => {
    if (room?.hostId === me.id && room.state === "ended") resetToLobby(room);
  });

  // Everything a game does while playing: { type, data }.
  socket.on("act", (msg, ack) => {
    if (!room || room.state !== "playing") return reply(ack, { error: "Ván chưa bắt đầu" });
    const out = mod(room).action(room, me.id, String(msg?.type ?? ""), msg?.data ?? {}, api(room));
    reply(ack, out ?? { ok: true });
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
    if (r.state === "lobby" && forReal) {
      r.players.delete(me.id);
      mod(r).onLobby?.(r);
    } else p.connected = false;
    p.socketId = null;
    // a new host if the host left
    if (r.hostId === me.id) {
      const next = [...r.players.values()].find((x) => x.connected && !x.bot);
      if (next) r.hostId = next.id;
    }
    if (r.state === "playing") mod(r).playerLeft?.(r, me.id, api(r));
    if (![...r.players.values()].some((x) => x.connected && !x.bot)) r.emptySince = Date.now();
    broadcast(r);
  }
});

// Forget rooms nobody has been in for a while.
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    if (r.emptySince && now - r.emptySince > EMPTY_ROOM_TTL_MS) {
      clearTimers(r);
      rooms.delete(code);
    }
  }
}, 60_000).unref();

http.listen(PORT, () =>
  console.log(`game server on :${PORT} (origins: ${ORIGINS.join(", ") || "any"}; games: ${Object.keys(GAMES).join(", ")})`),
);
