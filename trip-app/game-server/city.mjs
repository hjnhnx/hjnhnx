// Ride or Die City's presence (Socket.IO namespace "/city"): everyone in town sees everyone else walk about.
//
// Each member (the app's game token says who; guests never connect) tells the server where they are a few times a
// second (x, z, which way they face, sitting or not) and what they wear; the server sends everyone the whole town's
// list ~8 times a second, and passes chat lines on. Nothing is kept: the town is whoever is connected now.

import { jwtVerify } from "jose";

const TICK_MS = 125; // the town's list goes out 8 times a second
const CHAT_MAX = 80;
const CHAT_GAP_MS = 1000; // a chat line a second, at most
const MAX_IN_TOWN = 60;
const HEX = /^#[0-9a-f]{6}$/i;
const ENUMS = { g: ["m", "f"], top: ["long", "crop"], bottom: ["trousers", "skirt", "miniskirt"], hairdo: ["short", "long", "braids"] };

/** A look as sent, kept to the fields the game draws (a colour must be #rrggbb, a kind one of the known ones). */
function cleanLook(raw) {
  if (!raw || typeof raw !== "object") return null;
  const out = {};
  for (const k of ["shirt", "pants", "hair", "skin"]) if (HEX.test(String(raw[k] ?? ""))) out[k] = String(raw[k]);
  for (const [k, list] of Object.entries(ENUMS)) if (list.includes(raw[k])) out[k] = raw[k];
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
    const p = { id: me.id, name: me.name, socketId: socket.id, look: null, x: 0, z: 0, h: 0, sit: false, y: 0, air: 0, at: 0, lastChat: 0 };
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
        list.push([p.id, p.name, r2(p.x), r2(p.z), r2(p.h), p.sit ? 1 : 0, p.look, r2(p.y), r2(p.air)]);
      }
    city.emit("town", list);
  }, TICK_MS);
}
