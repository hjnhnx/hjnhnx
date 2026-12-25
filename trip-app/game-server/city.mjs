// Ride or Die City's presence (Socket.IO namespace "/city"): everyone in town sees everyone else walk about.
//
// Each member (the app's game token says who; guests never connect) tells the server where they are a few times a
// second (x, z, which way they face, sitting or not) and what they wear; the server sends everyone the whole town's
// list ~8 times a second, and passes chat lines on, private messages and rings; and it keeps who's taken a place with room
// for so many (a tent: two). Nothing is kept: the town is whoever is connected now.

import { jwtVerify } from "jose";

/** The moves a player can make on the spot (src/components/city/emotes.ts). */
const EMOTES = new Set(["lie", "wave", "spin", "pose", "flip"]);
const TICK_MS = 125; // the town's list goes out 8 times a second
const CHAT_MAX = 80;
const CHAT_GAP_MS = 1000; // a chat line a second, at most
const MAX_IN_TOWN = 60;
const HEX = /^#[0-9a-f]{6}$/i;
// The places with room for so many (a seat: "kind:n"): a tent sleeps two; the balloon, an NPC car take one (later waves)
// (the funfair's rides: one rider to each place on them, src/lib/city/rides.ts)
const SEAT_CAP = { tent: 2, balloon: 1, car: 1, wheel: 1, horse: 1, coaster: 1, swing: 1, drop: 1, ship: 1, bumper: 1 };
const SEAT = /^([a-z]+):(\d{1,3})$/;
const ENUMS = {
  g: ["m", "f"],
  top: ["long", "crop"],
  bottom: ["trousers", "skirt", "miniskirt"],
  hairdo: ["short", "bald", "long", "braids"],
  face: ["plain", "smile", "cool", "sleepy", "angry", "crazy", "smirk", "cry"],
};

/** A look as sent, kept to the fields the game draws (a colour must be #rrggbb, a kind one of the known ones). */
function cleanLook(raw) {
  if (!raw || typeof raw !== "object") return null;
  const out = {};
  for (const k of ["shirt", "pants", "hair", "skin"]) if (HEX.test(String(raw[k] ?? ""))) out[k] = String(raw[k]);
  for (const [k, list] of Object.entries(ENUMS)) if (list.includes(raw[k])) out[k] = raw[k];
  // the title worn over the name (a short line, no control characters)
  const title = String(raw.title ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 32);
  if (title) out.title = title;
  return out.shirt && out.pants ? out : null;
}
const num = (v, lim) => (Number.isFinite(Number(v)) ? Math.max(-lim, Math.min(lim, Number(v))) : 0);

