"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { lookOf } from "./CharacterCreator";
import { Label, Person, type Motion } from "./parts";
import { rearWheelZ, RideBike, rideSeat } from "./Bikes3D";
import type { Other, Person as Who } from "./presence";
import { COASTER_RIDERS, fairT, newRiderAt, riderAt } from "./rideMath";
import { parseFairSeat } from "@/lib/city/rides";

// The other members in town: each eased towards where the server last said they are (smooth between its 8 updates a
// second), walking when they move, sitting when they sit; their name over them, and what they last said for a while.
// Whoever's asleep in a tent isn't drawn.

function OtherPerson({ who, others, bubble }: { who: Who; others: MutableRefObject<Map<string, Other>>; bubble?: string }) {
  const id = who.id;
  const g = useRef<THREE.Group>(null);
  const motion = useRef<Motion>({ speed: 0 });
  const placed = useRef(false);
  // (on a funfair ride: carried by it, turned however it turns them, as on my own screen)
  const spun = useRef<THREE.Group>(null);
  const rider = useMemo(newRiderAt, []);
  const onRide = parseFairSeat(who.seat);
  // (gone from town: off the coaster too)
  useEffect(() => () => void COASTER_RIDERS.delete(id), [id]);
  // (the last of their moves started here: a new number starts the next)
  const lastEmote = useRef(-1);
  // (on a bike: up on its back wheel when they're doing a wheelie, eased)
  const wh = useRef<THREE.Group>(null);
  const wheelie = useRef(0);
  useFrame((_, dtRaw) => {
    const p = others.current.get(id);
    const grp = g.current;
    if (!p || !grp) return;
    const dt = Math.min(dtRaw, 0.05);
    // (on the coaster: it goes twice as fast)
    if (onRide?.ride.id === "coaster") COASTER_RIDERS.add(id);
    else COASTER_RIDERS.delete(id);
    if (onRide) {
      const r = riderAt(onRide.ride.id, onRide.k, fairT(), rider);
      grp.position.copy(r.p);
      grp.rotation.set(0, 0, 0);
      spun.current?.quaternion.copy(r.q);
      Object.assign(motion.current, { pose: r.pose, speed: 0, sit: false, air: 0, emote: null });
      placed.current = false;
      return;
    }
    if (motion.current.pose) {
      motion.current.pose = null;
      spun.current?.quaternion.identity();
    }
    if (!placed.current) {
      grp.position.set(p.x, p.y, p.z);
      grp.rotation.y = p.h;
      placed.current = true;
    }
    const k = Math.min(1, dt * 8);
    const dx = (p.x - grp.position.x) * k;
    const dz = (p.z - grp.position.z) * k;
    // (far off, e.g. after a lag: jump there)
    // (height eased faster: a jump's arc is quick)
    const y = grp.position.y + (p.y - grp.position.y) * Math.min(1, dt * 18);
    if (Math.hypot(p.x - grp.position.x, p.z - grp.position.z) > 12) grp.position.set(p.x, p.y, p.z);
    else grp.position.set(grp.position.x + dx, y, grp.position.z + dz);
    const turn = Math.atan2(Math.sin(p.h - grp.rotation.y), Math.cos(p.h - grp.rotation.y));
    grp.rotation.y += turn * Math.min(1, dt * 10);
    motion.current.speed = p.sit ? 0 : Math.hypot(dx, dz) / Math.max(dt, 1e-3);
    // (on a bike: seated on it)
    motion.current.sit = p.sit || !!p.veh;
    motion.current.air = p.veh ? 0 : p.air;
    if (p.veh) motion.current.speed = 0;
    wheelie.current += ((p.veh?.w ? 0.45 : 0) - wheelie.current) * Math.min(1, dt * 5);
    if (wh.current) {
      const a = -wheelie.current;
      const rz = p.veh ? rearWheelZ(p.veh.m) : 0;
      wh.current.rotation.x = a;
      wh.current.position.set(0, rz * Math.sin(a), rz - rz * Math.cos(a));
    }
    // a move they've started (the 🕺 list): made here too, from its start
    if (p.emote && p.emote[1] !== lastEmote.current) {
      lastEmote.current = p.emote[1];
      motion.current.emote = p.emote[0];
      motion.current.emoteT = 0;
    }
    if (!p.emote) lastEmote.current = -1;
    if (!p.emote && (p.sit || p.veh)) motion.current.emote = null;
  });
  // (a passenger in a car: not seen, only their name over where the car is on their phone)
  const inCar = !!who.seat?.startsWith("car:");
  return (
    <group ref={g}>
      {/* (the bike and its rider: tipped back together in a wheelie) */}
      <group ref={wh}>
        {who.veh && !inCar && <RideBike model={who.veh.m} colour={who.veh.c} />}
        {!inCar && (
          <group position-y={who.veh ? rideSeat(who.veh.m) : 0}>
            <group ref={spun}>
              <Person look={lookOf(who.look)} motion={motion} />
            </group>
          </group>
        )}
      </group>
      <Label text={inCar ? `🚕 ${who.name}` : who.name} y={inCar ? 2.2 : 2.45} height={0.42} steady />
      {who.look.title && !inCar && <Label text={`🏅 ${who.look.title}`} y={2.85} height={0.34} bg="#78350f" fg="#fde68a" steady />}
      {bubble && <Label text={`💬 ${bubble}`} y={3.05} height={0.46} bg="#ffffff" fg="#111827" steady />}
    </group>
  );
}

export function Others({
  people,
  others,
  bubbles,
}: {
  people: Who[];
  others: MutableRefObject<Map<string, Other>>;
  bubbles: Record<string, string>;
}) {
  return (
    <>
      {/* (asleep in a tent: not to be seen) */}
      {people
        .filter((w) => !w.seat?.startsWith("tent:"))
        .map((w) => (
          <OtherPerson key={w.id} who={w} others={others} bubble={bubbles[w.id]} />
        ))}
    </>
  );
}
