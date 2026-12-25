"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { io, type Socket } from "socket.io-client";
import type * as THREE from "three";
import type { CityLook } from "@/lib/city/look";
import { isEmote, type EmoteAsk, type EmoteId } from "./emotes";

// Being in town together: the connection to the game server's "/city", where I tell it where I am and it tells me
// where everyone else is (and what they say). Members only: a guest's game never connects.

export type Other = {
  id: string;
  name: string;
  look: CityLook;
  /** where the server last said they are (they're eased towards it) */
  x: number;
  z: number;
  h: number;
  sit: boolean;
  /** how high they stand (m: ground, seat, jump) and how far up in a jump */
  y: number;
  air: number;
  /** on a bike: its model and paint */
  veh: Veh | null;
  /** a place with room for so many they've taken ("tent:2": asleep in it; null: none) */
  seat: string | null;
  /** a move they're making (the 🕺 list) and its how-many-th (a new number: it starts again); null: none */
  emote: [EmoteId, number] | null;
};
/** A bike being ridden: its model (a showroom id, or the race rental) and paint. */
/** (`w`: up on its back wheel, a wheelie) */
export type Veh = { m: string; c: string; w?: number };
/** A private message, in a conversation with `with` (mine: I sent it; fail: they weren't in town to get it). */
export type Dm = { with: string; name: string; text: string; at: number; mine: boolean; fail?: boolean };
/** Someone ringing me to come over (where they are). */
export type Ring = { from: string; name: string; x: number; z: number };
/** Who is in town (redrawn when someone comes, goes, or changes clothes). */
export type Person = { id: string; name: string; look: CityLook; veh: Veh | null; seat: string | null };
export type ChatLine = { id: string; name: string; text: string; at: number };
export type Status = "off" | "connecting" | "waking" | "online" | "offline";

const SEND_MS = 125;
/** A bike as the list of who's here keeps it: its model and paint (not its wheelie: that's read each frame, not redrawn). */
const bikeOf = (v: Veh | null) => (v ? { m: v.m, c: v.c } : null);
/** How long a chat line hangs over someone's head (ms). */
export const BUBBLE_MS = 6000;