export function attachCity(io, key) {
  const city = io.of("/city");
  /** userId → { id, name, socketId, look, x, z, h, sit, at } */
  const people = new Map();

  city.use(async (socket, next) => {
    try {
      const { payload } = await jwtVerify(String(socket.handshake.auth?.token ?? ""), key, { audience: "game" });
      socket.data.user = { id: String(payload.sub), name: String(payload.name ?? "?") };
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  city.on("connection", (socket) => {
    const me = socket.data.user;
    if (!people.has(me.id) && people.size >= MAX_IN_TOWN) {
      socket.emit("full");
      return socket.disconnect(true);
    }
    // (the same person on a new tab takes over)
    const old = people.get(me.id);
    if (old && old.socketId !== socket.id) city.sockets.get(old.socketId)?.disconnect(true);
    const p = {
      id: me.id,
      name: me.name,
      socketId: socket.id,
      look: null,
      x: 0,
      z: 0,
      h: 0,
      sit: false,
      y: 0,
      air: 0,
      veh: null,
      seat: null,
      seatAt: 0,
      at: 0,
      lastChat: 0,
      lastDm: 0,
      lastRing: 0,
    };
    people.set(me.id, p);

    socket.on("hello", (data) => {
      p.look = cleanLook(data?.look);
      if (data?.pos) Object.assign(p, { x: num(data.pos.x, 400), z: num(data.pos.z, 400), h: num(data.pos.h, 10), at: Date.now() });
    });
    socket.on("move", (m) => {
      p.x = num(m?.x, 400);
      p.z = num(m?.z, 400);
      p.h = num(m?.h, 10);
      p.sit = !!m?.sit;
      // how high they stand (ground, seat, jump) and how far up in a jump
      p.y = num(m?.y, 20);
      p.air = Math.max(0, num(m?.a, 5));
      // on a bike: its model and paint (else null)
      p.veh =
        m?.v && typeof m.v.m === "string" && HEX.test(String(m.v.c ?? ""))
          ? { m: String(m.v.m).slice(0, 24), c: String(m.v.c), ...(m.v.w ? { w: 1 } : {}) }
          : null;
      // a move they're making (one of the 🕺 list) and its how-many-th, or none
      p.emote =
        Array.isArray(m?.e) && EMOTES.has(m.e[0]) && Number.isFinite(m.e[1]) ? [String(m.e[0]), Math.floor(Number(m.e[1])) % 1e6] : null;
      p.at = Date.now();
    });
    socket.on("look", (look) => {
      p.look = cleanLook(look);
    });
    socket.on("chat", (text) => {
      const t = String(text ?? "")
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .trim()
        .slice(0, CHAT_MAX);
      const now = Date.now();
      if (!t || now - p.lastChat < CHAT_GAP_MS) return;
      p.lastChat = now;
      city.emit("chat", { id: me.id, name: me.name, text: t, at: now });
    });
    // a private message to one member (they must be in town): passed on, the sender told if they aren't
    socket.on("dm", (data) => {
      const to = people.get(String(data?.to ?? ""));
      const t = String(data?.text ?? "")
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .trim()
        .slice(0, 200);
      const now = Date.now();
      if (!t || now - p.lastDm < 400) return;
      p.lastDm = now;
      if (!to) return socket.emit("dmFail", { to: String(data?.to ?? ""), text: t });
      city.to(to.socketId).emit("dm", { from: me.id, name: me.name, text: t, at: now });
    });
    // a ring: "come over to me" (where I am now), and their answer back
    socket.on("ring", (data) => {
      const to = people.get(String(data?.to ?? ""));
      const now = Date.now();
      if (now - p.lastRing < 3000) return;
      p.lastRing = now;
      if (!to) return socket.emit("ringAnswer", { from: String(data?.to ?? ""), name: "", ok: false, away: true });
      city.to(to.socketId).emit("ring", { from: me.id, name: me.name, x: p.x, z: p.z });
    });
    socket.on("ringAnswer", (data) => {
      const to = people.get(String(data?.to ?? ""));
      if (to) city.to(to.socketId).emit("ringAnswer", { from: me.id, name: me.name, ok: !!data?.ok });
    });
    // a place with room for so many (a tent, the balloon, a car): taken if there's room (answered: ok or not), let go
    socket.on("claim", (raw, answer) => {
      const reply = typeof answer === "function" ? answer : () => {};
      const m = SEAT.exec(String(raw ?? ""));
      const cap = m && SEAT_CAP[m[1]];
      if (!cap) return reply({ ok: false });
      const seat = `${m[1]}:${Number(m[2])}`;
      if (p.seat === seat) return reply({ ok: true });
      // (full: how long ago the first of those in it took it, so a balloon's next flight can be waited for)
      let n = 0;
      let first = Infinity;
      for (const o of people.values())
        if (o !== p && o.seat === seat) {
          n++;
          first = Math.min(first, o.seatAt);
        }
      if (n >= cap) return reply({ ok: false, full: true, ago: Date.now() - first });
      p.seat = seat;
      p.seatAt = Date.now();
      reply({ ok: true });
    });
    socket.on("release", () => {
      p.seat = null;
    });
    socket.on("disconnect", () => {
      if (people.get(me.id)?.socketId === socket.id) {
        people.delete(me.id);
        city.emit("left", me.id);
      }
    });
  });

  // the town's list: everyone placed (who's said where they are), small numbers kept short
  setInterval(() => {
    if (!people.size) return;
    const list = [];
    for (const p of people.values())
      if (p.at && p.look) {
        const r2 = (v) => Math.round(v * 100) / 100;
        list.push([p.id, p.name, r2(p.x), r2(p.z), r2(p.h), p.sit ? 1 : 0, p.look, r2(p.y), r2(p.air), p.veh, p.seat, p.emote ?? null]);
      }
    city.emit("town", list);
  }, TICK_MS);
}
