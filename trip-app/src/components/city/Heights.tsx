"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { balloonAlt } from "@/lib/city/rules";
import { BALLOON, TOWER } from "@/lib/city/world";
import { Label } from "./parts";
import { Still } from "./merge";
import type { Other } from "./presence";

// Up high, to see the whole town: the observation tower north-east of the lake (a ticket up to its deck) and the hot-air
// balloon south-east of it (a ticket for a minute's flight, one at a time). Both drawn here; the game moves the player.

/** Where one is up high: the tower's deck, or the balloon (its flight began at t0, performance.now() ms; 0: not yet). */
export type Perch = { kind: "tower" | "balloon"; x: number; z: number; t0: number };
/** How high the basket's floor is over its bottom (where the rider stands). */
export const BASKET_FLOOR = 0.35;
/** The envelope's middle over the basket's bottom, and its size (a sphere stretched). */
const ENV_Y = 7.6;
const ENV_R = 4.4;
const ENV_H = 1.2;
/** A logo's patch on the envelope: how far round (radians) and how far up and down (radians, before the stretch). */
const LOGO_W = 1.05;
const LOGO_H = 0.88;

/** The observation tower: four steel legs leaning in, braced crosswise, up to an open deck railed round, a flag on top. */
export function Tower() {
  const D = TOWER.deck;
  const foot = TOWER.w / 2 - 0.3;
  const top = 1.6;
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#64748b", metalness: 0.5, roughness: 0.45 }), []);
  const legs = useMemo(() => {
    // each leg: a beam from a corner of the foot to the matching corner under the deck
    const out: { pos: THREE.Vector3; quat: THREE.Quaternion; len: number }[] = [];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const a = new THREE.Vector3(sx * foot, 0, sz * foot);
        const b = new THREE.Vector3(sx * top, D, sz * top);
        const dir = b.clone().sub(a);
        out.push({
          pos: a.clone().add(b).multiplyScalar(0.5),
          quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
          len: dir.length(),
        });
      }
    return out;
  }, [D, foot]);
  // the rings of braces: every 5 m, a square round the legs where they are then
  const rings = useMemo(() => {
    const out: { y: number; half: number }[] = [];
    for (let y = 5; y < D - 1; y += 5) out.push({ y, half: foot + (top - foot) * (y / D) });
    return out;
  }, [D, foot]);
  // (merged: its legs, braces, rails… as one each look; its sign's label on its own)
  return (
    <Still>
      <group position={[TOWER.x, 0, TOWER.z]}>
        {/* the foot: a concrete pad, a ticket booth's sign */}
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[TOWER.w + 1, 0.2, TOWER.w + 1]} />
          <meshStandardMaterial color="#a8a29e" />
        </mesh>
        {legs.map((l, i) => (
          <mesh key={i} position={l.pos} quaternion={l.quat} material={steel} castShadow>
            <cylinderGeometry args={[0.16, 0.22, l.len, 8]} />
          </mesh>
        ))}
        {rings.map((r) =>
          [0, 1, 2, 3].map((k) => (
            <mesh
              key={`${r.y}-${k}`}
              position={[k === 0 ? r.half : k === 1 ? -r.half : 0, r.y, k === 2 ? r.half : k === 3 ? -r.half : 0]}
              rotation-y={k < 2 ? Math.PI / 2 : 0}
              material={steel}
            >
              <boxGeometry args={[r.half * 2, 0.12, 0.12]} />
            </mesh>
          )),
        )}
        {/* a lift shaft up the middle */}
        <mesh position={[0, D / 2, 0]} castShadow>
          <boxGeometry args={[1.1, D, 1.1]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
        {/* the deck: a floor wider than the legs, a rail round it */}
        <mesh position={[0, D - 0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 0.3, 5.2]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        {[
          [0, 2.55, 5.2, 0.06],
          [0, -2.55, 5.2, 0.06],
          [2.55, 0, 0.06, 5.2],
          [-2.55, 0, 0.06, 5.2],
        ].map(([x, z, w, d], i) => (
          <group key={i}>
            <mesh position={[x, D + 1.05, z]} material={steel}>
              <boxGeometry args={[w, 0.08, d]} />
            </mesh>
            <mesh position={[x, D + 0.5, z]}>
              <boxGeometry args={[w, 1, d]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.3} depthWrite={false} />
            </mesh>
          </group>
        ))}
        {/* the flag, at a corner of the deck */}
        <mesh position={[2.3, D + 2.2, 2.3]} material={steel}>
          <cylinderGeometry args={[0.04, 0.04, 4.4, 6]} />
        </mesh>
        <mesh position={[2.3, D + 4, 2.85]}>
          <boxGeometry args={[0.02, 0.7, 1.1]} />
          <meshStandardMaterial color="#dc2626" side={THREE.DoubleSide} />
        </mesh>
        {/* its sign: on a post in front of the foot (not lost inside the legs) */}
        <group position={[0, 0, TOWER.w / 2 + 1.2]}>
          <mesh position={[0, 1, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 2, 6]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          <group userData={{ noMerge: true }}>
            <Label text="🗼 Đài quan sát" y={2.35} height={0.6} bg="#1e3a8a" fg="#ffffff" />
          </group>
        </group>
      </group>
    </Still>
  );
}

/**
 * The hot-air balloon: a wicker basket, its burner, ropes up to a striped envelope. On its pad, or up with whoever's
 * flying it: me (from `perch`) or someone else in town (in the "balloon:0" place: up as high as they are). Its envelope
 * goes see-through while I fly it, and while it's between the camera and the basket, so the view isn't lost.
 */
export function Balloon({ perch, others }: { perch: MutableRefObject<Perch | null>; others: MutableRefObject<Map<string, Other>> }) {
  const g = useRef<THREE.Group>(null);
  const flame = useRef<THREE.Mesh>(null);
  const alt = useRef(0);
  const gores = useMemo(
    () => ["#dc2626", "#facc15"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, transparent: true, opacity: 1 })),
    [],
  );
  // the Ride or Die logo, on four sides of the envelope (a patch of a sphere just outside it, so it curves with it)
  const logoTex = useTexture("/logo.jpg");
  const logo = useMemo(() => new THREE.MeshStandardMaterial({ map: logoTex, roughness: 0.6, transparent: true, opacity: 1 }), [logoTex]);
  const mid = useMemo(() => new THREE.Vector3(), []);
  const seg = useMemo(() => new THREE.Vector3(), []);
  const rel = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    // how high: my flight, someone else's (their feet in the basket), or down
    let want = 0;
    let flying = false;
    const p = perch.current;
    if (p?.kind === "balloon") {
      want = p.t0 ? (balloonAlt((performance.now() - p.t0) / 1000) ?? 0) : 0;
      flying = true;
    } else
      for (const o of others.current.values())
        if (o.seat === "balloon:0") {
          want = Math.max(0, o.y - BASKET_FLOOR);
          flying = true;
          break;
        }
    alt.current = p?.kind === "balloon" ? want : alt.current + (want - alt.current) * Math.min(1, dt * 4);
    if (g.current) g.current.position.y = alt.current;
    // the burner: roaring while it flies, a pilot light on the ground
    if (flame.current) {
      const f = flying ? 0.8 + Math.sin(st.clock.elapsedTime * 23) * 0.2 : 0.25;
      flame.current.scale.set(f, f * 1.6, f);
    }
    // the envelope in the way (the segment from the camera to the basket passing through it): see-through
    mid.set(BALLOON.x, alt.current + ENV_Y, BALLOON.z);
    const cam = st.camera.position;
    seg.set(BALLOON.x, alt.current + 1, BALLOON.z).sub(cam);
    const len2 = seg.lengthSq() || 1;
    rel.copy(mid).sub(cam);
    const k = THREE.MathUtils.clamp(rel.dot(seg) / len2, 0, 1);
    const d = rel.sub(seg.multiplyScalar(k)).length();
    // (flying it myself: always see-through, the town's never to be hidden behind it)
    const inWay = p?.kind === "balloon" || d < ENV_R * ENV_H;
    for (const m of [...gores, logo]) {
      m.opacity += ((inWay ? 0.15 : 1) - m.opacity) * Math.min(1, dt * 6);
      m.depthWrite = m.opacity > 0.95;
    }
  });
  const gore = (i: number) => (
    <mesh key={i} material={gores[i % 2]} castShadow>
      <sphereGeometry args={[ENV_R, 6, 16, (i / 12) * Math.PI * 2, Math.PI / 6, 0, Math.PI * 0.78]} />
    </mesh>
  );
  return (
    <group position={[BALLOON.x, 0, BALLOON.z]}>
      {/* the pad: a ring of sand on the grass */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} receiveShadow>
        <circleGeometry args={[BALLOON.r, 32]} />
        <meshStandardMaterial color="#d6c59a" />
      </mesh>
      <group ref={g}>
        {/* the basket: open at the top (a floor, four sides, a rim round its mouth), whoever's in it seen standing */}
        <mesh position={[0, BASKET_FLOOR - 0.05, 0]} castShadow>
          <boxGeometry args={[1.6, 0.1, 1.6]} />
          <meshStandardMaterial color="#713f12" />
        </mesh>
        {[
          [0, 0.76, 1.6, 0.08],
          [0, -0.76, 1.6, 0.08],
          [0.76, 0, 0.08, 1.6],
          [-0.76, 0, 0.08, 1.6],
        ].map(([x, z, w, d], i) => (
          <group key={i}>
            <mesh position={[x, 0.55, z]} castShadow>
              <boxGeometry args={[w, 1.1, d]} />
              <meshStandardMaterial color="#a16207" roughness={0.9} />
            </mesh>
            <mesh position={[x * 1.03, 1.12, z * 1.03]}>
              <boxGeometry args={[w === 0.08 ? 0.14 : 1.72, 0.08, d === 0.08 ? 0.14 : 1.72]} />
              <meshStandardMaterial color="#713f12" />
            </mesh>
          </group>
        ))}
        {/* the ropes, corner to envelope; the burner and its flame */}
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * 0.95, 2.4, sz * 0.95]} rotation={[sz * 0.22, 0, -sx * 0.22]}>
              <cylinderGeometry args={[0.02, 0.02, 2.8, 4]} />
              <meshStandardMaterial color="#44403c" />
            </mesh>
          )),
        )}
        <mesh position={[0, 3.2, 0]}>
          <cylinderGeometry args={[0.25, 0.3, 0.3, 10]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.6} />
        </mesh>
        <mesh ref={flame} position={[0, 3.6, 0]}>
          <coneGeometry args={[0.18, 0.5, 8]} />
          <meshBasicMaterial color="#fb923c" />
        </mesh>
        {/* the envelope: twelve gores, red and yellow, stretched tall; a skirt down to the burner */}
        <group position={[0, ENV_Y, 0]} scale={[1, ENV_H, 1]}>
          {Array.from({ length: 12 }, (_, i) => gore(i))}
          {[0, 1, 2, 3].map((k) => (
            <mesh key={`logo${k}`} material={logo}>
              <sphereGeometry args={[ENV_R + 0.03, 12, 10, (k * Math.PI) / 2 - LOGO_W / 2, LOGO_W, Math.PI / 2 - LOGO_H / 2, LOGO_H]} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, ENV_Y - ENV_R * ENV_H * 0.78 - 0.4, 0]} material={gores[0]}>
          <cylinderGeometry args={[ENV_R * 0.62, 0.7, 1.6, 12, 1, true]} />
        </mesh>
      </group>
      {/* its sign: on a post at the pad's edge (not lost between the basket and the envelope) */}
      <group position={[0, 0, BALLOON.r + 0.4]}>
        <mesh position={[0, 1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 2, 6]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <Label text="🎈 Khinh khí cầu" y={2.35} height={0.6} bg="#b91c1c" fg="#ffffff" />
      </group>
    </group>
  );
}