export function useCityPresence({
  url,
  token,
  me,
  look,
  at,
  sitting,
  height,
  vehicle,
  emote,
}: {
  url: string | null;
  /** null: a guest (no connection) */
  token: string | null;
  me: string | null;
  look: CityLook | null;
  /** where I am: x, z, and (in y) which way I face */
  at: MutableRefObject<THREE.Vector3>;
  sitting: MutableRefObject<boolean>;
  height: MutableRefObject<{ y: number; air: number }>;
  /** the bike I'm on (null: on foot) */
  vehicle: MutableRefObject<Veh | null>;
  /** the move I'm making (the 🕺 list) */
  emote: MutableRefObject<EmoteAsk>;
}) {
  const sock = useRef<Socket | null>(null);
  const [status, setStatus] = useState<Status>(token && url ? "connecting" : "off");
  // the others: kept in a ref (moved every frame), the list of who's here as state (redrawn when someone comes or goes)
  const others = useRef(new Map<string, Other>());
  const [people, setPeople] = useState<Person[]>([]);
  const sig = useRef("");
  const [lines, setLines] = useState<ChatLine[]>([]);
  const lookRef = useRef(look);
  /** the place with room for so many I've taken (to take it again after a reconnect) */
  const mySeat = useRef<string | null>(null);
  // private messages (kept on this phone, per account), a ring coming in, the answer to mine
  const dmKey = `rod-city-dm-${me ?? "guest"}`;
  const [dms, setDms] = useState<Dm[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(dmKey) ?? "[]") as Dm[];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(dmKey, JSON.stringify(dms.slice(-200)));
    } catch {}
  }, [dms, dmKey]);
  const [incoming, setIncoming] = useState<Ring | null>(null);
  const [ringBack, setRingBack] = useState<{ name: string; ok: boolean; away?: boolean; at: number } | null>(null);

  useEffect(() => {
    lookRef.current = look;
    if (look) sock.current?.emit("look", look);
  }, [look]);

  useEffect(() => {
    if (!token || !url) return;
    const known = others.current;
    let alive = true;
    const slow = setTimeout(() => alive && setStatus((s) => (s === "connecting" ? "waking" : s)), 2500);
    const s = io(`${url.replace(/\/$/, "")}/city`, { auth: { token }, transports: ["websocket", "polling"], reconnectionDelayMax: 4000 });
    sock.current = s;
    s.on("connect", () => {
      setStatus("online");
      const p = at.current;
      s.emit("hello", { look: lookRef.current, pos: { x: p.x, z: p.z, h: p.y } });
      // (back after a drop: the place I'd taken, taken again)
      if (mySeat.current) s.emit("claim", mySeat.current, () => {});
    });
    s.on("disconnect", () => setStatus("offline"));
    s.on(
      "town",
      (list: [string, string, number, number, number, number, CityLook, number?, number?, (Veh | null)?, (string | null)?, unknown?][]) => {
        const seen = new Set<string>();
        for (const [id, name, x, z, h, sit, lk, y = 0, air = 0, veh = null, seat = null, em = null] of list) {
          if (id === me) continue;
          seen.add(id);
          const emote: [EmoteId, number] | null = Array.isArray(em) && isEmote(em[0]) && typeof em[1] === "number" ? [em[0], em[1]] : null;
          const o = others.current.get(id);
          if (o) Object.assign(o, { name, x, z, h, sit: !!sit, look: lk, y, air, veh, seat, emote });
          else others.current.set(id, { id, name, x, z, h, sit: !!sit, look: lk, y, air, veh, seat, emote });
        }
        for (const id of [...others.current.keys()]) if (!seen.has(id)) others.current.delete(id);
        const now = [...others.current.values()].map((o) => ({ id: o.id, name: o.name, look: o.look, veh: bikeOf(o.veh), seat: o.seat }));
        const key = JSON.stringify(now);
        if (key !== sig.current) {
          sig.current = key;
          setPeople(now);
        }
      },
    );
    s.on("left", (id: string) => {
      if (!others.current.delete(id)) return;
      const now = [...others.current.values()].map((o) => ({ id: o.id, name: o.name, look: o.look, veh: bikeOf(o.veh), seat: o.seat }));
      sig.current = JSON.stringify(now);
      setPeople(now);
    });
    s.on("chat", (c: ChatLine) => setLines((l) => [...l.slice(-19), c]));
    s.on("dm", (d: { from: string; name: string; text: string; at: number }) =>
      setDms((l) => [...l, { with: d.from, name: d.name, text: d.text, at: d.at, mine: false }]),
    );
    s.on("dmFail", (d: { to: string; text: string }) =>
      setDms((l) => l.map((m) => (m.mine && m.with === d.to && m.text === d.text && !m.fail ? { ...m, fail: true } : m))),
    );
    s.on("ring", (r: Ring) => setIncoming(r));
    s.on("ringAnswer", (r: { from: string; name: string; ok: boolean; away?: boolean }) => {
      const at = Date.now();
      setRingBack({ name: r.name, ok: r.ok, away: r.away, at });
      // (shown a few seconds)
      setTimeout(() => setRingBack((b) => (b?.at === at ? null : b)), 4000);
    });
    // where I am, a few times a second (only when it changed)
    let last = "";
    const send = setInterval(() => {
      if (!s.connected) return;
      const p = at.current;
      const r2 = (v: number) => Math.round(v * 100) / 100;
      const msg = {
        x: r2(p.x),
        z: r2(p.z),
        h: r2(p.y),
        sit: sitting.current,
        y: r2(height.current.y),
        a: r2(height.current.air),
        v: vehicle.current,
        e: emote.current.id ? [emote.current.id, emote.current.n] : null,
      };
      const key = JSON.stringify(msg);
      if (key === last) return;
      last = key;
      s.emit("move", msg);
    }, SEND_MS);
    return () => {
      alive = false;
      clearTimeout(slow);
      clearInterval(send);
      s.disconnect();
      sock.current = null;
      known.clear();
    };
  }, [token, url, me, at, sitting, height, vehicle, emote]);

  const say = useCallback((text: string) => {
    const t = text.trim().slice(0, 80);
    if (t) sock.current?.emit("chat", t);
  }, []);

  const sendDm = useCallback((to: string, name: string, text: string) => {
    const t = text.trim().slice(0, 200);
    if (!t) return;
    sock.current?.emit("dm", { to, text: t });
    setDms((l) => [...l, { with: to, name, text: t, at: Date.now(), mine: true }]);
  }, []);
  const ring = useCallback((to: string) => sock.current?.emit("ring", { to }), []);
  const answerRing = useCallback(
    (ok: boolean) => {
      if (incoming) sock.current?.emit("ringAnswer", { to: incoming.from, ok });
      setIncoming(null);
    },
    [incoming],
  );

  /**
   * Take a place with room for so many ("tent:2"): the server says if there's room. With no connection (a guest, the
   * server away) it's yours: nobody else to share it with that you'd know of.
   */
  const claim = useCallback(
    (seat: string) =>
      new Promise<{ ok: boolean; full?: boolean; ago?: number }>((done) => {
        const s = sock.current;
        if (!s?.connected) {
          mySeat.current = seat;
          return done({ ok: true });
        }
        const t = setTimeout(() => done({ ok: false }), 4000);
        s.emit("claim", seat, (r: { ok: boolean; full?: boolean; ago?: number }) => {
          clearTimeout(t);
          if (r?.ok) mySeat.current = seat;
          done(r ?? { ok: false });
        });
      }),
    [],
  );
  const release = useCallback(() => {
    mySeat.current = null;
    sock.current?.emit("release");
  }, []);

  return { status, others, people, lines, say, dms, sendDm, incoming, ring, answerRing, ringBack, claim, release };
}
