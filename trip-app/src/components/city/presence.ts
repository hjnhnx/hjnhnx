"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { io, type Socket } from "socket.io-client";
import type * as THREE from "three";
import type { CityLook } from "@/lib/city/look";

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
};
/** Who is in town (redrawn when someone comes, goes, or changes clothes). */
export type Person = { id: string; name: string; look: CityLook };
export type ChatLine = { id: string; name: string; text: string; at: number };
export type Status = "off" | "connecting" | "waking" | "online" | "offline";

const SEND_MS = 125;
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
}) {
  const sock = useRef<Socket | null>(null);
  const [status, setStatus] = useState<Status>(token && url ? "connecting" : "off");
  // the others: kept in a ref (moved every frame), the list of who's here as state (redrawn when someone comes or goes)
  const others = useRef(new Map<string, Other>());
  const [people, setPeople] = useState<Person[]>([]);
  const sig = useRef("");
  const [lines, setLines] = useState<ChatLine[]>([]);
  const lookRef = useRef(look);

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
    });
    s.on("disconnect", () => setStatus("offline"));
    s.on("town", (list: [string, string, number, number, number, number, CityLook, number?, number?][]) => {
      const seen = new Set<string>();
      for (const [id, name, x, z, h, sit, lk, y = 0, air = 0] of list) {
        if (id === me) continue;
        seen.add(id);
        const o = others.current.get(id);
        if (o) Object.assign(o, { name, x, z, h, sit: !!sit, look: lk, y, air });
        else others.current.set(id, { id, name, x, z, h, sit: !!sit, look: lk, y, air });
      }
      for (const id of [...others.current.keys()]) if (!seen.has(id)) others.current.delete(id);
      const now = [...others.current.values()].map((o) => ({ id: o.id, name: o.name, look: o.look }));
      const key = JSON.stringify(now);
      if (key !== sig.current) {
        sig.current = key;
        setPeople(now);
      }
    });
    s.on("left", (id: string) => {
      if (!others.current.delete(id)) return;
      const now = [...others.current.values()].map((o) => ({ id: o.id, name: o.name, look: o.look }));
      sig.current = JSON.stringify(now);
      setPeople(now);
    });
    s.on("chat", (c: ChatLine) => setLines((l) => [...l.slice(-19), c]));
    // where I am, a few times a second (only when it changed)
    let last = "";
    const send = setInterval(() => {
      if (!s.connected) return;
      const p = at.current;
      const r2 = (v: number) => Math.round(v * 100) / 100;
      const msg = { x: r2(p.x), z: r2(p.z), h: r2(p.y), sit: sitting.current, y: r2(height.current.y), a: r2(height.current.air) };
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
  }, [token, url, me, at, sitting, height]);

  const say = useCallback((text: string) => {
    const t = text.trim().slice(0, 80);
    if (t) sock.current?.emit("chat", t);
  }, []);

  return { status, others, people, lines, say };
}
