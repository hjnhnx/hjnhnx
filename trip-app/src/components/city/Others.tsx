"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { lookOf } from "./CharacterCreator";
import { Label, Person, type Motion } from "./parts";
import type { Other, Person as Who } from "./presence";

// The other members in town: each eased towards where the server last said they are (smooth between its 8 updates a
// second), walking when they move, sitting when they sit; their name over them, and what they last said for a while.

function OtherPerson({ who, others, bubble }: { who: Who; others: MutableRefObject<Map<string, Other>>; bubble?: string }) {
  const id = who.id;
  const g = useRef<THREE.Group>(null);
  const motion = useRef<Motion>({ speed: 0 });
  const placed = useRef(false);
  useFrame((_, dtRaw) => {
    const p = others.current.get(id);
    const grp = g.current;
    if (!p || !grp) return;
    const dt = Math.min(dtRaw, 0.05);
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
    motion.current.sit = p.sit;
    motion.current.air = p.air;
  });
  return (
    <group ref={g}>
      <Person look={lookOf(who.look)} motion={motion} />
      <Label text={who.name} y={2.45} height={0.42} />
      {bubble && <Label text={`💬 ${bubble}`} y={3.05} height={0.46} bg="#ffffff" fg="#111827" />}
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
      {people.map((w) => (
        <OtherPerson key={w.id} who={w} others={others} bubble={bubbles[w.id]} />
      ))}
    </>
  );
}
