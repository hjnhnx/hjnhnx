"use client";

import { useFrame } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BK } from "@/lib/moto-shop";
import { Still } from "./merge";
import { bodyPlace, stepEmote, type EmoteId, type Pose } from "./emotes";
import {
  BUMPER_AT,
  CAROUSEL_TURN,
  COASTER_AT,
  coasterCurve,
  DROP_N,
  DROP_Y,
  fairT,
  HORSE_N,
  HORSE_Y,
  SHIP_PIVOT,
  SHIP_SWING,
  SWING_CHAIN,
  SWING_N,
  SWING_TURN,
  WHEEL_HUB,
  WHEEL_N,
  WHEEL_TURN,
} from "./rideMath";
import { CrowdMember, useCrowd } from "./crowd";
import { Q } from "@/lib/city/quality";
import { honk } from "./honk";
import { FaceOnHead } from "./Face";
import type { FaceId } from "@/lib/city/look";
import { FUEL_PRICES } from "@/lib/city/vehicles";
import {
  FENCE_IN,
  HOME_BACK,
  GATE_W,
  HOME_DOORS_PAINT,
  HOME_ROOFS_PAINT,
  HOME_WALLS_PAINT,
  STEP_UP,
  homeBox,
  homeSpot,
  kindOf as homeKind,
  type Home,
} from "@/lib/city/home";
import {
  BENCHES,
  BLOCK,
  BUILDINGS,
  COASTER,
  FAIR,
  FAIR_PATHS,
  FAIR_WALLS,
  FAIR_ZONES,
  FLOWER_BEDS,
  ISLANDS,
  hedgesOf,
  FLOOR_H,
  FOREST,
  FUNFAIR,
  GRID_C,
  GRID_R,
  LAKE,
  PARK,
  PLAZA,
  RING,
  ROAD,
  ROADS,
  ROUTES,
  STEP,
  TRACK,
  TRACK_AREA,
  TRACK_GATE_AT,
  TRACK_START,
  TRACK_W,
  BARRIERS,
  WALKERS,
  LAKE_WALKERS,
  lakeWalkAt,
  WORLD,
  carAt,
  nearestTownRoad,
  townRoute,
  doorOf,
  edgeX,
  edgeZ,
  fuelLayout,
  CAMPS,
  CORNERS,
  FIRE_SIGNS,
  fireOf,
  LOG_OUT,
  FILLETS,
  FILLET_R,
  LAKE_FENCE_POSTS,
  LAKE_FILLETS,
  LAKE_JOIN_GAP,
  LAKE_LEVEL,
  PIER,
  PIER_A,
  POND,
  onPier,
  pondAt,
  LIGHTS,
  inLights,
  lightsAt,
  lakeAt,
  onLakeRoad,
  roadX,
  roadZ,
  rng,
  walkAt,
  type Box,
  type Building,
  type BuildingId,
  type Plot,
  type Pt,
  GRANDSTANDS,
  STAND_LIFT,
  PODIUM,
  BOARD,
  type Grandstand as GrandstandT,
} from "@/lib/city/world";

/** How dark it is, 0 (day) – 1 (night): shared by everything that lights up. Written by DayNight each frame. */
export type Sky = { night: number };
/** The buildings faded out (between the camera and the player), and a count that goes up whenever that changes. */
export type View = { faded: Set<string>; version: number };

/* ------------------------------------------------------------------ labels ------------------------------------------------------------------ */

/** Text drawn once into a texture (no font to fetch: the phone's own), for signs and name tags. */
function textTexture(lines: string[], { bg = "rgba(15,23,42,0.85)", fg = "#fff", size = 56, pad = 22 } = {}) {
  const c = document.createElement("canvas");
  const x = c.getContext("2d")!;
  x.font = `bold ${size}px sans-serif`;
  const w = Math.max(...lines.map((l) => x.measureText(l).width)) + pad * 2;
  const h = lines.length * size * 1.2 + pad * 2;
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  x.font = `bold ${size}px sans-serif`;
  x.fillStyle = bg;
  x.beginPath();
  x.roundRect(0, 0, c.width, c.height, 24);
  x.fill();
  x.fillStyle = fg;
  x.textAlign = "center";
  x.textBaseline = "middle";
  lines.forEach((l, i) => x.fillText(l, c.width / 2, pad + size * 0.6 + i * size * 1.2));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { t, aspect: c.width / c.height };
}

/** A label that always faces the camera (a sprite), `height` m tall. */
/** How far (m) a sign or label's still drawn: further, its writing's too small to read (one draw call less each). */
const SIGN_FAR = Q.high ? 150 : 80;
/** Hidden while it's further than SIGN_FAR from the camera. */
function useFarHide(ref: React.RefObject<THREE.Object3D | null>) {
  const at = useMemo(() => new THREE.Vector3(), []);
  useFrame((st) => {
    const o = ref.current;
    if (!o) return;
    // (its own place, whether it's shown or not: the parents' matrices are kept up to date by the scene anyway)
    at.setFromMatrixPosition(o.matrixWorld);
    o.visible = at.distanceToSquared(st.camera.position) < SIGN_FAR * SIGN_FAR;
  });
}

export function Label({
  text,
  y,
  height = 0.5,
  bg,
  fg,
  steady,
}: {
  text: string;
  y: number;
  height?: number;
  bg?: string;
  fg?: string;
  /** (a name over someone's head) not growing as the camera's drawn in: nearer than LABEL_REF m, smaller to match */
  steady?: boolean;
}) {
  const { t, aspect } = useMemo(() => textTexture([text], { bg, fg }), [text, bg, fg]);
  const s = useRef<THREE.Sprite>(null);
  const at = useMemo(() => new THREE.Vector3(), []);
  useFarHide(s);
  useFrame((st) => {
    if (!steady || !s.current) return;
    s.current.getWorldPosition(at);
    const k = THREE.MathUtils.clamp(at.distanceTo(st.camera.position) / LABEL_REF, 0.2, 1);
    s.current.scale.set(height * aspect * k, height * k, 1);
  });
  return (
    <sprite ref={s} position={[0, y, 0]} scale={[height * aspect, height, 1]}>
      <spriteMaterial map={t} depthWrite={false} transparent />
    </sprite>
  );
}
/** How far (m) the camera usually is from the player: a steady label's at its own size there, smaller nearer. */
const LABEL_REF = 12;

/** A flat sign (a plane), `height` m tall: shop names over doors. */
function Sign({ lines, height, bg, fg }: { lines: string[]; height: number; bg?: string; fg?: string }) {
  const { t, aspect } = useMemo(() => textTexture(lines, { bg, fg }), [lines, bg, fg]);
  const m = useRef<THREE.Mesh>(null);
  useFarHide(m);
  return (
    <mesh ref={m} userData={{ noMerge: true }}>
      <planeGeometry args={[height * aspect, height]} />
      <meshBasicMaterial map={t} transparent toneMapped={false} />
    </mesh>
  );
}

/** A sign read from both sides, in one draw: the same picture on a front face (+z) and a back face (turned round),
 *  `gap` m apart. */
function Sign2({ lines, height, bg, fg, gap }: { lines: string[]; height: number; bg?: string; fg?: string; gap: number }) {
  const { t, aspect } = useMemo(() => textTexture(lines, { bg, fg }), [lines, bg, fg]);
  const geo = useMemo(() => {
    const front = new THREE.PlaneGeometry(height * aspect, height).translate(0, 0, gap / 2);
    const back = new THREE.PlaneGeometry(height * aspect, height).rotateY(Math.PI).translate(0, 0, -gap / 2);
    const g = mergeGeometries([front, back], false)!;
    front.dispose();
    back.dispose();
    return g;
  }, [height, aspect, gap]);
  const m = useRef<THREE.Mesh>(null);
  useFarHide(m);
  return (
    <mesh ref={m} geometry={geo} userData={{ noMerge: true }}>
      <meshBasicMaterial map={t} transparent toneMapped={false} />
    </mesh>
  );
}

/** The Ride or Die logo on a board (`size` m), a dark frame round it. */
export function Logo({ size, frame = true }: { size: number; frame?: boolean }) {
  const tex = useTexture("/logo.jpg");
  tex.colorSpace = THREE.SRGBColorSpace;
  return (
    <group>
      {frame && (
        <mesh position={[0, 0, -0.06]}>
          <boxGeometry args={[size + 0.3, size + 0.3, 0.1]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      )}
      <mesh>
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A cube with the logo on all four sides (the top and bottom dark), `size` m. */
export function LogoCube({ size }: { size: number }) {
  const tex = useTexture("/logo.jpg");
  const mats = useMemo(() => {
    const t = tex.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    const side = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
    const cap = new THREE.MeshStandardMaterial({ color: "#111" });
    // (a box's faces: +x, −x, +y, −y, +z, −z)
    return [side, side, cap, cap, side, side];
  }, [tex]);
  return (
    <mesh material={mats} castShadow>
      <boxGeometry args={[size, size, size]} />
    </mesh>
  );
}

/* ---------------------------------------------------------------- the people ---------------------------------------------------------------- */

/** How someone looks: clothes, skin, hair; `body`: a man's or a woman's build (long hair, a skirt), a man's if not said. */
export type Look = {
  shirt: string;
  /** trousers, or the skirt */
  pants: string;
  skin?: string;
  hair?: string;
  body?: "male" | "female";
  /** a top: long-sleeved (the default), or a crop top (short sleeves, the waist bare) */
  top?: "long" | "crop";
  /** below: trousers (the default), a long skirt, or a short one (bare legs) */
  bottom?: "trousers" | "skirt" | "miniskirt";
  /** hair: short (the default), long down the back, two braids, or none at all (the guest's blank figure) */
  hairdo?: "short" | "long" | "braids" | "bald" | "none";
  /** a face drawn on the head's front (a player's; none: no face, as the townsfolk) */
  face?: FaceId;
  /** the braids' ties */
  tie?: string;
  /** a cap (its colour), for those whose job has one */
  hat?: string;
  /** the top in black and white stripes (the referee) */
  stripes?: boolean;
};

/** Black and white stripes, drawn once (the referee's shirt). */
let stripeTex: THREE.CanvasTexture | null = null;
function stripes() {
  if (stripeTex) return stripeTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 8;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#111" : "#f8fafc";
    g.fillRect(i * 8, 0, 8, 8);
  }
  stripeTex = new THREE.CanvasTexture(c);
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.repeat.set(2, 1);
  return stripeTex;
}
/** A person's motion, read each frame: how fast they go (m/s, 0 standing), how high off the ground (m, jumping), sitting. */
export type Motion = {
  speed: number;
  air?: number;
  sit?: boolean;
  emote?: EmoteId | null;
  emoteT?: number;
  /** held in a pose (on a funfair ride): over everything else */
  pose?: Pose | null;
};

/**
 * A person made of blocks (no face): a torso, a head and hair, two arms and two legs swinging from the shoulders and
 * hips as they walk (faster: wider), a little bob; standing, a slow breath.
 */
/** A person: drawn by the crowd round them if there is one (see crowd.tsx), else by themselves. */
export function Person(props: { look: Look; motion: MutableRefObject<Motion>; phase?: number }) {
  const crowd = useCrowd();
  return crowd ? <CrowdMember {...props} /> : <PersonSelf {...props} />;
}

function PersonSelf({ look, motion, phase = 0 }: { look: Look; motion: MutableRefObject<Motion>; phase?: number }) {
  const body = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const step = useRef(phase);
  useFrame((st, dt) => {
    const v = motion.current.speed;
    step.current += dt * (v > 0.05 ? 4 + v * 1.6 : 0);
    const swing = v > 0.05 ? Math.min(0.9, 0.35 + v * 0.12) : 0;
    const s = Math.sin(step.current) * swing;
    // (a move going on: its pose, over everything else)
    const pose = motion.current.pose ?? stepEmote(motion.current, dt);
    const limbs: [React.RefObject<THREE.Group | null>, number][] = [
      [armL, -1],
      [armR, 1],
      [legL, -1],
      [legR, 1],
    ];
    for (const [r] of limbs)
      if (r.current) {
        r.current.rotation.order = "ZYX";
        r.current.rotation.z = 0;
      }
    if (body.current) body.current.rotation.set(0, 0, 0, "YXZ");
    if (pose) {
      const ang = [pose.aL, pose.aR, pose.lL, pose.lR];
      limbs.forEach(([r, side], i) => {
        if (!r.current) return;
        r.current.rotation.x = ang[i][0];
        r.current.rotation.z = ang[i][1] * side;
      });
      if (body.current) {
        const at = bodyPlace(pose);
        body.current.position.set(at.x, at.y, at.z);
        body.current.rotation.set(pose.rx, pose.ry, 0, "YXZ");
      }
      return;
    }
    if (body.current) body.current.position.set(0, body.current.position.y, 0);
    // (sitting: thighs forward, hands on the lap, lowered onto the seat)
    if (motion.current.sit) {
      if (armL.current) armL.current.rotation.x = -0.55;
      if (armR.current) armR.current.rotation.x = -0.55;
      if (legL.current) legL.current.rotation.x = -1.45;
      if (legR.current) legR.current.rotation.x = -1.45;
      if (body.current) body.current.position.y = -0.31;
      return;
    }
    // (in the air: arms up, one knee drawn up)
    const up = (motion.current.air ?? 0) > 0.05;
    if (armL.current) armL.current.rotation.x = up ? -2.5 : s;
    if (armR.current) armR.current.rotation.x = up ? -2.5 : -s;
    if (legL.current) legL.current.rotation.x = up ? -0.9 : -s;
    if (legR.current) legR.current.rotation.x = up ? 0.25 : s;
    if (body.current)
      body.current.position.y = v > 0.05 ? Math.abs(Math.cos(step.current)) * 0.06 : Math.sin(st.clock.elapsedTime * 1.6 + phase) * 0.012;
  });
  const skin = look.skin ?? "#e8b48a";
  const hair = look.hair ?? "#1f1a17";
  const she = look.body === "female";
  // (a woman: slimmer all over: narrow shoulders, a slim waist, thinner arms and legs, a smaller head)
  const shoulder = she ? 0.24 : 0.33;
  const crop = look.top === "crop";
  const bottom = look.bottom ?? "trousers";
  const bareLegs = bottom === "miniskirt";
  const hairdo = look.hairdo ?? "short";
  const cloth = { roughness: 0.75 };
  return (
    <group ref={body}>
      {crop ? (
        <>
          {/* a crop top: the chest only, then the bare waist */}
          <mesh position={[0, 1.37, 0]} scale={she ? [0.78, 1, 0.6] : [1.12, 1, 0.68]} castShadow>
            <capsuleGeometry args={[she ? 0.21 : 0.23, 0.12, 6, 14]} />
            <meshStandardMaterial color={look.shirt} {...cloth} />
          </mesh>
          <mesh position={[0, 1.12, 0]} scale={she ? [0.66, 1, 0.52] : [1, 1, 0.62]} castShadow>
            <capsuleGeometry args={[0.2, 0.1, 6, 14]} />
            <meshStandardMaterial color={skin} roughness={0.6} />
          </mesh>
        </>
      ) : (
        // torso: a rounded capsule, a little flattened front to back
        <mesh position={[0, 1.24, 0]} scale={she ? [0.76, 0.96, 0.6] : [1.12, 1, 0.68]} castShadow>
          <capsuleGeometry args={[0.24, 0.36, 6, 14]} />
          {look.stripes ? <meshStandardMaterial map={stripes()} {...cloth} /> : <meshStandardMaterial color={look.shirt} {...cloth} />}
        </mesh>
      )}
      {/* (a woman: a bust under the top, in its colour) */}
      {she &&
        [-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.072, crop ? 1.39 : 1.37, crop ? 0.098 : 0.112]} scale={[1, 0.88, 0.8]} castShadow>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshStandardMaterial color={look.stripes ? "#ffffff" : look.shirt} roughness={0.75} />
          </mesh>
        ))}
      {bottom === "trousers" ? (
        <mesh position={[0, 0.9, 0]} scale={[1.15, 0.7, 0.75]} castShadow>
          <sphereGeometry args={[0.22, 16, 12]} />
          <meshStandardMaterial color={look.pants} roughness={0.8} />
        </mesh>
      ) : (
        // a skirt, flared from the waist: to the knee, or short
        <mesh position={[0, bareLegs ? 0.9 : 0.82, 0]} castShadow>
          <cylinderGeometry args={[0.16, bareLegs ? 0.27 : 0.3, bareLegs ? 0.3 : 0.42, 18, 1, true]} />
          <meshStandardMaterial color={look.pants} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* neck, head, hair */}
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[she ? 0.055 : 0.07, she ? 0.065 : 0.08, 0.12, 10]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      <mesh position={[0, 1.82, 0]} scale={she ? 0.94 : 1} castShadow>
        <sphereGeometry args={[0.21, 20, 16]} />
        <meshStandardMaterial color={skin} roughness={0.6} />
      </mesh>
      {look.face && <FaceOnHead face={look.face} she={she} />}
      {hairdo !== "none" && hairdo !== "bald" && (
        <mesh position={[0, 1.86, -0.015]} scale={she ? 0.95 : 1} castShadow>
          <sphereGeometry args={[0.222, 20, 10, 0, Math.PI * 2, 0, Math.PI / 1.9]} />
          <meshStandardMaterial color={hair} roughness={0.9} />
        </mesh>
      )}
      {look.hat && (
        // a cap: a crown and a peak to the front
        <group position={[0, 1.96, 0]} scale={she ? 0.95 : 1}>
          <mesh castShadow>
            <cylinderGeometry args={[0.2, 0.225, 0.13, 18]} />
            <meshStandardMaterial color={look.hat} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.05, 0.17]} castShadow>
            <boxGeometry args={[0.3, 0.025, 0.16]} />
            <meshStandardMaterial color={look.hat} roughness={0.7} />
          </mesh>
        </group>
      )}
      {hairdo === "long" && (
        // long hair, down the back to the shoulder blades
        <mesh position={[0, 1.62, -0.1]} scale={[1.05, 1, 0.55]} castShadow>
          <capsuleGeometry args={[0.18, 0.34, 6, 14]} />
          <meshStandardMaterial color={hair} roughness={0.9} />
        </mesh>
      )}
      {hairdo === "braids" &&
        // two braids, one each side behind the ears: plaits (beads getting smaller), a tie, a tuft
        [-1, 1].map((side) => (
          <group key={side} position={[side * 0.18, 1.76, -0.07]} rotation-z={side * 0.12}>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} position={[0, -k * 0.095, -k * 0.012]} castShadow>
                <sphereGeometry args={[0.062 - k * 0.006, 10, 8]} />
                <meshStandardMaterial color={hair} roughness={0.9} />
              </mesh>
            ))}
            <mesh position={[0, -0.37, -0.05]}>
              <sphereGeometry args={[0.04, 8, 6]} />
              <meshStandardMaterial color={look.tie ?? "#f472b6"} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.44, -0.055]} castShadow>
              <coneGeometry args={[0.045, 0.1, 8]} />
              <meshStandardMaterial color={hair} roughness={0.9} />
            </mesh>
          </group>
        ))}
      {/* arms: hung from round shoulders, soft capsules, round hands (a crop top: short sleeves, bare arms) */}
      {[
        [armL, -shoulder],
        [armR, shoulder],
      ].map(([ref, x], i) => (
        <group key={i} ref={ref as React.RefObject<THREE.Group>} position={[x as number, she ? 1.455 : 1.5, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[she ? 0.072 : crop ? 0.095 : 0.09, 12, 10]} />
            <meshStandardMaterial color={look.shirt} {...cloth} />
          </mesh>
          <mesh position={[0, -0.3, 0]} castShadow>
            <capsuleGeometry args={[she ? 0.054 : crop ? 0.064 : 0.072, 0.46, 5, 10]} />
            <meshStandardMaterial color={crop ? skin : look.shirt} roughness={crop ? 0.6 : 0.75} />
          </mesh>
          <mesh position={[0, -0.63, 0]} castShadow>
            <sphereGeometry args={[she ? 0.062 : 0.075, 12, 10]} />
            <meshStandardMaterial color={skin} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* legs: from the hips, soft capsules (bare under a short skirt), rounded shoes */}
      {[
        [legL, -0.13],
        [legR, 0.13],
      ].map(([ref, x], i) => (
        <group key={i} ref={ref as React.RefObject<THREE.Group>} position={[(x as number) * (she ? 0.8 : 1), 0.86, 0]}>
          <mesh position={[0, -0.38, 0]} castShadow>
            <capsuleGeometry args={[she ? 0.07 : 0.095, 0.58, 5, 10]} />
            <meshStandardMaterial color={bareLegs ? skin : look.pants} roughness={bareLegs ? 0.6 : 0.8} />
          </mesh>
          <mesh position={[0, -0.8, 0.05]} scale={she ? [0.8, 0.55, 1.35] : [1, 0.62, 1.55]} castShadow>
            <sphereGeometry args={[0.11, 14, 10]} />
            <meshStandardMaterial color={bareLegs ? "#f8fafc" : "#1a1a1a"} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------- ground and roads -------------------------------------------------------------- */

const ROAD_COLOUR = "#2b2d31";
const PAVE = "#b9b2a8";
const KERB = "#d4d0c8"; // the kerbs: the pavements' edges, a step up from the road

/** The grass, the areas' grounds, the roads (dashed centre lines, none across junctions), the blocks' pavements and lawns. */
export function Ground() {
  const dashes = useMemo(() => {
    const out: [number, number, number][] = []; // x, z, rotation
    // (a dash on a road where another crosses it: none)
    const crossed = (x: number, z: number, self: Box) =>
      ROADS.some((r) => r !== self && x > r.x0 - 1 && x < r.x1 + 1 && z > r.z0 - 1 && z < r.z1 + 1);
    for (const r of ROADS) {
      const along = r.x1 - r.x0 > r.z1 - r.z0;
      const c = along ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2;
      const [a, b] = along ? [r.x0, r.x1] : [r.z0, r.z1];
      for (let t = a + 2; t < b - 1; t += 4) {
        const [x, z] = along ? [t, c] : [c, t];
        if (!crossed(x, z, r)) out.push([x, z, along ? 0 : Math.PI / 2]);
      }
    }
    return out;
  }, []);
  const dashRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    dashes.forEach(([x, z, r], i) => {
      m.makeRotationY(r).setPosition(x, 0.03, z);
      dashRef.current!.setMatrixAt(i, m);
    });
    dashRef.current!.instanceMatrix.needsUpdate = true;
  }, [dashes]);

  const blocks: { c: number; r: number; kind: "shops" | "park" | "plaza" | "plots" }[] = [];
  for (let c = 0; c < GRID_C; c++)
    for (let r = 0; r < GRID_R; r++) {
      const kind =
        c === PARK[0] && r === PARK[1]
          ? "park"
          : c === PLAZA[0] && r === PLAZA[1]
            ? "plaza"
            : WORLD.plots.some((p) => p.x > edgeX(c) && p.x < edgeX(c) + BLOCK && p.z > edgeZ(r) && p.z < edgeZ(r) + BLOCK)
              ? "plots"
              : "shops";
      blocks.push({ c, r, kind });
    }
  const groundGeo = useMemo(() => {
    const sh = new THREE.Shape();
    const x0 = RING.x0 - 130;
    const x1 = RING.x1 + 130;
    const z0 = RING.z0 - 130;
    const z1 = RING.z1 + 130;
    // (a shape is drawn in x, −z: laid flat by turning it −90° about x)
    sh.moveTo(x0, -z0);
    sh.lineTo(x1, -z0);
    sh.lineTo(x1, -z1);
    sh.lineTo(x0, -z1);
    sh.lineTo(x0, -z0);
    sh.holes.push(outline((a) => lakeAt(a, 0), 180));
    sh.holes.push(outline((a) => pondAt(a, 0), 72));
    return new THREE.ShapeGeometry(sh);
  }, []);
  // the road laid under the whole town (under the blocks' rounded corners), a hole where the park's pond is
  const underGeo = useMemo(() => {
    const sh = new THREE.Shape();
    const x0 = roadX(0) - ROAD / 2;
    const x1 = roadX(GRID_C) + ROAD / 2;
    const z0 = roadZ(0) - ROAD / 2;
    const z1 = roadZ(GRID_R) + ROAD / 2;
    sh.moveTo(x0, -z0);
    sh.lineTo(x1, -z0);
    sh.lineTo(x1, -z1);
    sh.lineTo(x0, -z1);
    sh.lineTo(x0, -z0);
    sh.holes.push(outline((a) => pondAt(a, 0), 72));
    return new THREE.ShapeGeometry(sh);
  }, []);
  const blockGeo = useMemo(() => {
    const round = (half: number, rad: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(-half + rad, -half);
      sh.lineTo(half - rad, -half);
      sh.absarc(half - rad, -half + rad, rad, -Math.PI / 2, 0, false);
      sh.lineTo(half, half - rad);
      sh.absarc(half - rad, half - rad, rad, 0, Math.PI / 2, false);
      sh.lineTo(-half + rad, half);
      sh.absarc(-half + rad, half - rad, rad, Math.PI / 2, Math.PI, false);
      sh.lineTo(-half, -half + rad);
      sh.absarc(-half + rad, -half + rad, rad, Math.PI, (3 * Math.PI) / 2, false);
      return sh;
    };
    const R = 3.5;
    const kerb = round(BLOCK / 2, R);
    const inner = round(BLOCK / 2 - 0.4, R - 0.4);
    kerb.holes.push(inner);
    // the park's block: a hole in its pavement and lawn where the pond is
    const cx = edgeX(PARK[0]) + BLOCK / 2;
    const cz = edgeZ(PARK[1]) + BLOCK / 2;
    const pondHole = () => outline((a) => pondAt(a, 0), 72, cx, cz);
    const parkPave = round(BLOCK / 2, R);
    parkPave.holes.push(pondHole());
    const lawn = new THREE.Shape();
    const h = BLOCK / 2 - 2;
    lawn.moveTo(-h, -h);
    lawn.lineTo(h, -h);
    lawn.lineTo(h, h);
    lawn.lineTo(-h, h);
    lawn.lineTo(-h, -h);
    lawn.holes.push(pondHole());
    return {
      parkPave: new THREE.ExtrudeGeometry(parkPave, { depth: 0.16, bevelEnabled: false, curveSegments: 8 }),
      parkLawn: new THREE.ShapeGeometry(lawn),
      pave: new THREE.ExtrudeGeometry(round(BLOCK / 2, R), { depth: 0.16, bevelEnabled: false, curveSegments: 8 }),
      kerb: new THREE.ExtrudeGeometry(kerb, { depth: 0.2, bevelEnabled: false, curveSegments: 8 }),
    };
  }, []);
  // kerbs along the roads out of town (where a road meets grass, not a block or another road): low strips, a step up
  const kerbs = useMemo(() => {
    const out: { x: number; z: number; len: number; along: boolean }[] = [];
    const inBlock = (x: number, z: number) => {
      const c = Math.floor((x - edgeX(0)) / STEP);
      const r = Math.floor((z - edgeZ(0)) / STEP);
      return c >= 0 && r >= 0 && c < GRID_C && r < GRID_R && x - edgeX(c) <= BLOCK + 0.5 && z - edgeZ(r) <= BLOCK + 0.5;
    };
    for (const r of ROADS) {
      const along = r.x1 - r.x0 > r.z1 - r.z0;
      const [a, b] = along ? [r.x0, r.x1] : [r.z0, r.z1];
      for (const side of along ? [r.z0 - 0.15, r.z1 + 0.15] : [r.x0 - 0.15, r.x1 + 0.15]) {
        let start: number | null = null;
        for (let t = a; t <= b + 0.01; t += 0.5) {
          const [x, z] = along ? [t, side] : [side, t];
          const free =
            t < b &&
            !inBlock(x, z) &&
            !onLakeRoad(x, z, 0.4) &&
            !CORNERS.some((f) => Math.abs(x - f.x) < FILLET_R + 0.3 && Math.abs(z - f.z) < FILLET_R + 0.3) &&
            !LAKE_FILLETS.some((f) => Math.abs(z - f.P.z) < 0.6 && x > f.P.x - 1 && x < f.T1.x + 0.15) &&
            !FILLETS.some(
              (f) =>
                (x - f.x) * f.sx > -0.4 &&
                (x - f.x) * f.sx < FILLET_R + 0.2 &&
                (z - f.z) * f.sz > -0.4 &&
                (z - f.z) * f.sz < FILLET_R + 0.2,
            ) &&
            !ROADS.some((o) => o !== r && x > o.x0 - 0.3 && x < o.x1 + 0.3 && z > o.z0 - 0.3 && z < o.z1 + 0.3);
          if (free && start === null) start = t;
          if (!free && start !== null) {
            if (t - start > 0.6)
              out.push(
                along ? { x: (start + t) / 2, z: side, len: t - start, along } : { x: side, z: (start + t) / 2, len: t - start, along },
              );
            start = null;
          }
        }
      }
    }
    return out;
  }, []);
  const kerbRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    kerbs.forEach((k, i) => {
      m.compose(
        new THREE.Vector3(k.x, 0.07, k.z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k.along ? 0 : Math.PI / 2),
        new THREE.Vector3(k.len, 1, 1),
      );
      kerbRef.current!.setMatrixAt(i, m);
    });
    kerbRef.current!.instanceMatrix.needsUpdate = true;
  }, [kerbs]);
  const area = (b: Box, colour: string, y: number) => (
    <mesh rotation-x={-Math.PI / 2} position={[(b.x0 + b.x1) / 2, y, (b.z0 + b.z1) / 2]} receiveShadow>
      <planeGeometry args={[b.x1 - b.x0, b.z1 - b.z0]} />
      <meshStandardMaterial color={colour} />
    </mesh>
  );
  return (
    <group>
      {/* the grass, a hole where the lake is (its water lies lower) */}
      <mesh geometry={groundGeo} rotation-x={-Math.PI / 2} position={[0, -0.01, 0]} receiveShadow>
        <meshStandardMaterial color="#5b8a3c" />
      </mesh>
      {area(TRACK_AREA, "#4f7f34", 0.02)}
      {area(FOREST, "#3d6b2a", 0.005)}
      {area(FUNFAIR, "#d9cfb4", 0.008)}
      {/* under the whole town, the road: where a block's rounded corner leaves a gap, it's road, not grass */}
      <mesh geometry={underGeo} rotation-x={-Math.PI / 2} position={[0, 0.009, 0]} receiveShadow>
        <meshStandardMaterial color={ROAD_COLOUR} />
      </mesh>
      <Fillets />
      <Corners />
      <LakeFillets />
      {ROADS.map((r, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[(r.x0 + r.x1) / 2, 0.01 + (i % 3) * 0.0015, (r.z0 + r.z1) / 2]} receiveShadow>
          <planeGeometry args={[r.x1 - r.x0, r.z1 - r.z0]} />
          <meshStandardMaterial color={ROAD_COLOUR} />
        </mesh>
      ))}
      <instancedMesh frustumCulled={false} ref={dashRef} args={[undefined, undefined, dashes.length]}>
        <boxGeometry args={[2, 0.01, 0.22]} />
        <meshStandardMaterial color="#f5f5f4" />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={kerbRef} args={[undefined, undefined, kerbs.length]} receiveShadow>
        <boxGeometry args={[1, 0.14, 0.3]} />
        <meshStandardMaterial color={KERB} />
      </instancedMesh>
      {blocks.map(({ c, r, kind }) => (
        <group key={`${c}-${r}`} position={[edgeX(c) + BLOCK / 2, 0, edgeZ(r) + BLOCK / 2]}>
          {/* the pavement, its corners rounded (so are the junctions'), a kerb round its edge a little higher */}
          <mesh geometry={kind === "park" ? blockGeo.parkPave : blockGeo.pave} rotation-x={-Math.PI / 2} receiveShadow>
            <meshStandardMaterial color={PAVE} />
          </mesh>
          <mesh geometry={blockGeo.kerb} rotation-x={-Math.PI / 2} receiveShadow castShadow>
            <meshStandardMaterial color={KERB} />
          </mesh>
          {kind === "park" && (
            <mesh geometry={blockGeo.parkLawn} rotation-x={-Math.PI / 2} position={[0, 0.17, 0]} receiveShadow>
              <meshStandardMaterial color="#4f8a35" />
            </mesh>
          )}
          {kind !== "shops" && kind !== "park" && (
            <mesh rotation-x={-Math.PI / 2} position={[0, 0.17, 0]} receiveShadow>
              <planeGeometry args={[BLOCK - 4, BLOCK - 4]} />
              <meshStandardMaterial color={kind === "plaza" ? "#d6cfc4" : kind === "plots" ? "#6f9a4a" : "#4f8a35"} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/**
 * The rounded corners where the road out of town meets the lake's road (see LAKE_FILLETS): the road filling the corner up
 * to an arc fitted to both edges, a little way back over the lake road too (its edge bends away), a kerb along the arc.
 */
function LakeFillets() {
  const geo = useMemo(
    () =>
      LAKE_FILLETS.map((f) => {
        const a0 = Math.atan2(f.T1.z - f.C.z, f.T1.x - f.C.x);
        const a1 = Math.atan2(f.T2.z - f.C.z, f.T2.x - f.C.x);
        let d = a1 - a0;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const arc = (r: number) =>
          [...Array(17).keys()].map((k) => ({ x: f.C.x + Math.cos(a0 + (d * k) / 16) * r, z: f.C.z + Math.sin(a0 + (d * k) / 16) * r }));
        const sh = new THREE.Shape();
        // (the corner, a little back into the lake road; along the straight road's edge to the arc; round; and back)
        const back = 2.5;
        sh.moveTo(f.P.x - back, -f.P.z);
        for (const p of arc(f.R)) sh.lineTo(p.x, -p.z);
        sh.lineTo(f.T2.x - back, -f.T2.z);
        sh.lineTo(f.P.x - back, -f.P.z);
        const kerb = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(arc(f.R - 0.15).map((p) => new THREE.Vector3(p.x, 0.07, p.z))),
          20,
          0.16,
          5,
          false,
        );
        return { fill: new THREE.ShapeGeometry(sh), kerb };
      }),
    [],
  );
  return (
    <>
      {geo.map((g, i) => (
        <group key={i}>
          <mesh geometry={g.fill} rotation-x={-Math.PI / 2} position={[0, 0.026, 0]} receiveShadow>
            <meshStandardMaterial color={ROAD_COLOUR} />
          </mesh>
          <mesh geometry={g.kerb} castShadow>
            <meshStandardMaterial color={KERB} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** A closed outline as a shape path (in x, −z, as shapes are drawn), round `at(a)` for a from 0 to 2π; relative to (ox, oz). */
function outline(at: (a: number) => Pt, n: number, ox = 0, oz = 0) {
  const path = new THREE.Path();
  for (let k = 0; k <= n; k++) {
    const p = at((k / n) * Math.PI * 2);
    if (k) path.lineTo(p.x - ox, -(p.z - oz));
    else path.moveTo(p.x - ox, -(p.z - oz));
  }
  return path;
}

/** The outer corners where a road turns (an L): the road's square corner covered with grass up to an arc, a kerb along it. */
function Corners() {
  const geo = useMemo(
    () =>
      CORNERS.map((f) => {
        const R = FILLET_R;
        // the arc's middle: inside the road's corner, R back from both edges; the arc from the one edge round to the other
        const cx = f.x - f.sx * R;
        const cz = f.z - f.sz * R;
        const a0 = Math.atan2(0, f.sx);
        const a1 = Math.atan2(f.sz, 0);
        let d = a1 - a0;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const arc = (r: number) =>
          [...Array(13).keys()].map((k) => ({ x: cx + Math.cos(a0 + (d * k) / 12) * r, z: cz + Math.sin(a0 + (d * k) / 12) * r }));
        const sh = new THREE.Shape();
        sh.moveTo(f.x, -f.z);
        for (const p of arc(R)) sh.lineTo(p.x, -p.z);
        sh.lineTo(f.x, -f.z);
        const kerb = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(arc(R + 0.15).map((p) => new THREE.Vector3(p.x, 0.07, p.z))),
          16,
          0.16,
          5,
          false,
        );
        // (what was under the road's corner: the beach's sand at the north and east edges, else grass)
        const beach = f.z < RING.z0 || f.x > RING.x1;
        return { fill: new THREE.ShapeGeometry(sh), kerb, colour: beach ? "#e9d8a6" : "#5b8a3c" };
      }),
    [],
  );
  return (
    <>
      {geo.map((g, i) => (
        <group key={i}>
          <mesh geometry={g.fill} rotation-x={-Math.PI / 2} position={[0, 0.016, 0]} receiveShadow>
            <meshStandardMaterial color={g.colour} />
          </mesh>
          <mesh geometry={g.kerb} castShadow>
            <meshStandardMaterial color={KERB} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** The rounded corners where roads meet out of town: the road filling the corner up to an arc, a kerb along the arc. */
function Fillets() {
  const geo = useMemo(
    () =>
      FILLETS.map((f) => {
        const R = FILLET_R;
        const cx = f.x + f.sx * R;
        const cz = f.z + f.sz * R;
        // the arc, from the corner's edge on the one road round to the other (a quarter circle round (cx, cz))
        const a0 = Math.atan2(-f.sz, 0);
        const a1 = Math.atan2(0, -f.sx);
        let d = a1 - a0;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const arc = (r: number) =>
          [...Array(13).keys()].map((k) => ({ x: cx + Math.cos(a0 + (d * k) / 12) * r, z: cz + Math.sin(a0 + (d * k) / 12) * r }));
        const sh = new THREE.Shape();
        sh.moveTo(f.x, -f.z);
        for (const p of arc(R)) sh.lineTo(p.x, -p.z);
        sh.lineTo(f.x, -f.z);
        const kerb = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(arc(R - 0.15).map((p) => new THREE.Vector3(p.x, 0.07, p.z))),
          16,
          0.16,
          5,
          false,
        );
        return { fill: new THREE.ShapeGeometry(sh), kerb };
      }),
    [],
  );
  return (
    <>
      {geo.map((g, i) => (
        <group key={i}>
          {/* (above the track's ground too, which comes right up to some of these corners) */}
          <mesh geometry={g.fill} rotation-x={-Math.PI / 2} position={[0, 0.026, 0]} receiveShadow>
            <meshStandardMaterial color={ROAD_COLOUR} />
          </mesh>
          <mesh geometry={g.kerb} castShadow>
            <meshStandardMaterial color={KERB} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------------ the lake ------------------------------------------------------------------------ */

/** A sloping ring round a shape (`at(a, out)`): from `out0` at height y0 to `out1` at y1 (a bank down into water). */
function slopeRing(at: (a: number, out: number) => Pt, out0: number, y0: number, out1: number, y1: number, n: number) {
  const pos: number[] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const b = ((k + 1) / n) * Math.PI * 2;
    const p0 = at(a, out0);
    const p1 = at(a, out1);
    const q0 = at(b, out0);
    const q1 = at(b, out1);
    pos.push(p0.x, y0, p0.z, p1.x, y1, p1.z, q0.x, y0, q0.z, p1.x, y1, p1.z, q1.x, y1, q1.z, q0.x, y0, q0.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** The lake's fence: wooden posts about every 3 m, two rails between them, a gap by the pier. */
function LakeFence() {
  const items = useMemo(() => {
    const posts: Pt[] = [];
    const rails: { x: number; z: number; len: number; rot: number }[] = [];
    for (const run of LAKE_FENCE_POSTS) {
      let last: Pt | null = null;
      for (const p of run) {
        if (last && Math.hypot(p.x - last.x, p.z - last.z) < 3) continue;
        if (last)
          rails.push({
            x: (p.x + last.x) / 2,
            z: (p.z + last.z) / 2,
            len: Math.hypot(p.x - last.x, p.z - last.z),
            rot: Math.atan2(p.x - last.x, p.z - last.z),
          });
        posts.push(p);
        last = p;
      }
    }
    return { posts, rails };
  }, []);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const railRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    items.posts.forEach((p, i) => {
      m.makeTranslation(p.x, 0.5, p.z);
      postRef.current!.setMatrixAt(i, m);
    });
    items.rails.forEach((r, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.rot);
      [0.45, 0.85].forEach((y, k) => {
        m.compose(new THREE.Vector3(r.x, y, r.z), q, new THREE.Vector3(1, 1, r.len));
        railRef.current!.setMatrixAt(i * 2 + k, m);
      });
    });
    postRef.current!.instanceMatrix.needsUpdate = true;
    railRef.current!.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <>
      <instancedMesh frustumCulled={false} ref={postRef} args={[undefined, undefined, items.posts.length]} castShadow>
        <boxGeometry args={[0.14, 1, 0.14]} />
        <meshStandardMaterial color="#7c5a3a" />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={railRef} args={[undefined, undefined, items.rails.length * 2]} castShadow>
        <boxGeometry args={[0.06, 0.08, 1]} />
        <meshStandardMaterial color="#8b6b4a" />
      </instancedMesh>
    </>
  );
}

/** A ring round the lake, between `from` and `to` m out past its shore, flat at height y. */
function lakeRing(from: number, to: number, y: number, n = 180) {
  const a: Pt[] = [];
  const b: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2;
    a.push(lakeAt(t, from));
    b.push(lakeAt(t, to));
  }
  return strip(a, b, y);
}
/** A kerb: a low rounded rail along a line round the lake, `out` m past its shore; `gap`: left open (radians either side of east) where the road out to the town joins. */
function lakeKerb(out: number, gap = 0) {
  const n = 180;
  const from = gap;
  const to = Math.PI * 2 - gap;
  const pts = [...Array(n + 1).keys()].map((k) => {
    const p = lakeAt(from + ((to - from) * k) / n, out);
    return new THREE.Vector3(p.x, 0.07, p.z);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gap ? pts : pts.slice(0, n), !gap), 360, 0.16, 5, !gap);
}

/**
 * How far out (in, as it's negative) from the lake's top edge a lotus leaf's middle sits, at the least: the bank slopes
 * down from that edge, meeting the water ~2.1 m in; then a metre of open water, then the leaf's own size (up to ~0.85 m).
 */
const LOTUS_OFF = -2.1 - 1 - 0.9;

/** Lotus on the lake: round leaves with a notch, near the shore, a few pink flowers half open among them (none by the pier or the fountain). */
function Lotus() {
  const { pads, flowers } = useMemo(() => {
    const r = rng(311);
    const pads: { x: number; z: number; s: number; rot: number }[] = [];
    // a cluster round the pier first (either side of it, not on it), then the rest round the shore
    for (let k = 0; pads.length < 18 && k < 300; k++) {
      const a = PIER_A + (r() - 0.5) * 0.5;
      const p = lakeAt(a, LOTUS_OFF - r() * 7);
      if (onPier(p.x, p.z) || onPier(p.x + 0.8, p.z) || onPier(p.x - 0.8, p.z) || onPier(p.x, p.z + 0.8) || onPier(p.x, p.z - 0.8))
        continue;
      pads.push({ ...p, s: 0.6 + r() * 0.6, rot: r() * Math.PI * 2 });
    }
    for (let k = 0; pads.length < 102 && k < 900; k++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a - PIER_A), Math.cos(a - PIER_A))) < 0.35) continue;
      const p = lakeAt(a, LOTUS_OFF - r() * 10);
      if (Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < 9) continue;
      pads.push({ ...p, s: 0.6 + r() * 0.6, rot: r() * Math.PI * 2 });
    }
    return { pads, flowers: pads.filter((_, i) => i % 3 === 0) };
  }, []);
  const padRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const budRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    pads.forEach((p, i) => {
      q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, p.rot));
      m.compose(new THREE.Vector3(p.x, LAKE_LEVEL + 0.02, p.z), q, new THREE.Vector3(p.s, p.s, 1));
      padRef.current!.setMatrixAt(i, m);
    });
    flowers.forEach((f, i) => {
      // (a little off the leaf's middle, standing on it)
      // (the cone upside down: its open end up, a cup)
      m.compose(
        new THREE.Vector3(f.x + 0.15, LAKE_LEVEL + 0.18, f.z + 0.1),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI),
        new THREE.Vector3(1, 1, 1),
      );
      flowerRef.current!.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(f.x + 0.15, LAKE_LEVEL + 0.22, f.z + 0.1), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      budRef.current!.setMatrixAt(i, m);
    });
    for (const r of [padRef, flowerRef, budRef]) r.current!.instanceMatrix.needsUpdate = true;
  }, [pads, flowers]);
  return (
    <>
      <instancedMesh frustumCulled={false} ref={padRef} args={[undefined, undefined, pads.length]}>
        <circleGeometry args={[0.7, 14, 0.25, Math.PI * 2 - 0.5]} />
        <meshStandardMaterial color="#3f8a3a" side={THREE.DoubleSide} />
      </instancedMesh>
      {/* the flowers: a cup of pink petals (an open cone), a pale heart in it */}
      <instancedMesh frustumCulled={false} ref={flowerRef} args={[undefined, undefined, flowers.length]}>
        <coneGeometry args={[0.28, 0.3, 8, 1, true]} />
        <meshStandardMaterial color="#f472b6" side={THREE.DoubleSide} flatShading />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={budRef} args={[undefined, undefined, flowers.length]}>
        <icosahedronGeometry args={[0.08, 0]} />
        <meshStandardMaterial color="#fde68a" />
      </instancedMesh>
    </>
  );
}

/** The fountain in the lake's middle: a round basin, jets of water rising and falling, the logo turning on top. */
function Fountain() {
  const jets = useRef<(THREE.Mesh | null)[]>([]);
  const main = useRef<THREE.Mesh>(null);
  const logo = useRef<THREE.Group>(null);
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    if (main.current) main.current.scale.y = 1 + Math.sin(t * 2.2) * 0.18;
    jets.current.forEach((j, k) => {
      if (j) j.scale.y = 0.75 + Math.sin(t * 3 + k * 0.8) * 0.35;
    });
    if (logo.current) logo.current.rotation.y += dt * 0.4;
  });
  const n = 8;
  return (
    <group position={[LAKE.x, 0, LAKE.z]}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <torusGeometry args={[5, 0.45, 10, 40]} />
        <meshStandardMaterial color="#e7e5e4" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.3, 0]}>
        <circleGeometry args={[5, 40]} />
        <meshStandardMaterial color="#60a5fa" roughness={0.1} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.9, 1.3, 2.4, 16]} />
        <meshStandardMaterial color="#d6d3d1" />
      </mesh>
      {/* the jets: a tall one in the middle, a ring of smaller ones leaning out */}
      <mesh ref={main} position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.15, 0.55, 5, 12, 1, true]} />
        <meshStandardMaterial color="#e0f2fe" transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[...Array(n).keys()].map((k) => {
        const a = (k / n) * Math.PI * 2;
        return (
          <group key={k} position={[Math.cos(a) * 3.4, 0.4, Math.sin(a) * 3.4]} rotation-y={-a} rotation-z={-0.35}>
            <mesh
              ref={(m) => {
                jets.current[k] = m;
              }}
              position={[0, 1.2, 0]}
            >
              <cylinderGeometry args={[0.06, 0.22, 2.4, 8, 1, true]} />
              <meshStandardMaterial color="#e0f2fe" transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
      <group ref={logo} position={[0, 7, 0]}>
        <LogoCube size={3} />
      </group>
    </group>
  );
}

/** The lake: the water (a natural, wavy shore, gently shimmering), sand round it, the road all round it with kerbs either side (dashed down the middle), the fountain, a pier, benches. */
export function Lake() {
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    for (let k = 0; k <= 180; k++) {
      const p = lakeAt((k / 180) * Math.PI * 2, -1.2);
      // (the shape is drawn in x, −z: it's laid flat by turning it −90° about x)
      if (k === 0) shape.moveTo(p.x - LAKE.x, -(p.z - LAKE.z));
      else shape.lineTo(p.x - LAKE.x, -(p.z - LAKE.z));
    }
    const off = LAKE.road.off;
    const half = LAKE.road.w / 2;
    return {
      water: new THREE.ShapeGeometry(shape, 64),
      shore: lakeRing(0, 5, 0.012),
      bank: slopeRing((a, out) => lakeAt(a, out), 0, 0.012, -3.2, LAKE_LEVEL - 0.45, 180),
      road: lakeRing(off - half, off + half, 0.018),
      kerbIn: lakeKerb(off - half - 0.1),
      // (open where the road out to the town comes in: its half width, as an angle at that radius)
      kerbOut: lakeKerb(off + half + 0.1, LAKE_JOIN_GAP),
    };
  }, []);
  const water = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((st) => {
    if (water.current) water.current.color.setHSL(0.59, 0.7, 0.3 + Math.sin(st.clock.elapsedTime * 0.8) * 0.015);
  });
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const dashes = useMemo(() => {
    const out: { x: number; z: number; rot: number }[] = [];
    const n = 120;
    for (let k = 0; k < n; k += 1) {
      const t = (k / n) * Math.PI * 2;
      // (not where the road out to the town joins)
      if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) < 0.1) continue;
      const p = lakeAt(t, LAKE.road.off);
      const q = lakeAt(t + 0.01, LAKE.road.off);
      out.push({ x: p.x, z: p.z, rot: Math.atan2(q.x - p.x, q.z - p.z) + Math.PI / 2 });
    }
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    dashes.forEach((d, i) => {
      m.makeRotationY(d.rot).setPosition(d.x, 0.03, d.z);
      dashRef.current!.setMatrixAt(i, m);
    });
    dashRef.current!.instanceMatrix.needsUpdate = true;
  }, [dashes]);
  // the pier: out from the shore into the water, pointing at the middle
  const pier = PIER;
  const pierRot = PIER.rot;
  return (
    <group>
      <mesh geometry={geo.shore} receiveShadow>
        <meshStandardMaterial color="#e5d3a1" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.bank} receiveShadow>
        <meshStandardMaterial color="#cdb889" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.water} rotation-x={-Math.PI / 2} position={[LAKE.x, LAKE_LEVEL, LAKE.z]}>
        <meshStandardMaterial ref={water} color="#3b82f6" roughness={0.12} metalness={0.1} />
      </mesh>
      <mesh geometry={geo.road} receiveShadow>
        <meshStandardMaterial color={ROAD_COLOUR} side={THREE.DoubleSide} />
      </mesh>
      {[geo.kerbIn, geo.kerbOut].map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshStandardMaterial color={KERB} />
        </mesh>
      ))}
      <instancedMesh frustumCulled={false} ref={dashRef} args={[undefined, undefined, dashes.length]}>
        <boxGeometry args={[2, 0.01, 0.22]} />
        <meshStandardMaterial color="#f5f5f4" />
      </instancedMesh>
      <Fountain />
      <Lotus />
      <LakeFence />
      <group position={[pier.x, PIER.top - 0.1, pier.z]} rotation-y={pierRot}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[12, 0.2, 2.4]} />
          <meshStandardMaterial color="#8b5a2b" />
        </mesh>
        {[-5.5, -2, 1.5, 5].flatMap((x) =>
          [-1.1, 1.1].map((z) => (
            // (the posts down into the water, below the deck)
            <mesh key={`${x}${z}`} position={[x, -0.75, z]}>
              <cylinderGeometry args={[0.1, 0.1, 1.5, 6]} />
              <meshStandardMaterial color="#5b3a24" />
            </mesh>
          )),
        )}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------- the edges of the map ------------------------------------------------------------------- */

const OUT = { north: RING.z0 - ROAD / 2, east: RING.x1 + ROAD / 2, west: RING.x0 - ROAD / 2, south: RING.z1 + ROAD / 2 };
/** The mountains to the west and south (to look at: nobody walks there): rows of them, tall ones snow-capped. */
const PEAKS = (() => {
  const r = rng(77);
  const out: { x: number; z: number; h: number; w: number; colour: string }[] = [];
  const colours = ["#4d7c3a", "#3f6b33", "#5f7a45", "#6b6a5a", "#5b6150", "#476b3a"];
  const add = (x: number, z: number, row: number) => {
    const h = 22 + row * 18 + r() * 34;
    out.push({ x, z, h, w: h * (0.75 + r() * 0.4), colour: colours[Math.floor(r() * colours.length)] });
  };
  for (let row = 0; row < 3; row++) {
    // the west: from the north shore down past the south-west corner
    for (let z = OUT.north - 10; z < OUT.south + 180; z += 26 + r() * 10) add(OUT.west - 60 - row * 40 - r() * 12, z, row);
    // the south: from the west range to the east shore
    for (let x = OUT.west - 40; x < OUT.east - 10; x += 26 + r() * 10) add(x, OUT.south + 60 + row * 40 + r() * 12, row);
  }
  return out;
})();

/** The Vietnamese flag (red, a yellow five-pointed star), drawn once. */
let flagTex: THREE.CanvasTexture | null = null;
function vnFlag() {
  if (flagTex) return flagTex;
  const c = document.createElement("canvas");
  c.width = 300;
  c.height = 200;
  const g = c.getContext("2d")!;
  g.fillStyle = "#da251d";
  g.fillRect(0, 0, 300, 200);
  g.fillStyle = "#ffff00";
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 24 : 60;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    g.lineTo(150 + Math.cos(a) * r, 100 + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  flagTex = new THREE.CanvasTexture(c);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  return flagTex;
}

/** On an island: a flagpole on its top flying the Vietnamese flag, a big banner with its name facing the shore. */
function IslandMarks({ name, s }: { name: string; s: number }) {
  const flag = useRef<THREE.Group>(null);
  useFrame((st) => {
    if (flag.current) flag.current.rotation.y = Math.sin(st.clock.elapsedTime * 1.8) * 0.18;
  });
  const top = s * 0.6;
  const lines = useMemo(() => [name, "VIỆT NAM"], [name]);
  return (
    <group>
      <mesh position={[0, top + 4, 0]}>
        <cylinderGeometry args={[0.12, 0.15, 8, 8]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.5} />
      </mesh>
      {/* the flag: hung from the pole's top, its near edge on the pole (it swings about it) */}
      <group ref={flag} position={[0, top + 7, 0]}>
        <mesh position={[2.3, 0, 0]}>
          <planeGeometry args={[4.5, 3]} />
          <meshBasicMaterial map={vnFlag()} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      {/* the banner, on two posts on the shore side (south: +z), facing the land */}
      <group position={[0, 0, s * 0.62]}>
        {[-4.5, 4.5].map((x) => (
          <mesh key={x} position={[x, 2.8, -0.1]}>
            <boxGeometry args={[0.3, 5.6, 0.3]} />
            <meshStandardMaterial color="#5b3a24" />
          </mesh>
        ))}
        <group position={[0, 4, 0.05]}>
          <Sign lines={lines} height={3.6} bg="#da251d" fg="#ffff00" />
        </group>
      </group>
    </group>
  );
}

/** Low rolling hills at the mountains' feet (west and south): the grass rising gently before the peaks. */
const FOOTHILLS = (() => {
  const r = rng(91);
  const out: { x: number; z: number; w: number; h: number; d: number }[] = [];
  for (let z = OUT.north + 10; z < OUT.south + 160; z += 14 + r() * 8)
    out.push({ x: OUT.west - 26 - r() * 18, z, w: 14 + r() * 12, h: 3 + r() * 5, d: 14 + r() * 10 });
  for (let x = OUT.west - 30; x < OUT.east - 14; x += 14 + r() * 8)
    out.push({ x, z: OUT.south + 26 + r() * 18, w: 14 + r() * 10, h: 3 + r() * 5, d: 14 + r() * 12 });
  return out;
})();

/**
 * The map's edges: to the north and east a sandy beach and the sea out to the sky (islands, sailing boats bobbing), to the
 * west and south mountains, rows of them, the tall ones white at the top. Only to look at: the map stops at the ring road.
 */
export function Edges() {
  const peaks = useRef<THREE.InstancedMesh>(null);
  const snow = useRef<THREE.InstancedMesh>(null);
  const tall = useMemo(() => PEAKS.filter((p) => p.h > 62), []);
  const hills = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    PEAKS.forEach((p, i) => {
      m.makeScale(p.w, p.h, p.w).setPosition(p.x, p.h / 2, p.z);
      peaks.current!.setMatrixAt(i, m);
      peaks.current!.setColorAt(i, c.set(p.colour));
    });
    tall.forEach((p, i) => {
      // (the top fifth of the cone, a touch wider so it sits on it)
      const k = 0.22;
      m.makeScale(p.w * k * 1.04, p.h * k, p.w * k * 1.04).setPosition(p.x, p.h * (1 - k / 2), p.z);
      snow.current!.setMatrixAt(i, m);
    });
    peaks.current!.instanceMatrix.needsUpdate = true;
    if (peaks.current!.instanceColor) peaks.current!.instanceColor.needsUpdate = true;
    snow.current!.instanceMatrix.needsUpdate = true;
    FOOTHILLS.forEach((h, i) => {
      // (half buried: only the top shows, a low mound)
      m.makeScale(h.w, h.h, h.d).setPosition(h.x, 0, h.z);
      hills.current!.setMatrixAt(i, m);
      hills.current!.setColorAt(i, c.set(i % 3 ? "#5a8a3b" : "#4f7f34"));
    });
    hills.current!.instanceMatrix.needsUpdate = true;
    if (hills.current!.instanceColor) hills.current!.instanceColor.needsUpdate = true;
  }, [tall]);
  const sea = useRef<THREE.MeshStandardMaterial>(null);
  const boats = useRef<(THREE.Group | null)[]>([]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    // (darker than the lake: deep water)
    if (sea.current) sea.current.color.setHSL(0.6, 0.72, 0.22 + Math.sin(t * 0.6) * 0.012);
    boats.current.forEach((b, k) => {
      if (!b) return;
      b.position.y = 0.3 + Math.sin(t * 1.2 + k) * 0.25;
      b.rotation.z = Math.sin(t * 0.9 + k) * 0.08;
    });
  });
  // the coast: one stretch of sand along the north and east sides, its corner rounded, its waterline wavy; the sea beyond
  // it, all one; a line of surf along the waterline. (Both run on far past the map, along the mountains.)
  const coast = useMemo(() => {
    const beach = 9;
    const R = 14;
    const far = 900;
    const xW = OUT.west - 220;
    const zS = OUT.south + 220;
    const nS = OUT.north - beach; // the waterline's line along the north (z)
    const eS = OUT.east + beach; // … along the east (x)
    const wave = (t: number) => 1.4 * Math.sin(t * 0.11) + 0.8 * Math.sin(t * 0.037 + 1.3);
    // the waterline, from the far west round the corner to the far south
    const line: Pt[] = [];
    for (let x = xW; x < eS - R; x += 2.5) line.push({ x, z: nS - wave(x) });
    for (let k = 0; k <= 12; k++) {
      const a = -Math.PI / 2 + (k / 12) * (Math.PI / 2);
      const w = wave(eS - R + k);
      line.push({ x: eS - R + Math.cos(a) * (R + w), z: nS + R + Math.sin(a) * (R + w) });
    }
    for (let z = nS + R + 2.5; z <= zS; z += 2.5) line.push({ x: eS + wave(z), z });
    const toShape = (pts: Pt[]) => {
      const sh = new THREE.Shape();
      pts.forEach((p, i) => (i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)));
      return sh;
    };
    // the sand: from the road's edge out to the waterline
    const sand = toShape([{ x: xW, z: OUT.north }, { x: OUT.east, z: OUT.north }, { x: OUT.east, z: zS }, ...[...line].reverse()]);
    // the sea: from the waterline out to the horizon
    const sea = toShape([...line, { x: OUT.east + far, z: zS }, { x: OUT.east + far, z: OUT.north - far }, { x: xW, z: OUT.north - far }]);
    // the surf: a narrow band on the waterline
    const inner: Pt[] = [];
    const outer: Pt[] = [];
    line.forEach((p, i) => {
      const q = line[Math.min(i + 1, line.length - 1)];
      const o = line[Math.max(i - 1, 0)];
      const dx = q.x - o.x;
      const dz = q.z - o.z;
      const d = Math.hypot(dx, dz) || 1;
      // (its normal, towards the sea: to the right of the way the line runs)
      const nx = -dz / d;
      const nz = dx / d;
      inner.push({ x: p.x - nx * 0.4, z: p.z - nz * 0.4 });
      outer.push({ x: p.x + nx * 0.9, z: p.z + nz * 0.9 });
    });
    const surf = new THREE.BufferGeometry();
    const pos: number[] = [];
    for (let i = 0; i + 1 < line.length; i++) {
      const a = inner[i];
      const b = outer[i];
      const c = inner[i + 1];
      const d = outer[i + 1];
      pos.push(a.x, 0.04, a.z, b.x, 0.04, b.z, c.x, 0.04, c.z, b.x, 0.04, b.z, d.x, 0.04, d.z, c.x, 0.04, c.z);
    }
    surf.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    surf.computeVertexNormals();
    return { sand: new THREE.ShapeGeometry(sand), sea: new THREE.ShapeGeometry(sea), surf };
  }, []);
  const islands = ISLANDS;
  const sails = [
    { x: 20, z: OUT.north - 45, rot: 0.3 },
    { x: -150, z: OUT.north - 70, rot: -0.5 },
    { x: OUT.east + 60, z: 10, rot: 1.4 },
  ];
  return (
    <group>
      {/* the coast: the sand, the sea (darker than the lake), the surf */}
      <mesh geometry={coast.sand} rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
        <meshStandardMaterial color="#e9d8a6" />
      </mesh>
      <mesh geometry={coast.sea} rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
        <meshStandardMaterial ref={sea} color="#0f4c81" roughness={0.15} metalness={0.15} />
      </mesh>
      <mesh geometry={coast.surf}>
        <meshStandardMaterial color="#f1f5f9" side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>
      {islands.map((i, k) => (
        <group key={k} position={[i.x, 0, i.z]}>
          <mesh position={[0, i.s * 0.3, 0]} scale={[i.s, i.s * 0.6, i.s * 0.8]}>
            <coneGeometry args={[1, 1, 7]} />
            <meshStandardMaterial color="#4d7c3a" flatShading />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2} scale={[i.s * 1.15, i.s * 0.95, 1]}>
            <circleGeometry args={[1, 16]} />
            <meshStandardMaterial color="#e9d8a6" />
          </mesh>
          {i.name && <IslandMarks name={i.name} s={i.s} />}
        </group>
      ))}
      {sails.map((b, k) => (
        <group
          key={k}
          position={[b.x, 0.3, b.z]}
          rotation-y={b.rot}
          userData={{ noMerge: true }}
          ref={(g) => {
            boats.current[k] = g;
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[1.6, 0.7, 4.4]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 4.2, 6]} />
            <meshStandardMaterial color="#5b3a24" />
          </mesh>
          <mesh position={[0, 2.6, 0.9]} rotation-y={Math.PI / 2}>
            <planeGeometry args={[1.8, 3.4]} />
            <meshStandardMaterial color={["#ef4444", "#f8fafc", "#facc15"][k]} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {/* the foothills, then the mountains */}
      <instancedMesh frustumCulled={false} ref={hills} args={[undefined, undefined, FOOTHILLS.length]} receiveShadow>
        {/* (the lighter look: fewer facets, far off and flat-shaded anyway) */}
        <sphereGeometry args={Q.high ? [1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2] : [1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={peaks} args={[undefined, undefined, PEAKS.length]}>
        <coneGeometry args={[0.5, 1, 7]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={snow} args={[undefined, undefined, tall.length]}>
        <coneGeometry args={[0.5, 1, 7]} />
        <meshStandardMaterial color="#f8fafc" flatShading />
      </instancedMesh>
    </group>
  );
}

/* ----------------------------------------------------------------------- the campsites ----------------------------------------------------------------------- */

/** A tent: an A-frame (a triangle drawn out into a prism), its door a dark triangle at the front, guy ropes' pegs. */
function Tent({
  s,
  colour,
  door,
}: {
  s: number;
  colour: string;
  /** the doorway: dark by day, a lantern's glow inside by night */ door: THREE.Material;
}) {
  const geo = useMemo(() => {
    const w = 3 * s;
    const h = 2 * s;
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0);
    sh.lineTo(w / 2, 0);
    sh.lineTo(0, h);
    sh.lineTo(-w / 2, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 3.4 * s, bevelEnabled: false });
    g.translate(0, 0, -1.7 * s);
    return { g, w, h };
  }, [s]);
  return (
    <group>
      <mesh geometry={geo.g} castShadow receiveShadow>
        <meshStandardMaterial color={colour} flatShading />
      </mesh>
      {/* the door (the front: +z) */}
      <mesh position={[0, 0, 1.7 * s + 0.01]} material={door}>
        <shapeGeometry
          args={[
            (() => {
              const d = new THREE.Shape();
              d.moveTo(-geo.w * 0.22, 0);
              d.lineTo(geo.w * 0.22, 0);
              d.lineTo(0, geo.h * 0.62);
              d.lineTo(-geo.w * 0.22, 0);
              return d;
            })(),
          ]}
        />
      </mesh>
      {/* the ridge pole's ends, sticking out */}
      {[-1, 1].map((e) => (
        <mesh key={e} position={[0, geo.h + 0.1, e * (1.7 * s + 0.15)]}>
          <cylinderGeometry args={[0.04, 0.04, 0.4, 6]} />
          <meshStandardMaterial color="#78716c" />
        </mesh>
      ))}
    </group>
  );
}

/** A campfire: a ring of stones, crossed logs, flickering flames, a spit turning meat (skewered chunks) or a chicken over it. */
function Campfire({ food, phase }: { food: "meat" | "chicken"; phase: number }) {
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const spit = useRef<THREE.Group>(null);
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime + phase;
    flames.current.forEach((f, k) => {
      if (!f) return;
      f.scale.y = 1 + Math.sin(t * (9 + k * 2.3)) * 0.25 + Math.sin(t * 5.1 + k) * 0.12;
      f.scale.x = f.scale.z = 1 + Math.sin(t * 7 + k * 1.7) * 0.08;
    });
    if (spit.current) spit.current.rotation.x += dt * 0.8;
  });
  return (
    <group>
      {[...Array(9).keys()].map((k) => {
        const a = (k / 9) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.75, 0.12, Math.sin(a) * 0.75]} scale={[0.22, 0.16, 0.2]} rotation-y={a}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#78716c" flatShading />
          </mesh>
        );
      })}
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[0, 0.15, 0]} rotation-y={(k * Math.PI) / 3} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.08, 1.1, 6]} />
          <meshStandardMaterial color="#5b3a24" />
        </mesh>
      ))}
      {/* the flames: an orange cone, a yellow one in it, a small red one */}
      {[
        ["#f97316", 0.38, 0.9, 0],
        ["#facc15", 0.24, 0.65, 0.05],
        ["#ef4444", 0.18, 0.5, -0.12],
      ].map(([c, r, h, dx], k) => (
        <mesh
          key={k}
          ref={(m) => {
            flames.current[k] = m;
          }}
          position={[dx as number, 0.2 + (h as number) / 2, 0]}
        >
          <coneGeometry args={[r as number, h as number, 8]} />
          <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={1.6} transparent opacity={0.9} />
        </mesh>
      ))}
      {/* the spit: two forked stakes, a rod turning over the fire with the food on it */}
      {[-1, 1].map((e) => (
        <mesh key={e} position={[e * 0.95, 0.55, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.1, 6]} />
          <meshStandardMaterial color="#5b3a24" />
        </mesh>
      ))}
      <group ref={spit} position={[0, 1.05, 0]} rotation-z={Math.PI / 2}>
        <mesh>
          <cylinderGeometry args={[0.025, 0.025, 2.1, 6]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.6} />
        </mesh>
        {food === "chicken" ? (
          <group>
            <mesh scale={[0.75, 1.1, 0.75]} castShadow>
              <sphereGeometry args={[0.22, 14, 10]} />
              <meshStandardMaterial color="#b45309" roughness={0.6} />
            </mesh>
            {[-1, 1].map((e) => (
              <mesh key={e} position={[e * 0.14, 0.2, 0.08]} rotation-z={e * 0.5} castShadow>
                <capsuleGeometry args={[0.06, 0.16, 4, 8]} />
                <meshStandardMaterial color="#92400e" />
              </mesh>
            ))}
          </group>
        ) : (
          [-0.3, -0.1, 0.1, 0.3].map((y, k) => (
            <mesh key={y} position={[0, y, 0]} rotation-y={k} castShadow>
              <boxGeometry args={[0.2, 0.15, 0.2]} />
              <meshStandardMaterial color={k % 2 ? "#7c2d12" : "#9a3412"} roughness={0.7} />
            </mesh>
          ))
        )}
      </group>
    </group>
  );
}

/** A fire extinguisher: a red cylinder, a black valve and hose. */
function Extinguisher() {
  return (
    <group>
      <mesh position={[0, 0.32, 0]} castShadow>
        <capsuleGeometry args={[0.12, 0.42, 4, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 0.1, 8]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0.08, 0.66, 0]} rotation-z={-0.9}>
        <boxGeometry args={[0.18, 0.03, 0.05]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[-0.1, 0.45, 0]} rotation-z={0.15}>
        <cylinderGeometry args={[0.02, 0.02, 0.4, 6]} />
        <meshStandardMaterial color="#111" />
      </mesh>
    </group>
  );
}

/** The campsites in the forest (tent, fire roasting something, an extinguisher by it, logs to sit on), and the fire-danger signs. */
export function Camps({ sky, player }: { sky: MutableRefObject<Sky>; player: MutableRefObject<THREE.Vector3> }) {
  const signLines = useMemo(() => ["⚠️ CHÁY RỪNG", "LÀ THẢM HỌA"], []);
  // their light at night: each fire a flickering warm pool round it (and one real light, at the fire nearest the player),
  // each tent a lantern's glow in its doorway spilling out in front
  const glowTex = useMemo(glowTexture, []);
  const door = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1c1917", emissive: "#ffb347", emissiveIntensity: 0 }), []);
  const firePool = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: "#ff9a3d",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [glowTex],
  );
  const doorPool = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: "#ffcf87",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [glowTex],
  );
  const fireLight = useRef<THREE.PointLight>(null);
  useFrame((st) => {
    const n = sky.current.night;
    const t = st.clock.elapsedTime;
    const flicker = 0.85 + Math.sin(t * 11) * 0.06 + Math.sin(t * 17.3) * 0.05 + Math.sin(t * 5.1) * 0.04;
    firePool.opacity = (0.08 + n * 0.55) * flicker;
    door.emissiveIntensity = n * 1.4;
    doorPool.opacity = n * 0.35;
    const L = fireLight.current;
    if (L) {
      const p = player.current;
      let best = CAMPS[0];
      let bd = Infinity;
      for (const c of CAMPS) {
        const f = fireOf(c);
        const d = (f.x - p.x) ** 2 + (f.z - p.z) ** 2;
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      const f = fireOf(best);
      L.position.set(f.x, 1.4, f.z);
      L.intensity = (4 + n * 40) * flicker;
    }
  });
  return (
    <group>
      {CAMPS.map((c, i) => {
        const f = fireOf(c);
        return (
          <group key={i}>
            <group position={[c.x, 0, c.z]} rotation-y={c.rot}>
              <Tent s={c.s} colour={c.colour} door={door} />
              <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 1.7 * c.s + 1.6 * c.s]} material={doorPool}>
                <circleGeometry args={[2.2 * c.s, 24]} />
              </mesh>
            </group>
            <group position={[f.x, 0, f.z]}>
              <Campfire food={c.food} phase={i * 1.7} />
              <mesh rotation-x={-Math.PI / 2} position={[0, 0.07, 0]} material={firePool}>
                <circleGeometry args={[7.5, 32]} />
              </mesh>
              {/* the extinguisher, a step to the side of the fire */}
              <group position={[Math.cos(c.rot) * 1.6, 0, -Math.sin(c.rot) * 1.6]}>
                <Extinguisher />
              </group>
              {/* logs to sit on, either side of the fire */}
              {[-1, 1].map((e) => (
                <mesh
                  key={e}
                  position={[Math.cos(c.rot + Math.PI / 2) * LOG_OUT * e, 0.22, -Math.sin(c.rot + Math.PI / 2) * LOG_OUT * e]}
                  rotation-y={c.rot}
                  rotation-z={Math.PI / 2}
                  castShadow
                >
                  <cylinderGeometry args={[0.22, 0.24, 1.4, 8]} />
                  <meshStandardMaterial color="#6b4423" />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}
      {FIRE_SIGNS.map((g, i) => (
        <group key={i} position={[g.x, 0, g.z]} rotation-y={g.rot}>
          {[-0.8, 0.8].map((x) => (
            <mesh key={x} position={[x, 0.9, -0.05]} castShadow>
              <boxGeometry args={[0.12, 1.8, 0.12]} />
              <meshStandardMaterial color="#5b3a24" />
            </mesh>
          ))}
          {/* (both sides: the back behind the posts, which stand 5 cm back and 12 cm thick) */}
          <group position={[0, 1.75, -0.06]}>
            <Sign2 lines={signLines} height={1.05} gap={0.16} bg="#b91c1c" fg="#ffffff" />
          </group>
        </group>
      ))}
      <pointLight ref={fireLight} color="#ff9a3d" intensity={0} distance={22} decay={1.4} />
    </group>
  );
}

/* ----------------------------------------------------------------------- the funfair ----------------------------------------------------------------------- */

/** The Ferris wheel: two A-frame legs, a rim and spokes turning slowly, gondolas that hang level as it turns. */
function FerrisWheel() {
  const { x, z, r } = FAIR.wheel;
  const wheel = useRef<THREE.Group>(null);
  const cars = useRef<(THREE.Group | null)[]>([]);
  const n = WHEEL_N;
  useFrame(() => {
    if (!wheel.current) return;
    // (by the funfair's clock: where it is on everyone's screen, and where its riders are)
    wheel.current.rotation.z = WHEEL_TURN(fairT());
    // (each gondola turned back as much: it stays upright)
    for (const c of cars.current) if (c) c.rotation.z = -wheel.current.rotation.z;
  });
  const hub = WHEEL_HUB;
  const colours = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"];
  // bulbs all round both rims, just outside them
  const rimBulbs = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const k = Math.round((Math.PI * 2 * r) / 0.7);
    for (const zz of [-0.9, 0.9])
      for (let i = 0; i < k; i++)
        out.push(new THREE.Vector3(Math.cos((i / k) * Math.PI * 2) * (r + 0.25), Math.sin((i / k) * Math.PI * 2) * (r + 0.25), zz));
    return out;
  }, [r]);
  // (merged: its legs as one; the wheel's rims, spokes and hub as one, turning; each gondola on its own, kept upright)
  return (
    <Still>
      <group position={[x, 0, z]}>
        {[-1.6, 1.6].map((zz) =>
          [-1, 1].map((sx) => (
            <mesh key={`${zz}${sx}`} position={[sx * 2.6, hub / 2, zz]} rotation-z={sx * -0.18} castShadow>
              <boxGeometry args={[0.45, hub + 0.6, 0.45]} />
              <meshStandardMaterial color="#e5e7eb" metalness={0.5} roughness={0.4} />
            </mesh>
          )),
        )}
        <group ref={wheel} position={[0, hub, 0]} userData={{ noMerge: true }}>
          <Still>
            <TwinkleBulbs points={rimBulbs} size={0.12} />
            {[-0.9, 0.9].map((zz) => (
              <mesh key={zz} position={[0, 0, zz]}>
                <torusGeometry args={[r, 0.18, 8, 48]} />
                <meshStandardMaterial color="#e11d48" metalness={0.3} roughness={0.5} />
              </mesh>
            ))}
            {[...Array(n).keys()].map((k) => (
              <mesh key={k} rotation-z={(k / n) * Math.PI * 2}>
                <boxGeometry args={[r * 2, 0.12, 0.12]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
            ))}
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.6, 0.6, 2.2, 16]} />
              <meshStandardMaterial color="#374151" />
            </mesh>
            {[...Array(n).keys()].map((k) => {
              const a = (k / n) * Math.PI * 2;
              return (
                <group key={k} position={[Math.cos(a) * r, Math.sin(a) * r, 0]}>
                  <group
                    ref={(g) => {
                      cars.current[k] = g;
                    }}
                    userData={{ noMerge: true }}
                  >
                    <mesh position={[0, -1, 0]} castShadow>
                      <boxGeometry args={[1.4, 1.2, 1.5]} />
                      <meshStandardMaterial color={colours[k % colours.length]} />
                    </mesh>
                    <mesh position={[0, -0.25, 0]}>
                      <boxGeometry args={[1.5, 0.12, 1.6]} />
                      <meshStandardMaterial color="#f8fafc" />
                    </mesh>
                  </group>
                </group>
              );
            })}
          </Still>
        </group>
      </group>
    </Still>
  );
}

/** The carousel: a turning platform, poles with horses going up and down, a striped cone roof. */
function Carousel() {
  const { x, z, r } = FAIR.carousel;
  const spin = useRef<THREE.Group>(null);
  const horses = useRef<(THREE.Group | null)[]>([]);
  const n = HORSE_N;
  useFrame(() => {
    const t = fairT();
    if (spin.current) spin.current.rotation.y = CAROUSEL_TURN(t);
    horses.current.forEach((h, k) => {
      if (h) h.position.y = HORSE_Y(t, k);
    });
  });
  const roof = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 16;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? "#ef4444" : "#f8fafc";
      g.fillRect(i * 16, 0, 16, 16);
    }
    return new THREE.CanvasTexture(c);
  }, []);
  // (merged: its platform; the turning part's poles and roof as one; each horse on its own, going up and down)
  return (
    <Still>
      <group position={[x, 0, z]}>
        <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[r, r + 0.2, 0.5, 32]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <group ref={spin} userData={{ noMerge: true }}>
          <Still>
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.5, 0.5, 4, 12]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.4} />
            </mesh>
            {[...Array(n).keys()].map((k) => {
              const a = (k / n) * Math.PI * 2;
              return (
                <group key={k} position={[Math.cos(a) * (r - 1.2), 0, Math.sin(a) * (r - 1.2)]} rotation-y={-a}>
                  <mesh position={[0, 2.2, 0]}>
                    <cylinderGeometry args={[0.05, 0.05, 3.6, 6]} />
                    <meshStandardMaterial color="#e5e7eb" metalness={0.6} />
                  </mesh>
                  <group
                    ref={(g) => {
                      horses.current[k] = g;
                    }}
                    userData={{ noMerge: true }}
                  >
                    <mesh castShadow>
                      <boxGeometry args={[0.35, 0.5, 1.1]} />
                      <meshStandardMaterial color={k % 2 ? "#f8fafc" : "#92400e"} />
                    </mesh>
                    <mesh position={[0, 0.35, 0.5]} castShadow>
                      <boxGeometry args={[0.25, 0.45, 0.3]} />
                      <meshStandardMaterial color={k % 2 ? "#f8fafc" : "#92400e"} />
                    </mesh>
                  </group>
                </group>
              );
            })}
            <mesh position={[0, 4.9, 0]} castShadow>
              <coneGeometry args={[r + 0.6, 2, 16, 1]} />
              <meshStandardMaterial map={roof} />
            </mesh>
          </Still>
        </group>
      </group>
    </Still>
  );
}

/** The roller coaster: its rail on stilts, rising and falling round its loop, a train of three cars running round it. */
function Coaster() {
  const curve = coasterCurve();
  const rail = useMemo(() => new THREE.TubeGeometry(curve, 320, 0.28, 8, true), [curve]);
  // bulbs along the rail, either side of it, about every 1.5 m
  const railBulbs = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const k = Math.round(curve.getLength() / 1.5);
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < k; i++) {
      const p = curve.getPointAt(i / k);
      const side = new THREE.Vector3()
        .crossVectors(curve.getTangentAt(i / k), up)
        .normalize()
        .multiplyScalar(0.42);
      out.push(
        p
          .clone()
          .add(side)
          .setY(p.y + 0.05),
        p
          .clone()
          .sub(side)
          .setY(p.y + 0.05),
      );
    }
    return out;
  }, [curve]);
  const train = useRef<(THREE.Group | null)[]>([]);
  const q = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    train.current.forEach((g, k) => {
      if (!g) return;
      const u = COASTER_AT(k);
      const p = curve.getPointAt(u);
      g.position.copy(p).y += 0.45;
      q.copy(curve.getPointAt((u + 0.002) % 1));
      q.y += 0.45;
      g.lookAt(q);
    });
  });
  // (merged: the rail and its stilts; the train's cars on their own)
  return (
    <Still>
      <group>
        <mesh geometry={rail} castShadow>
          <meshStandardMaterial color="#7c3aed" metalness={0.3} roughness={0.5} />
        </mesh>
        <TwinkleBulbs points={railBulbs} size={0.11} speed={5} />
        {COASTER.filter((_, i) => i % 8 === 0).map((p, i) => (
          <mesh key={i} position={[p.x, p.y / 2, p.z]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, p.y, 6]} />
            <meshStandardMaterial color="#d1d5db" />
          </mesh>
        ))}
        {[0, 1, 2].map((k) => (
          <group
            key={k}
            ref={(g) => {
              train.current[k] = g;
            }}
            userData={{ noMerge: true }}
          >
            <mesh castShadow>
              <boxGeometry args={[1.3, 0.7, 1.8]} />
              <meshStandardMaterial color={["#ef4444", "#facc15", "#22c55e"][k]} />
            </mesh>
          </group>
        ))}
      </group>
    </Still>
  );
}

/** A food stall: a booth, a striped awning, a sign. */
function Stall({ x, z, colour, name }: { x: number; z: number; colour: string; name: string }) {
  const lines = useMemo(() => [name], [name]);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, 2.2, 3]} />
        <meshStandardMaterial color="#fef3c7" />
      </mesh>
      <mesh position={[0, 2.5, 0.6]} rotation-x={0.25} castShadow>
        <boxGeometry args={[4.4, 0.12, 2.4]} />
        <meshStandardMaterial color={colour} />
      </mesh>
      <group position={[0, 3.25, 1.55]}>
        <Sign lines={lines} height={0.5} bg={colour} fg="#ffffff" />
      </group>
    </group>
  );
}

/** The swing ride: a tower with a spinning top, chairs on chains flung out wider the faster it goes. */
function SwingRide() {
  const { x, z, r } = FAIR.swing;
  const top = useRef<THREE.Group>(null);
  const chains = useRef<(THREE.Group | null)[]>([]);
  const n = SWING_N;
  useFrame(() => {
    // (it spins up and slows down, over and over: the chairs swing out with it)
    const t = fairT();
    if (top.current) top.current.rotation.y = SWING_TURN(t);
    const chain = SWING_CHAIN(t);
    for (const c of chains.current) if (c) c.rotation.z = chain;
  });
  // (merged: its tower; the spinning top and its swinging chairs on their own)
  return (
    <Still>
      <group position={[x, 0, z]}>
        <mesh position={[0, 4, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.7, 8, 12]} />
          <meshStandardMaterial color="#0ea5e9" />
        </mesh>
        <group ref={top} position={[0, 8, 0]} userData={{ noMerge: true }}>
          <mesh castShadow>
            <coneGeometry args={[r * 0.75, 1.4, 16]} />
            <meshStandardMaterial color="#f472b6" />
          </mesh>
          {[...Array(n).keys()].map((k) => {
            const a = (k / n) * Math.PI * 2;
            return (
              <group key={k} rotation-y={-a}>
                <group position={[r * 0.7, -0.6, 0]}>
                  <group
                    ref={(g) => {
                      chains.current[k] = g;
                    }}
                  >
                    <mesh position={[0, -1.6, 0]}>
                      <cylinderGeometry args={[0.03, 0.03, 3.2, 4]} />
                      <meshStandardMaterial color="#d1d5db" />
                    </mesh>
                    <mesh position={[0, -3.3, 0]} castShadow>
                      <boxGeometry args={[0.6, 0.15, 0.6]} />
                      <meshStandardMaterial color={["#facc15", "#22c55e", "#ef4444"][k % 3]} />
                    </mesh>
                  </group>
                </group>
              </group>
            );
          })}
        </group>
      </group>
    </Still>
  );
}

/** The drop tower: a tall mast, a ring of seats hauled slowly to the top, then dropped fast, over and over. */
function DropTower() {
  const { x, z, h } = FAIR.drop;
  const ring = useRef<THREE.Group>(null);
  useFrame(() => {
    // 10 s round: 7 s up, a moment at the top, a fast fall, a bounce at the bottom
    if (ring.current) ring.current.position.y = DROP_Y(fairT());
  });
  // (merged: its mast, top and base; the seats' ring as one, going up and down)
  return (
    <Still>
      <group position={[x, 0, z]}>
        <mesh position={[0, h / 2, 0]} castShadow>
          <cylinderGeometry args={[0.9, 1.2, h, 12]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, h + 0.6, 0]} castShadow>
          <coneGeometry args={[1.3, 1.6, 12]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <group ref={ring} userData={{ noMerge: true }}>
          <Still>
            <mesh castShadow>
              <torusGeometry args={[1.8, 0.35, 8, 24]} />
              <meshStandardMaterial color="#f59e0b" />
            </mesh>
            {[...Array(DROP_N).keys()].map((k) => {
              const a = (k / DROP_N) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * 2.1, -0.5, Math.sin(a) * 2.1]} castShadow>
                  <boxGeometry args={[0.6, 0.8, 0.6]} />
                  <meshStandardMaterial color="#1d4ed8" />
                </mesh>
              );
            })}
          </Still>
        </group>
        <mesh position={[0, 0.2, 0]} receiveShadow>
          <cylinderGeometry args={[3, 3, 0.4, 24]} />
          <meshStandardMaterial color="#9ca3af" />
        </mesh>
      </group>
    </Still>
  );
}

/** The pirate ship: a boat with a mast and sail, swinging to and fro under an A-frame. */
function PirateShip() {
  const { x, z } = FAIR.ship;
  const swing = useRef<THREE.Group>(null);
  useFrame(() => {
    if (swing.current) swing.current.rotation.z = SHIP_SWING(fairT());
  });
  const pivot = SHIP_PIVOT;
  // (merged: its A-frames and axle; the swinging boat as one)
  return (
    <Still>
      <group position={[x, 0, z]}>
        {/* the A-frames, either side of the boat */}
        {[-2.4, 2.4].map((zz) =>
          [-1, 1].map((sx) => (
            <mesh key={`${zz}${sx}`} position={[sx * 2.3, pivot / 2, zz]} rotation-z={sx * -0.28} castShadow>
              <boxGeometry args={[0.35, pivot + 0.6, 0.35]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          )),
        )}
        <mesh position={[0, pivot, 0]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.2, 0.2, 5.2, 8]} />
          <meshStandardMaterial color="#374151" />
        </mesh>
        <group ref={swing} position={[0, pivot, 0]} userData={{ noMerge: true }}>
          <Still>
            {[-1, 1].map((sx) => (
              <mesh key={sx} position={[sx * 1.6, -2.8, 0]} rotation-z={sx * 0.35}>
                <boxGeometry args={[0.18, 5.6, 0.18]} />
                <meshStandardMaterial color="#9ca3af" />
              </mesh>
            ))}
            {/* the hull: a long box, its ends raised */}
            <group position={[0, -5.6, 0]}>
              <mesh castShadow>
                <boxGeometry args={[9, 1.3, 2.6]} />
                <meshStandardMaterial color="#7c2d12" />
              </mesh>
              {[-1, 1].map((sx) => (
                <mesh key={sx} position={[sx * 4.6, 0.6, 0]} rotation-z={sx * -0.6} castShadow>
                  <boxGeometry args={[1.6, 1, 2.4]} />
                  <meshStandardMaterial color="#92400e" />
                </mesh>
              ))}
              <mesh position={[0, 0.7, 0]}>
                <boxGeometry args={[8.6, 0.12, 2.2]} />
                <meshStandardMaterial color="#d6a35c" />
              </mesh>
              <mesh position={[0, 2.6, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 3.8, 6]} />
                <meshStandardMaterial color="#5b3a24" />
              </mesh>
              <mesh position={[0.9, 2.9, 0]}>
                <planeGeometry args={[1.8, 2.2]} />
                <meshStandardMaterial color="#111827" side={THREE.DoubleSide} />
              </mesh>
            </group>
          </Still>
        </group>
      </group>
    </Still>
  );
}

/** The bumper cars: a floor in a low fence, little cars wandering round it. */
function BumperCars() {
  const { x, z, w, d } = FAIR.bumper;
  const cars = useRef<(THREE.Group | null)[]>([]);
  const n = 6;
  useFrame(() => {
    const t = fairT();
    cars.current.forEach((c, k) => {
      if (!c) return;
      // (each its own lazy figure round the floor)
      const at = BUMPER_AT(t, k);
      c.position.set(at.x, 0.35, at.z);
      c.rotation.y = at.h;
    });
  });
  // (merged: its floor, fence and poles; each car on its own)
  return (
    <Still>
      <group position={[x, 0, z]}>
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[w, 0.2, d]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        {/* the fence */}
        {[
          [0, d / 2, w, 0.2],
          [0, -d / 2, w, 0.2],
          [w / 2, 0, 0.2, d],
          [-w / 2, 0, 0.2, d],
        ].map(([px, pz, sx, sz], i) => (
          <mesh key={i} position={[px, 0.6, pz]} castShadow>
            <boxGeometry args={[sx, 0.8, sz]} />
            <meshStandardMaterial color={i % 2 ? "#facc15" : "#ef4444"} />
          </mesh>
        ))}
        {/* the roof on poles */}
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[(sx * w) / 2, 2.5, (sz * d) / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 5, 8]} />
              <meshStandardMaterial color="#e5e7eb" />
            </mesh>
          )),
        )}
        {/* (its roof see-through: the cars and those on them seen from above) */}
        <mesh position={[0, 5.1, 0]}>
          <boxGeometry args={[w + 0.6, 0.25, d + 0.6]} />
          <meshStandardMaterial color="#2563eb" transparent opacity={0.3} depthWrite={false} />
        </mesh>
        {[...Array(n).keys()].map((k) => (
          <group
            key={k}
            ref={(g) => {
              cars.current[k] = g;
            }}
            userData={{ noMerge: true }}
          >
            <mesh castShadow>
              <boxGeometry args={[1.2, 0.5, 1.7]} />
              <meshStandardMaterial color={["#ef4444", "#22c55e", "#3b82f6", "#facc15", "#a855f7", "#f97316"][k]} />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <torusGeometry args={[0.95, 0.12, 6, 16]} />
              <meshStandardMaterial color="#111" />
            </mesh>
            <mesh position={[0, 0.9, -0.5]}>
              <cylinderGeometry args={[0.03, 0.03, 1.4, 4]} />
              <meshStandardMaterial color="#d1d5db" />
            </mesh>
          </group>
        ))}
      </group>
    </Still>
  );
}

/** Cobblestones, drawn once (a tile that repeats): grey-beige stones, darker joints. */
let cobbleTex: THREE.CanvasTexture | null = null;
function cobbles() {
  if (cobbleTex) return cobbleTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8a8378";
  g.fillRect(0, 0, 128, 128);
  const r = rng(5);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const ox = (y % 2) * 16;
      const shade = 168 + Math.floor(r() * 36);
      g.fillStyle = `rgb(${shade},${shade - 6},${shade - 16})`;
      g.beginPath();
      g.roundRect(x * 32 + ox - 14 + 2, y * 32 + 2, 28, 28, 7);
      g.fill();
      if (ox) {
        g.beginPath();
        g.roundRect(x * 32 + ox - 14 + 2 - 128, y * 32 + 2, 28, 28, 7);
        g.fill();
      }
    }
  cobbleTex = new THREE.CanvasTexture(c);
  cobbleTex.colorSpace = THREE.SRGBColorSpace;
  cobbleTex.wrapS = cobbleTex.wrapT = THREE.RepeatWrapping;
  return cobbleTex;
}

/** The funfair's ground laid out: the stone paths, each ride's grass plot in a low hedge (a gap where its path comes in). */
function FairGrounds() {
  // the paths: each a rounded rectangle; where two meet, the corners between them filled in round; the stones laid by
  // the ground's own metres (a shape's coordinates are its texture's), so they run on across the joins
  const paths = useMemo(() => {
    const t = cobbles().clone();
    t.needsUpdate = true;
    // (a stone about 0.6 m: the tile, four of them across, every 2.4 m)
    t.repeat.set(1 / 2.4, 1 / 2.4);
    const geos: THREE.BufferGeometry[] = [];
    for (const b of FAIR_PATHS) {
      const r = Math.min(0.9, (b.x1 - b.x0) / 2 - 0.01, (b.z1 - b.z0) / 2 - 0.01);
      const sh = new THREE.Shape();
      // (drawn in x, −z: laid flat by turning it −90° about x)
      sh.moveTo(b.x0 + r, -b.z0);
      sh.lineTo(b.x1 - r, -b.z0);
      sh.absarc(b.x1 - r, -b.z0 - r, r, Math.PI / 2, 0, true);
      sh.lineTo(b.x1, -b.z1 + r);
      sh.absarc(b.x1 - r, -b.z1 + r, r, 0, -Math.PI / 2, true);
      sh.lineTo(b.x0 + r, -b.z1);
      sh.absarc(b.x0 + r, -b.z1 + r, r, -Math.PI / 2, -Math.PI, true);
      sh.lineTo(b.x0, -b.z0 - r);
      sh.absarc(b.x0 + r, -b.z0 - r, r, Math.PI, Math.PI / 2, true);
      geos.push(new THREE.ShapeGeometry(sh, 6));
    }
    // the corners where two paths meet (both running on past it, nothing in it): a quarter-round of stone
    const inPath = (x: number, z: number) => FAIR_PATHS.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
    const R = 1.3;
    for (const h of FAIR_PATHS)
      for (const v of FAIR_PATHS) {
        if (h === v || h.x1 - h.x0 <= h.z1 - h.z0 || v.x1 - v.x0 > v.z1 - v.z0) continue;
        const x0 = Math.max(h.x0, v.x0);
        const x1 = Math.min(h.x1, v.x1);
        const z0 = Math.max(h.z0, v.z0);
        const z1 = Math.min(h.z1, v.z1);
        if (x0 >= x1 || z0 >= z1) continue;
        for (const [cx, sx] of [
          [x0, -1],
          [x1, 1],
        ] as const)
          for (const [cz, sz] of [
            [z0, -1],
            [z1, 1],
          ] as const) {
            if (!inPath(cx + sx * 0.6, cz - sz * 0.3) || !inPath(cx - sx * 0.3, cz + sz * 0.6) || inPath(cx + sx * 0.6, cz + sz * 0.6))
              continue;
            const ox = cx + sx * R;
            const oz = cz + sz * R;
            const a0 = Math.atan2(-sz, 0);
            let d = Math.atan2(0, -sx) - a0;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            const sh = new THREE.Shape();
            sh.moveTo(cx, -cz);
            for (let k = 0; k <= 8; k++) sh.lineTo(ox + Math.cos(a0 + (d * k) / 8) * R, -(oz + Math.sin(a0 + (d * k) / 8) * R));
            sh.lineTo(cx, -cz);
            geos.push(new THREE.ShapeGeometry(sh));
          }
      }
    return { t, geos };
  }, []);
  const hedges = useMemo(() => FAIR_ZONES.flatMap((z) => hedgesOf(z)), []);
  return (
    <group>
      {FAIR_ZONES.map((z, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[(z.x0 + z.x1) / 2, 0.012, (z.z0 + z.z1) / 2]} receiveShadow>
          <planeGeometry args={[z.x1 - z.x0, z.z1 - z.z0]} />
          <meshStandardMaterial color="#6aa84f" />
        </mesh>
      ))}
      {paths.geos.map((g, i) => (
        <mesh key={i} geometry={g} rotation-x={-Math.PI / 2} position={[0, 0.016, 0]} receiveShadow>
          <meshStandardMaterial map={paths.t} />
        </mesh>
      ))}
      {hedges.map((h, i) => (
        <mesh key={i} position={[(h.x0 + h.x1) / 2, 0.35, (h.z0 + h.z1) / 2]} castShadow receiveShadow>
          <boxGeometry args={[h.x1 - h.x0, 0.7, h.z1 - h.z0]} />
          <meshStandardMaterial color="#2f6b2f" flatShading />
        </mesh>
      ))}
    </group>
  );
}

/** The flower beds: a low stone kerb (round or rectangular), dark soil, clumps of flowers in many colours among leafy bushes. */
function FlowerBeds() {
  const { flowers, bushes } = useMemo(() => {
    const r = rng(73);
    const flowers: { x: number; z: number; s: number; c: string }[] = [];
    const bushes: { x: number; z: number; s: number }[] = [];
    const colours = ["#f472b6", "#facc15", "#ef4444", "#f8fafc", "#a855f7", "#fb923c"];
    for (const f of FLOWER_BEDS) {
      const n = Math.round((f.w * f.d) / 1.6);
      for (let k = 0; k < n; k++) {
        let x = (r() - 0.5) * (f.w - 1);
        let z = (r() - 0.5) * (f.d - 1);
        if (f.round && Math.hypot(x / (f.w / 2 - 0.5), z / (f.d / 2 - 0.5)) > 1) {
          x *= 0.6;
          z *= 0.6;
        }
        if (k % 4 === 0) bushes.push({ x: f.x + x, z: f.z + z, s: 0.35 + r() * 0.25 });
        else flowers.push({ x: f.x + x, z: f.z + z, s: 0.12 + r() * 0.08, c: colours[Math.floor(r() * colours.length)] });
      }
    }
    return { flowers, bushes };
  }, []);
  const fRef = useRef<THREE.InstancedMesh>(null);
  const bRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    flowers.forEach((f, i) => {
      m.makeScale(f.s, f.s, f.s).setPosition(f.x, 0.55, f.z);
      fRef.current!.setMatrixAt(i, m);
      fRef.current!.setColorAt(i, c.set(f.c));
    });
    bushes.forEach((b, i) => {
      m.makeScale(b.s, b.s * 0.8, b.s).setPosition(b.x, 0.45, b.z);
      bRef.current!.setMatrixAt(i, m);
    });
    fRef.current!.instanceMatrix.needsUpdate = true;
    if (fRef.current!.instanceColor) fRef.current!.instanceColor.needsUpdate = true;
    bRef.current!.instanceMatrix.needsUpdate = true;
  }, [flowers, bushes]);
  return (
    <group>
      {FLOWER_BEDS.map((f, i) => (
        <group key={i} position={[f.x, 0, f.z]}>
          {f.round ? (
            <>
              <mesh position={[0, 0.2, 0]} scale={[f.w / 2, 1, f.d / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[1, 1, 0.4, 28]} />
                <meshStandardMaterial color="#b8b2a7" />
              </mesh>
              <mesh position={[0, 0.41, 0]} scale={[f.w / 2 - 0.25, 1, f.d / 2 - 0.25]}>
                <cylinderGeometry args={[1, 1, 0.02, 28]} />
                <meshStandardMaterial color="#5b3a24" />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
                <boxGeometry args={[f.w, 0.4, f.d]} />
                <meshStandardMaterial color="#b8b2a7" />
              </mesh>
              <mesh position={[0, 0.41, 0]}>
                <boxGeometry args={[f.w - 0.5, 0.02, f.d - 0.5]} />
                <meshStandardMaterial color="#5b3a24" />
              </mesh>
            </>
          )}
        </group>
      ))}
      <instancedMesh frustumCulled={false} ref={bRef} args={[undefined, undefined, bushes.length]} castShadow>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#3f7d2c" flatShading />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={fRef} args={[undefined, undefined, flowers.length]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </instancedMesh>
    </group>
  );
}

/** The knee-high fence along both sides of the funfair's paths: white posts and a rail, open where paths meet, at the rides' gates and the funfair's gate. */
function PathFences() {
  const { posts, rails } = useMemo(() => {
    // (another path than its own, a ride's plot)
    const inside = (x: number, z: number, m: number, self: Box) =>
      FAIR_PATHS.some((p) => p !== self && x > p.x0 - m && x < p.x1 + m && z > p.z0 - m && z < p.z1 + m) ||
      FAIR_ZONES.some((zn) => x > zn.x0 - 0.3 && x < zn.x1 + 0.3 && z > zn.z0 - 0.3 && z < zn.z1 + 0.3);
    const posts: Pt[] = [];
    const rails: { x: number; z: number; len: number; rot: number }[] = [];
    for (const p of FAIR_PATHS) {
      const along = p.x1 - p.x0 > p.z1 - p.z0;
      const [a, b] = along ? [p.x0, p.x1] : [p.z0, p.z1];
      for (const side of along ? [p.z0 - 0.3, p.z1 + 0.3] : [p.x0 - 0.3, p.x1 + 0.3]) {
        let run: Pt[] = [];
        const flush = () => {
          if (run.length > 1) {
            for (let k = 0; k < run.length; k += 4) posts.push(run[k]);
            posts.push(run[run.length - 1]);
            const s0 = run[0];
            const s1 = run[run.length - 1];
            rails.push({
              x: (s0.x + s1.x) / 2,
              z: (s0.z + s1.z) / 2,
              len: Math.hypot(s1.x - s0.x, s1.z - s0.z),
              rot: along ? Math.PI / 2 : 0,
            });
          }
          run = [];
        };
        for (let t = a + 0.6; t <= b - 0.6; t += 0.5) {
          const [x, z] = along ? [t, side] : [side, t];
          // (not across another path, a ride's plot, or the funfair's gateway)
          const open = inside(x, z, 0.5, p) || (Math.abs(x - FAIR.gate.x) < 7 && z > FUNFAIR.z1 - 4);
          if (open) flush();
          else run.push({ x, z });
        }
        flush();
      }
    }
    return { posts, rails };
  }, []);
  const pRef = useRef<THREE.InstancedMesh>(null);
  const rRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    posts.forEach((p, i) => {
      m.makeTranslation(p.x, 0.25, p.z);
      pRef.current!.setMatrixAt(i, m);
    });
    rails.forEach((r, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.rot);
      m.compose(new THREE.Vector3(r.x, 0.42, r.z), q, new THREE.Vector3(1, 1, r.len));
      rRef.current!.setMatrixAt(i, m);
    });
    pRef.current!.instanceMatrix.needsUpdate = true;
    rRef.current!.instanceMatrix.needsUpdate = true;
  }, [posts, rails]);
  return (
    <>
      <instancedMesh frustumCulled={false} ref={pRef} args={[undefined, undefined, posts.length]} castShadow>
        <boxGeometry args={[0.1, 0.5, 0.1]} />
        <meshStandardMaterial color="#f8fafc" />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={rRef} args={[undefined, undefined, rails.length]} castShadow>
        <boxGeometry args={[0.06, 0.07, 1]} />
        <meshStandardMaterial color="#f8fafc" />
      </instancedMesh>
    </>
  );
}

/** The funfair's wall, waist high: cream with a red coping. */
function FairWall() {
  return (
    <>
      {FAIR_WALLS.map((b, i) => (
        <group key={i} position={[(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2]}>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.x1 - b.x0, 1, b.z1 - b.z0]} />
            <meshStandardMaterial color="#fef3c7" />
          </mesh>
          <mesh position={[0, 1.04, 0]}>
            <boxGeometry args={[b.x1 - b.x0 + 0.1, 0.1, b.z1 - b.z0 + 0.12]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** The mascot by the gate: someone in a teddy bear suit (a round brown body, a big head with round ears), waving. */
function Mascot() {
  const { x, z } = FAIR.mascot;
  const arm = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    if (arm.current) arm.current.rotation.z = 2.4 + Math.sin(t * 5) * 0.35;
    if (body.current) body.current.rotation.z = Math.sin(t * 1.5) * 0.06;
  });
  const fur = "#9a6532";
  const pale = "#f3d9b1";
  return (
    <group position={[x, 0, z]}>
      <group ref={body}>
        {/* legs, feet */}
        {[-0.28, 0.28].map((lx) => (
          <mesh key={lx} position={[lx, 0.35, 0]} castShadow>
            <capsuleGeometry args={[0.2, 0.3, 6, 12]} />
            <meshStandardMaterial color={fur} roughness={1} />
          </mesh>
        ))}
        {/* the round body, the pale belly */}
        <mesh position={[0, 1.05, 0]} scale={[1, 1.1, 0.9]} castShadow>
          <sphereGeometry args={[0.55, 20, 16]} />
          <meshStandardMaterial color={fur} roughness={1} />
        </mesh>
        <mesh position={[0, 1, 0.36]} scale={[1, 1.2, 0.5]}>
          <sphereGeometry args={[0.36, 16, 12]} />
          <meshStandardMaterial color={pale} roughness={1} />
        </mesh>
        {/* the big head: ears, muzzle, nose, eyes, a red bow */}
        <group position={[0, 1.95, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.48, 20, 16]} />
            <meshStandardMaterial color={fur} roughness={1} />
          </mesh>
          {[-1, 1].map((sx) => (
            <group key={sx} position={[sx * 0.36, 0.38, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.17, 14, 10]} />
                <meshStandardMaterial color={fur} roughness={1} />
              </mesh>
              <mesh position={[0, 0, 0.08]} scale={[1, 1, 0.4]}>
                <sphereGeometry args={[0.1, 12, 8]} />
                <meshStandardMaterial color={pale} roughness={1} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, -0.1, 0.4]} scale={[1, 0.8, 0.7]}>
            <sphereGeometry args={[0.19, 16, 12]} />
            <meshStandardMaterial color={pale} roughness={1} />
          </mesh>
          <mesh position={[0, -0.04, 0.53]}>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color="#111" />
          </mesh>
          {[-0.16, 0.16].map((ex) => (
            <mesh key={ex} position={[ex, 0.1, 0.43]}>
              <sphereGeometry args={[0.045, 10, 8]} />
              <meshStandardMaterial color="#111" />
            </mesh>
          ))}
          <group position={[0, -0.48, 0.18]}>
            {[-1, 1].map((sx) => (
              <mesh key={sx} position={[sx * 0.11, 0, 0]} rotation-z={(sx * Math.PI) / 2}>
                <coneGeometry args={[0.09, 0.18, 8]} />
                <meshStandardMaterial color="#dc2626" />
              </mesh>
            ))}
          </group>
        </group>
        {/* arms: one down, one waving */}
        <mesh position={[-0.6, 1.05, 0]} rotation-z={0.5} castShadow>
          <capsuleGeometry args={[0.15, 0.4, 6, 10]} />
          <meshStandardMaterial color={fur} roughness={1} />
        </mesh>
        <group ref={arm} position={[0.48, 1.35, 0]}>
          <mesh position={[0, -0.32, 0]} castShadow>
            <capsuleGeometry args={[0.15, 0.4, 6, 10]} />
            <meshStandardMaterial color={fur} roughness={1} />
          </mesh>
        </group>
      </group>
      <Label text="Gấu bông" y={2.85} height={0.38} bg="rgba(120,53,15,0.85)" fg="#fde68a" />
    </group>
  );
}

/** The funfair: the wheel, the carousel, the coaster, the swing ride, the drop tower, the pirate ship, the bumper cars, food stalls, a gate. */
/**
 * The funfair at night: strings of coloured bulbs round every ride's plot (on a post at each corner, sagging between),
 * twinkling in turn; knee-high lamps along both sides of the stone paths, each with a small pool of light; and a few real
 * lights over the grounds. Dark by day.
 */
const BULB_COLOURS = ["#ff3b3b", "#ffd23b", "#3bff7a", "#3bb4ff", "#ff3bd8", "#ffffff"].map((c) => new THREE.Color(c));
const GARLAND_H = 2.6;
const BOLLARD_EVERY = 6;
export function FunfairLights({ sky }: { sky: MutableRefObject<Sky> }) {
  // the bulbs: along each plot's four edges (from post to post, a sag in the middle), about every 0.8 m
  const bulbs = useMemo(() => {
    const out: { x: number; y: number; z: number; c: number }[] = [];
    for (const z of FAIR_ZONES) {
      const corners = [
        { x: z.x0, z: z.z0 },
        { x: z.x1, z: z.z0 },
        { x: z.x1, z: z.z1 },
        { x: z.x0, z: z.z1 },
      ];
      for (let k = 0; k < 4; k++) {
        const a = corners[k];
        const b = corners[(k + 1) % 4];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const n = Math.max(2, Math.round(len / 0.8));
        for (let i = 0; i < n; i++) {
          const f = i / n;
          out.push({
            x: a.x + (b.x - a.x) * f,
            y: GARLAND_H - Math.sin(f * Math.PI) * Math.min(0.9, len * 0.04),
            z: a.z + (b.z - a.z) * f,
            c: out.length,
          });
        }
      }
    }
    return out;
  }, []);
  const posts = useMemo(
    () =>
      FAIR_ZONES.flatMap((z) => [
        { x: z.x0, z: z.z0 },
        { x: z.x1, z: z.z0 },
        { x: z.x1, z: z.z1 },
        { x: z.x0, z: z.z1 },
      ]),
    [],
  );
  // the path lamps: both long sides of each path, every BOLLARD_EVERY m, none where it meets another path
  const bollards = useMemo(() => {
    const inOther = (x: number, z: number, me: Box) =>
      FAIR_PATHS.some((q) => q !== me && x > q.x0 - 0.5 && x < q.x1 + 0.5 && z > q.z0 - 0.5 && z < q.z1 + 0.5);
    const out: Pt[] = [];
    for (const q of FAIR_PATHS) {
      const alongX = q.x1 - q.x0 > q.z1 - q.z0;
      const len = alongX ? q.x1 - q.x0 : q.z1 - q.z0;
      for (let d = BOLLARD_EVERY / 2; d < len; d += BOLLARD_EVERY)
        for (const side of [0, 1]) {
          const p = alongX ? { x: q.x0 + d, z: side ? q.z1 - 0.25 : q.z0 + 0.25 } : { x: side ? q.x1 - 0.25 : q.x0 + 0.25, z: q.z0 + d };
          if (!inOther(p.x, p.z, q)) out.push(p);
        }
    }
    return out;
  }, []);
  const bulbRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const bolRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const poolRef = useRef<THREE.InstancedMesh>(null);
  const bulbMat = useRef<THREE.MeshBasicMaterial>(null);
  const capMat = useRef<THREE.MeshStandardMaterial>(null);
  const poolMat = useRef<THREE.MeshBasicMaterial>(null);
  const lightRefs = useRef<(THREE.PointLight | null)[]>([]);
  const poolTex = useMemo(glowTexture, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    bulbs.forEach((b, i) => {
      bulbRef.current!.setMatrixAt(i, m.makeTranslation(b.x, b.y, b.z));
      bulbRef.current!.setColorAt(i, BULB_COLOURS[i % BULB_COLOURS.length]);
    });
    posts.forEach((p, i) => postRef.current!.setMatrixAt(i, m.makeTranslation(p.x, GARLAND_H / 2, p.z)));
    bollards.forEach((p, i) => {
      bolRef.current!.setMatrixAt(i, m.makeTranslation(p.x, 0.35, p.z));
      capRef.current!.setMatrixAt(i, m.makeTranslation(p.x, 0.72, p.z));
      poolRef.current!.setMatrixAt(i, m.makeRotationX(-Math.PI / 2).setPosition(p.x, 0.06, p.z));
    });
    for (const r of [bulbRef, postRef, bolRef, capRef, poolRef]) r.current!.instanceMatrix.needsUpdate = true;
    if (bulbRef.current!.instanceColor) bulbRef.current!.instanceColor.needsUpdate = true;
  }, [bulbs, posts, bollards]);
  const col = useMemo(() => new THREE.Color(), []);
  const lastStep = useRef(-1);
  useFrame((st) => {
    const n = sky.current.night;
    if (bulbMat.current) bulbMat.current.opacity = 0.25 + n * 0.75;
    if (capMat.current) capMat.current.emissiveIntensity = n * 2.5;
    if (poolMat.current) poolMat.current.opacity = n * 0.4;
    for (const L of lightRefs.current) if (L) L.intensity = n * 45;
    // the twinkle: every bulb steps through the colours, three times a second, a third of them dark at any moment
    const step = Math.floor(st.clock.elapsedTime * 3);
    if (step === lastStep.current || !bulbRef.current) return;
    lastStep.current = step;
    bulbs.forEach((b, i) => {
      const dark = (i + step) % 3 === 0;
      col.copy(BULB_COLOURS[(i + step) % BULB_COLOURS.length]).multiplyScalar(dark ? 0.15 : 1);
      bulbRef.current!.setColorAt(i, col);
    });
    if (bulbRef.current.instanceColor) bulbRef.current.instanceColor.needsUpdate = true;
  });
  // a few real lights over the grounds (the middle of the cross path, and over the main path)
  const glows: Pt[] = [
    { x: (FUNFAIR.x0 + FUNFAIR.x1) / 2, z: FAIR_PATHS[1].z0 },
    { x: FUNFAIR.x0 + (FUNFAIR.x1 - FUNFAIR.x0) * 0.22, z: FAIR_PATHS[1].z0 },
    { x: (FAIR_PATHS[0].x0 + FAIR_PATHS[0].x1) / 2, z: (FAIR_PATHS[0].z0 + FAIR_PATHS[0].z1) / 2 + 8 },
  ];
  return (
    <>
      <instancedMesh frustumCulled={false} ref={bulbRef} args={[undefined, undefined, bulbs.length]}>
        {/* (a bulb's a few cm across: 8 faces look as round as 80) */}
        <octahedronGeometry args={[0.09, 0]} />
        <meshBasicMaterial ref={bulbMat} toneMapped={false} transparent opacity={0.25} />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={postRef} args={[undefined, undefined, posts.length]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, GARLAND_H, 6]} />
        <meshStandardMaterial color="#334155" />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={bolRef} args={[undefined, undefined, bollards.length]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.7, 8]} />
        <meshStandardMaterial color="#1f2937" />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={capRef} args={[undefined, undefined, bollards.length]}>
        <sphereGeometry args={Q.high ? [0.13, 10, 8] : [0.13, 7, 5]} />
        <meshStandardMaterial ref={capMat} color="#fff7d6" emissive="#ffd88a" emissiveIntensity={0} />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={poolRef} args={[undefined, undefined, bollards.length]}>
        <circleGeometry args={[2.4, 24]} />
        <meshBasicMaterial
          ref={poolMat}
          map={poolTex}
          color="#ffd88a"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
      {glows.slice(0, Q.fairLights).map((g, i) => (
        <pointLight
          key={i}
          ref={(L) => {
            lightRefs.current[i] = L;
          }}
          position={[g.x, 7, g.z]}
          color="#ffd2a0"
          intensity={0}
          distance={34}
          decay={1.3}
        />
      ))}
    </>
  );
}

export function Funfair() {
  const names = ["🍦 Kem", "🍿 Bỏng ngô", "🍡 Kẹo bông", "🥤 Nước mía"];
  return (
    <group>
      <FerrisWheel />
      <Carousel />
      <Coaster />
      <SwingRide />
      <DropTower />
      <PirateShip />
      <BumperCars />
      <Still>
        <FairWall />
        <FairGrounds />
        <FlowerBeds />
        <PathFences />
        {FAIR.stalls.map((s, i) => (
          <Stall key={i} x={s.x} z={s.z} colour={s.colour} name={names[i]} />
        ))}
      </Still>
      <Mascot />
      <group position={[FAIR.gate.x, 0, FAIR.gate.z]}>
        {[-6, 6].map((px) => (
          <mesh key={px} position={[px, 3, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.5, 6, 12]} />
            <meshStandardMaterial color="#e11d48" />
          </mesh>
        ))}
        <mesh position={[0, 6.2, 0]} castShadow>
          <boxGeometry args={[13, 1.3, 0.6]} />
          <meshStandardMaterial color="#fbbf24" />
        </mesh>
        <group position={[0, 6.2, 0.32]}>
          <Sign lines={["🎡 Khu vui chơi Ride or Die"]} height={0.95} bg="#fbbf24" fg="#7c2d12" />
        </group>
        <group position={[0, 6.2, -0.32]} rotation-y={Math.PI}>
          <Sign lines={["🎡 Khu vui chơi Ride or Die"]} height={0.95} bg="#fbbf24" fg="#7c2d12" />
        </group>
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------- buildings -------------------------------------------------------------------- */

/** Every window of every building, in one instanced mesh (lit at night). */
export function Windows({ sky, view }: { sky: MutableRefObject<Sky>; view: MutableRefObject<View> }) {
  const { spots, owner } = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const owner: string[] = []; // whose window each one is
    const q = new THREE.Quaternion();
    for (const b of WORLD.buildings) {
      for (let f = 0; f < b.floors; f++) {
        const y = 0.16 + f * FLOOR_H + 1.75;
        // front and back: across the width (not over the door on the ground floor)
        for (const side of [1, -1] as const) {
          const n = Math.floor(b.w / 3);
          for (let k = 0; k < n; k++) {
            const x = b.x - b.w / 2 + (k + 0.5) * (b.w / n);
            if (f === 0 && side === b.face && Math.abs(x - b.x) < 1.8) continue;
            q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), side === 1 ? 0 : Math.PI);
            out.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, b.z + side * (b.d / 2 + 0.03)), q, new THREE.Vector3(1, 1, 1)));
            owner.push(b.id);
          }
        }
        // the ends
        for (const side of [1, -1] as const) {
          const n = Math.floor(b.d / 3.4);
          for (let k = 0; k < n; k++) {
            const z = b.z - b.d / 2 + (k + 0.5) * (b.d / n);
            q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (side * Math.PI) / 2);
            out.push(new THREE.Matrix4().compose(new THREE.Vector3(b.x + side * (b.w / 2 + 0.03), y, z), q, new THREE.Vector3(1, 1, 1)));
            owner.push(b.id);
          }
        }
      }
    }
    return { spots: out, owner };
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const seen = useRef(-1);
  const hidden = useMemo(() => new THREE.Matrix4().makeScale(0, 0, 0), []);
  useLayoutEffect(() => {
    spots.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [spots]);
  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = 0.05 + sky.current.night * 1.6;
    // a faded building's windows go too (else they'd hang in the air)
    if (seen.current !== view.current.version) {
      seen.current = view.current.version;
      spots.forEach((m, i) => ref.current!.setMatrixAt(i, view.current.faded.has(owner[i]) ? hidden : m));
      ref.current!.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <instancedMesh frustumCulled={false} ref={ref} args={[undefined, undefined, spots.length]}>
      <planeGeometry args={[1.3, 1.5]} />
      <meshStandardMaterial ref={mat} color="#5b7083" emissive="#ffd27a" emissiveIntensity={0.05} roughness={0.2} />
    </instancedMesh>
  );
}

function House({ b, groupRef, children }: { b: Building; groupRef: (g: THREE.Group | null) => void; children?: React.ReactNode }) {
  const spec = BUILDINGS[b.id];
  const h = b.floors * FLOOR_H;
  const door = doorOf(b);
  const lines = useMemo(() => [`${spec.icon} ${spec.name}`], [spec]);
  return (
    <group ref={groupRef}>
      <Still>
        <group position={[b.x, 0.16, b.z]}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, h, b.d]} />
            <meshStandardMaterial color={b.wall} />
          </mesh>
          {/* floor lines */}
          {[...Array(b.floors - 1).keys()].map((f) => (
            <mesh key={f} position={[0, (f + 1) * FLOOR_H, 0]}>
              <boxGeometry args={[b.w + 0.12, 0.18, b.d + 0.12]} />
              <meshStandardMaterial color="#000000" transparent opacity={0.25} />
            </mesh>
          ))}
          {/* roof: a gable, or flat with a ledge */}
          {b.gable ? (
            <group position={[0, h, 0]}>
              <GableRoof w={b.w} d={b.d} rise={2.4} colour={b.roof} wall={b.wall} />
            </group>
          ) : (
            <mesh position={[0, h + 0.2, 0]} castShadow>
              <boxGeometry args={[b.w + 0.4, 0.4, b.d + 0.4]} />
              <meshStandardMaterial color={b.roof} />
            </mesh>
          )}
        </group>
        {/* the door, an awning, the sign over it */}
        <group position={[door.x, 0.16, door.z]} rotation-y={b.face === 1 ? 0 : Math.PI}>
          <mesh position={[0, 1.15, 0.02]}>
            <planeGeometry args={[1.7, 2.3]} />
            <meshStandardMaterial color="#3b2a1e" />
          </mesh>
          <mesh position={[0, 2.45, 0.55]} rotation-x={0.35} castShadow>
            <boxGeometry args={[3.2, 0.08, 1.2]} />
            <meshStandardMaterial color={b.roof} />
          </mesh>
          {b.floors === 1 ? (
            // one floor: a sign board standing on the roof's front edge (an awning or the eaves would hide it on the wall)
            <group position={[0, h + 0.62, 0.45]}>
              <Sign lines={lines} height={0.62} />
              {[-0.9, 0.9].map((px) => (
                <mesh key={px} position={[px, -0.45, -0.05]}>
                  <boxGeometry args={[0.08, 0.5, 0.08]} />
                  <meshStandardMaterial color="#374151" />
                </mesh>
              ))}
            </group>
          ) : (
            // (well in front of the floor lines, which stand 6 cm out: else the two flicker over each other)
            <group position={[0, 3.4, 0.16]}>
              <Sign lines={lines} height={0.85} />
            </group>
          )}
          {/* the logo, high on the front */}
          {spec.logo && b.floors > 1 && (
            <group position={[b.w / 2 - 1.8, h - 1.6, 0.16]}>
              <Logo size={2.2} />
            </group>
          )}
        </group>
        {/* the clubhouse: a big logo on its roof */}
        {b.id === "club" && (
          <group position={[b.x, 0.16 + h + (b.gable ? 2.4 : 0.4) + 1.9, b.z]}>
            <Logo size={3.4} />
            <group rotation-y={Math.PI}>
              <Logo size={3.4} frame={false} />
            </group>
          </group>
        )}
      </Still>
      {children}
    </group>
  );
}

/**
 * The filling station's forecourt, in front of its shop: a concrete apron, a canopy on four pillars (a red fascia with
 * the name and the logo, lights under it at night), two pump islands with a pump each (a screen both sides, hoses,
 * kerb posts), and a tall price sign by the street with the logo on top.
 */
function FuelForecourt({ b, sky }: { b: Building; sky: MutableRefObject<Sky> }) {
  const f = fuelLayout(b);
  const c = f.canopy;
  const turn = b.face === 1 ? 0 : Math.PI;
  // the lit things (the lights under the canopy, the pump screens, the sign's red bar): brighter at night
  const lit = useMemo(
    () => ({
      canopy: new THREE.MeshStandardMaterial({ color: "#fefce8", emissive: "#fff7d6", emissiveIntensity: 0.25 }),
      screen: new THREE.MeshStandardMaterial({ color: "#0f172a", emissive: "#38bdf8", emissiveIntensity: 0.25 }),
      bar: new THREE.MeshStandardMaterial({ color: "#dc2626", emissive: "#ef4444", emissiveIntensity: 0.25 }),
    }),
    [],
  );
  // and at night, light on the forecourt: two real lights under the canopy, a wide white pool on the apron
  const lamps = useRef<(THREE.PointLight | null)[]>([]);
  const poolMat = useRef<THREE.MeshBasicMaterial>(null);
  const poolTex = useMemo(glowTexture, []);
  useFrame(() => {
    const n = sky.current.night;
    // (halved, then 30% less again, 2026-12-24)
    for (const m of Object.values(lit)) m.emissiveIntensity = 0.25 + n * 0.77;
    for (const L of lamps.current) if (L) L.intensity = n * 24.5;
    if (poolMat.current) poolMat.current.opacity = n * 0.2;
  });
  const name = useMemo(() => ["⛽ RIDE OR DIE"], []);
  const apron = useMemo(() => {
    const bx = edgeX(Math.floor((b.x - edgeX(0)) / STEP));
    const bz = edgeZ(Math.floor((b.z - edgeZ(0)) / STEP));
    const k = 0.6; // (in from the kerb)
    return {
      x0: Math.max(c.x - 8, bx + k),
      x1: Math.min(c.x + 8, bx + BLOCK - k),
      z0: Math.max(c.z - (c.d + 2.6) / 2, bz + k),
      z1: Math.min(c.z + (c.d + 2.6) / 2, bz + BLOCK - k),
    };
  }, [b, c]);
  // (the price in bá khí, the town's money)
  const prices = useMemo(() => FUEL_PRICES.map((f) => `${f.name}  ${f.price} ${BK}`), []);
  return (
    <group>
      {/* the apron: 16 m wide, but kept inside the block's kerb (it mustn't hang out over the road) */}
      <mesh
        userData={{ noFade: true }}
        rotation-x={-Math.PI / 2}
        position={[(apron.x0 + apron.x1) / 2, 0.175, (apron.z0 + apron.z1) / 2]}
        receiveShadow
      >
        <planeGeometry args={[apron.x1 - apron.x0, apron.z1 - apron.z0]} />
        <meshStandardMaterial color="#d6d3d1" />
      </mesh>
      {/* the forecourt's night light, spilling out over the pavement onto the road in front */}
      <mesh userData={{ noFade: true }} rotation-x={-Math.PI / 2} position={[c.x, 0.19, c.z + b.face * 3]}>
        <circleGeometry args={[15, 40]} />
        <meshBasicMaterial
          ref={poolMat}
          map={poolTex}
          color="#fff4d6"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* (its lights never hidden with the building: a light coming and going recompiles every material, a stutter) */}
      <group position={[c.x, 0.16, c.z]} rotation-y={turn} userData={{ noFade: true }}>
        {[
          [0, c.d / 2 + 0.5],
          [-2.6, 0],
          [2.6, 0],
        ]
          .slice(0, Q.fuelLights)
          .map(([x, z], i) => (
            <pointLight
              key={i}
              ref={(L) => {
                lamps.current[i] = L;
              }}
              position={[x, c.h - 0.6, z]}
              color="#fff7e0"
              intensity={0}
              distance={20}
              decay={1.4}
            />
          ))}
      </group>
      <group position={[c.x, 0.16, c.z]} rotation-y={turn}>
        {/* lane lines either side of the islands */}
        {[-4.2, 0, 4.2].map((x) => (
          <mesh key={x} userData={{ noFade: true }} rotation-x={-Math.PI / 2} position={[x, 0.025, 0]}>
            <planeGeometry args={[0.12, c.d]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        ))}
        {/* the pillars */}
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * 4.2, c.h / 2, sz * 2.8]} castShadow>
              <boxGeometry args={[0.4, c.h, 0.4]} />
              <meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.4} />
            </mesh>
          )),
        )}
        {/* the canopy: a white slab, the red fascia round its edge, lights underneath */}
        <mesh position={[0, c.h + 0.42, 0]} castShadow>
          <boxGeometry args={[c.w, 0.25, c.d]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, c.h + 0.2, 0]} castShadow>
          <boxGeometry args={[c.w + 0.2, 0.55, c.d + 0.2]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[0, c.h - 0.08, 0]} rotation-x={Math.PI / 2} material={lit.canopy}>
          <planeGeometry args={[c.w - 0.6, c.d - 0.6]} />
        </mesh>
        {/* the name on the fascia, street side, and the logo by it */}
        <group position={[-1, c.h + 0.2, c.d / 2 + 0.12]}>
          <Sign lines={name} height={0.46} bg="#dc2626" fg="#ffffff" />
        </group>
        <group position={[c.w / 2 - 0.7, c.h + 0.2, c.d / 2 + 0.14]}>
          <Logo size={0.5} frame={false} />
        </group>
        {/* the islands and their pumps */}
        {[-2.4, 2.4].map((x) => (
          <group key={x} position={[x, 0, 0]} userData={{ noFade: true }}>
            <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
              <boxGeometry args={[1, 0.24, 3.2]} />
              <meshStandardMaterial color="#9ca3af" />
            </mesh>
            {/* kerb posts at its ends */}
            {[-1.7, 1.7].map((z) => (
              <mesh key={z} position={[0, 0.5, z]} castShadow>
                <cylinderGeometry args={[0.09, 0.09, 0.8, 10]} />
                <meshStandardMaterial color="#facc15" />
              </mesh>
            ))}
            {/* the pump: a red body, a white top, a lit screen each side, a hose and nozzle on each side */}
            <group position={[0, 0.24, 0]}>
              <mesh position={[0, 0.85, 0]} castShadow>
                <boxGeometry args={[0.55, 1.7, 0.9]} />
                <meshStandardMaterial color="#dc2626" />
              </mesh>
              <mesh position={[0, 1.78, 0]} castShadow>
                <boxGeometry args={[0.6, 0.18, 0.95]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
              {[-1, 1].map((side) => (
                <group key={side} rotation-y={side === 1 ? Math.PI / 2 : -Math.PI / 2}>
                  <mesh position={[0, 1.35, 0.28]} material={lit.screen}>
                    <planeGeometry args={[0.6, 0.32]} />
                  </mesh>
                  {/* nozzles: three grades, coloured */}
                  {["#22c55e", "#facc15", "#2563eb"].map((col, n) => (
                    <mesh key={col} position={[-0.22 + n * 0.22, 0.85, 0.3]}>
                      <boxGeometry args={[0.1, 0.22, 0.08]} />
                      <meshStandardMaterial color={col} />
                    </mesh>
                  ))}
                  <mesh position={[0, 0.5, 0.32]} rotation-x={0.25}>
                    <cylinderGeometry args={[0.03, 0.03, 0.7, 6]} />
                    <meshStandardMaterial color="#111" />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        ))}
      </group>
      {/* the price sign: a tall pole by the street, the board facing the road (both faces), the logo on top */}
      <group position={[f.sign.x, 0.16, f.sign.z]} rotation-y={turn}>
        {/* (the pole stops under the board: it mustn't show through the prices) */}
        <mesh position={[0, 1.95, 0]} castShadow>
          <boxGeometry args={[0.35, 3.9, 0.35]} />
          <meshStandardMaterial color="#6b7280" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[2.6, 2.6, 0.3]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <group position={[0, 5.9, 0.16]}>
          <Logo size={1.1} frame={false} />
        </group>
        <group position={[0, 4.75, 0]}>
          <Sign2 lines={prices} height={0.95} gap={0.32} bg="#111827" fg="#fde047" />
        </group>
        {/* and the back the same (the logo and the prices): read from either way along the street */}
        <group position={[0, 5.9, -0.16]} rotation-y={Math.PI}>
          <Logo size={1.1} frame={false} />
        </group>
        <mesh position={[0, 6.62, 0]} material={lit.bar}>
          <boxGeometry args={[2.6, 0.22, 0.32]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Hides a building standing in the way (or shows it again). Anything marked noFade stays: low things that never hide
 * the player (the filling station's forecourt, islands, pumps), and so do the groups holding them.
 */
function hide(g: THREE.Object3D, out: boolean) {
  const keeps = (o: THREE.Object3D): boolean => !!o.userData.noFade || o.children.some(keeps);
  for (const c of g.children) {
    if (c.userData.noFade) continue;
    if (keeps(c)) hide(c, out);
    else c.visible = !out;
  }
}

/**
 * The buildings; any standing between the camera and the player (`focus`, the player's spot) fades out, so the player
 * is never hidden behind a house (a ray from the player's chest to the camera, against each building's box).
 */
export function Houses({
  player,
  view,
  sky,
}: {
  player: MutableRefObject<THREE.Vector3>;
  view: MutableRefObject<View>;
  sky: MutableRefObject<Sky>;
}) {
  const groups = useRef(new Map<string, THREE.Group>());
  const boxes = useMemo(
    () =>
      WORLD.buildings.map((b) => {
        const top = 0.16 + b.floors * FLOOR_H + (b.gable ? 2.4 : 0.4) + (b.id === "club" ? 6 : 0);
        // (the filling station: its canopy too, out to the street)
        if (b.id === "fuel") {
          const c = fuelLayout(b).canopy;
          const zs = [b.z - b.d / 2, b.z + b.d / 2, c.z - c.d / 2, c.z + c.d / 2];
          return {
            id: b.id,
            box: new THREE.Box3(
              new THREE.Vector3(b.x - c.w / 2, 0, Math.min(...zs)),
              new THREE.Vector3(b.x + c.w / 2, c.h + 0.6, Math.max(...zs)),
            ),
          };
        }
        return {
          id: b.id,
          box: new THREE.Box3(new THREE.Vector3(b.x - b.w / 2, 0, b.z - b.d / 2), new THREE.Vector3(b.x + b.w / 2, top, b.z + b.d / 2)),
        };
      }),
    [],
  );
  const ray = useMemo(() => new THREE.Ray(), []);
  const from = useMemo(() => new THREE.Vector3(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    from.copy(player.current).setY(1.2);
    const far = from.distanceTo(camera.position);
    ray.set(from, hit.copy(camera.position).sub(from).normalize());
    const now = new Set<string>();
    for (const { id, box } of boxes) if (ray.intersectBox(box, hit) && hit.distanceTo(from) < far) now.add(id);
    const was = view.current.faded;
    if (now.size === was.size && [...now].every((id) => was.has(id))) return;
    for (const id of new Set([...now, ...was])) {
      const g = groups.current.get(id);
      if (g) hide(g, now.has(id));
    }
    view.current.faded = now;
    view.current.version++;
  });
  return (
    <>
      {WORLD.buildings.map((b) => (
        <House
          key={b.id}
          b={b}
          groupRef={(g) => {
            if (g) groups.current.set(b.id, g);
            else groups.current.delete(b.id);
          }}
        >
          {b.id === "fuel" && <FuelForecourt b={b} sky={sky} />}
        </House>
      ))}
    </>
  );
}

/** A plot: a dirt patch with a low fence, a numbered sign: whose it is (mine in gold), or waiting for its owner. */
function PlotPatch({
  p,
  owner,
  mine,
  built,
}: {
  p: Plot;
  owner?: string;
  mine?: boolean;
  /** a home stands on it: its sign says whose, the plot's comes down */ built?: boolean;
}) {
  const lines = useMemo(() => [`Ô đất ${p.n}`, owner ? `🏠 Nhà ${owner}` : "Chờ chủ mới"], [p.n, owner]);
  return (
    <group position={[p.x, 0.17, p.z]}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[p.w - 0.6, p.d - 0.6]} />
        <meshStandardMaterial color={built ? "#5a9a3e" : "#8b6b4a"} />
      </mesh>
      {/* (built: the home's own fence instead) */}
      {!built && (
        <>
          {/* the fence posts round it */}
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh key={`${sx}${sz}`} position={[(sx * (p.w - 0.6)) / 2, 0.4, (sz * (p.d - 0.6)) / 2]} castShadow>
                <boxGeometry args={[0.15, 0.8, 0.15]} />
                <meshStandardMaterial color="#e7e5e4" />
              </mesh>
            )),
          )}
        </>
      )}
      {!built && (
        <>
          <group position={[0, 0, (p.face * (p.d - 1.4)) / 2]} rotation-y={p.face === 1 ? 0 : Math.PI}>
            <mesh position={[0, 0.6, 0]} castShadow>
              <boxGeometry args={[0.12, 1.2, 0.12]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            {/* (both sides: read from inside the plot too) */}
            <group position={[0, 1.4, 0]}>
              <Sign2
                lines={lines}
                height={0.7}
                gap={0.16}
                bg={mine ? "#facc15" : owner ? "#dcfce7" : "#fef3c7"}
                fg={owner ? "#14532d" : "#78350f"}
              />
            </group>
          </group>
        </>
      )}
    </group>
  );
}

/** The colours a home is painted (its owner's pick; else by its plot's number, the same for everyone). */
const HOME_FLOOR = 2.8;

/** A window on a wall: the glass (lit at night), a white frame round it, a sill under it. `rot` turns it to face its wall
 *  (0: +z, the front). */
type Win = { x: number; y: number; z: number; rot: number; w: number; h: number };
function HomeWindows({ wins, glass }: { wins: Win[]; glass: THREE.Material }) {
  return (
    <>
      {wins.map((v, i) => (
        <group key={i} position={[v.x, v.y, v.z]} rotation-y={v.rot}>
          <mesh position={[0, 0, 0.01]} material={glass}>
            <planeGeometry args={[v.w, v.h]} />
          </mesh>
          {/* the frame: top, bottom, sides, and a bar across the middle */}
          {(
            [
              [0, v.h / 2, v.w + 0.12, 0.07],
              [0, -v.h / 2, v.w + 0.12, 0.07],
              [v.w / 2, 0, 0.07, v.h],
              [-v.w / 2, 0, 0.07, v.h],
              [0, 0, 0.04, v.h],
            ] as const
          ).map(([x, y, w, h], k) => (
            <mesh key={k} position={[x, y, 0.035]}>
              <boxGeometry args={[w, h, 0.06]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          ))}
          <mesh position={[0, -v.h / 2 - 0.06, 0.1]}>
            <boxGeometry args={[v.w + 0.25, 0.07, 0.2]} />
            <meshStandardMaterial color="#e7e5e4" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Windows all round a box of a house (w × d, floors from `y0`, each `fh` high): two at the back, one or two each side,
 *  per floor; the front's are its own (they go round the door). */
function sideAndBack(w: number, d: number, floors: number, fh: number, y0 = 0, z0 = 0, size = { w: 1, h: 1 }): Win[] {
  const out: Win[] = [];
  const perSide = d > 5.2 ? [-0.22, 0.22] : [0];
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * fh + 1.55;
    for (const sx of [-1, 1])
      for (const fz of perSide) out.push({ x: sx * (w / 2 + 0.01), y, z: z0 + fz * d, rot: (sx * Math.PI) / 2, w: size.w, h: size.h });
    for (const fx of [-0.28, 0.28]) out.push({ x: fx * w, y, z: z0 - d / 2 - 0.01, rot: Math.PI, w: size.w, h: size.h });
  }
  return out;
}

/** A pot by a door: a pot, a round bush in it. */
function Planter({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.5, 12]} />
        <meshStandardMaterial color="#9a3412" />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <sphereGeometry args={[0.38, 10, 8]} />
        <meshStandardMaterial color="#15803d" />
      </mesh>
    </group>
  );
}

/** The gate's posts' height (2.5 m, then 20% taller). */
const GATE_H = 3;

/** A home's wooden fence round its plot, the gate in the middle of the front with the home's name on an arch over it. */
function HomeFence({
  plot,
  sign,
  front,
}: {
  plot: Plot;
  sign: string;
  /** how far in front of the plot's middle the home's door is (m, towards the gate) */ front: number;
}) {
  const hw = plot.w / 2 - FENCE_IN;
  const hd = plot.d / 2 - FENCE_IN;
  const lines = useMemo(() => [sign], [sign]);
  // the posts: every ~1.4 m round the four sides (none in the gateway)
  const posts = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const side = (ax: number, az: number, bx: number, bz: number) => {
      const len = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.round(len / 1.4));
      for (let i = 0; i <= n; i++) out.push(new THREE.Vector3(ax + ((bx - ax) * i) / n, 0.45, az + ((bz - az) * i) / n));
    };
    side(-hw, -hd, hw, -hd); // the back
    side(-hw, -hd, -hw, hd);
    side(hw, -hd, hw, hd);
    side(-hw, hd, -GATE_W / 2, hd); // the front, either side of the gate
    side(GATE_W / 2, hd, hw, hd);
    return out;
  }, [hw, hd]);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    posts.forEach((p, i) => ref.current!.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [posts]);
  // the rails: two boards a side (x from, x to, z; or along z)
  const rails: [number, number, number, number][] = [
    [-hw, hw, -hd, -hd],
    [-hw, -hw, -hd, hd],
    [hw, hw, -hd, hd],
    [-hw, -GATE_W / 2, hd, hd],
    [GATE_W / 2, hw, hd, hd],
  ];
  const wood = "#a0703c";
  return (
    <group position={[plot.x, 0.17, plot.z]} rotation-y={plot.face === 1 ? 0 : Math.PI}>
      <instancedMesh frustumCulled={false} ref={ref} args={[undefined, undefined, posts.length]} castShadow>
        <boxGeometry args={[0.12, 0.9, 0.12]} />
        <meshStandardMaterial color="#8a5a2b" />
      </instancedMesh>
      {rails.flatMap(([x0, x1, z0, z1], i) =>
        [0.35, 0.72].map((y) => (
          <mesh key={`${i}${y}`} position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} castShadow>
            <boxGeometry args={[Math.max(0.06, Math.abs(x1 - x0)), 0.09, Math.max(0.06, Math.abs(z1 - z0))]} />
            <meshStandardMaterial color={wood} />
          </mesh>
        )),
      )}
      {/* a stone path from the gate to the door */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, (front + hd) / 2]} receiveShadow>
        <planeGeometry args={[1.3, Math.max(0.5, hd - front)]} />
        <meshStandardMaterial color="#b8b2a7" />
      </mesh>
      {[...Array(Math.max(0, Math.floor((hd - front) / 0.9))).keys()].map((i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[0, 0.035, front + 0.45 + i * 0.9]}>
          <planeGeometry args={[1.3, 0.04]} />
          <meshStandardMaterial color="#8f877b" />
        </mesh>
      ))}
      {/* the gate: two tall posts, an arch board with the home's name */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[(sx * GATE_W) / 2, GATE_H / 2, hd]} castShadow>
          <boxGeometry args={[0.2, GATE_H, 0.2]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      ))}
      <mesh position={[0, GATE_H - 0.05, hd]} castShadow>
        <boxGeometry args={[GATE_W + 0.5, 0.16, 0.24]} />
        <meshStandardMaterial color="#6b4423" />
      </mesh>
      <group position={[0, GATE_H - 0.38, hd]}>
        <Sign2 lines={lines} height={0.42} gap={0.28} bg="#3f2a14" fg="#fde68a" />
      </group>
    </group>
  );
}

/** How high the villa's landing at its door stands. */

/**
 * A pitched roof on walls `w` × `d` (its foot at the walls' top, y 0): two sloping slabs meeting at a ridge `rise` m up,
 * along the longer side, hanging `over` m past the walls all round; the triangle between them at each end (the gable) in
 * the walls' colour.
 */
export function GableRoof({
  w,
  d,
  rise,
  colour,
  wall,
  over = 0.3,
}: {
  w: number;
  d: number;
  rise: number;
  colour: string;
  wall: string;
  over?: number;
}) {
  // (worked out with the ridge along x; turned a quarter when the house is deeper than it's wide)
  const along = w >= d;
  const len = along ? w : d;
  const span = along ? d : w;
  const half = span / 2;
  const slope = Math.atan2(rise, half);
  const t = 0.12;
  // (a slab's length down the slope: from the ridge to `over` past the wall, where it's that much lower again)
  const run = Math.hypot(half + over, rise * (1 + over / half));
  const gable = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-half, 0);
    sh.lineTo(half, 0);
    sh.lineTo(0, rise);
    sh.lineTo(-half, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false });
    g.translate(0, 0, -0.025);
    return g;
  }, [half, rise]);
  return (
    <group rotation-y={along ? 0 : Math.PI / 2}>
      {[-1, 1].map((side) => (
        // a slab: from the ridge down and out past the wall's top (by `over`, keeping the slope)
        <mesh
          key={side}
          position={[0, rise / 2 - (over * rise) / half / 2 + t / 2, side * (half / 2 + over / 2)]}
          rotation-x={side * slope}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[len + 2 * over, t, run]} />
          <meshStandardMaterial color={colour} />
        </mesh>
      ))}
      {[-1, 1].map((end) => (
        <mesh key={end} geometry={gable} position={[end * (len / 2), 0, 0]} rotation-y={Math.PI / 2} castShadow>
          <meshStandardMaterial color={wall} />
        </mesh>
      ))}
    </group>
  );
}

/** A villa: four floors, the lower two broad with a columned porch, the upper two set back behind glass-railed terraces,
 *  big windows lit at night, flat roofs with planters. Its middle at (0, 0, 0), its front +z. */
function Villa({
  w,
  d,
  wall,
  roof,
  door,
  glass,
}: {
  w: number;
  d: number;
  wall: string;
  roof: string;
  door: THREE.Material;
  glass: THREE.Material;
}) {
  const F = HOME_FLOOR;
  const uw = w - 2.2; // the upper floors: narrower, set back from the front
  const ud = d - 1.8;
  const uz = -0.9;
  const rail = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#bae6fd", transparent: true, opacity: 0.35, metalness: 0.2, roughness: 0.1 }),
    [],
  );
  const led = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fef3c7", emissive: "#ffd27a", emissiveIntensity: 0.2 }), []);
  useFrame(() => {
    led.emissiveIntensity = 0.2 + NIGHT.v * 2.2;
  });
  return (
    <group>
      {/* the base: two floors */}
      <mesh position={[0, F, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, F * 2, d]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      {/* a plinth, a cornice between the parts */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[w + 0.2, 0.3, d + 0.2]} />
        <meshStandardMaterial color="#a8a29e" />
      </mesh>
      <mesh position={[0, F * 2 + 0.1, 0]} castShadow>
        <boxGeometry args={[w + 0.3, 0.2, d + 0.3]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {/* the top: two floors, set back */}
      <mesh position={[0, F * 3 + 0.2, uz]} castShadow receiveShadow>
        <boxGeometry args={[uw, F * 2, ud]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[0, F * 4 + 0.35, uz]} castShadow>
        <boxGeometry args={[uw + 0.5, 0.3, ud + 0.5]} />
        <meshStandardMaterial color={roof} />
      </mesh>
      {/* the terrace's glass rail on the base's roof, in front of the top */}
      <mesh position={[0, F * 2 + 0.65, d / 2 + 0.1]} material={rail}>
        <boxGeometry args={[w + 0.2, 0.9, 0.05]} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[(sx * (w + 0.2)) / 2, F * 2 + 0.65, (d / 2 + uz + ud / 2) / 2 + 0.05]} material={rail}>
          <boxGeometry args={[0.05, 0.9, d / 2 - (uz + ud / 2) + 0.1]} />
        </mesh>
      ))}
      {/* windows: tall ones across the base, wide panes on the top; the glass doors to the terrace */}
      {[0, 1].flatMap((f) =>
        [-0.36, 0.36].map((fx) => (
          <mesh key={`b${f}${fx}`} position={[fx * w, f * F + 1.5, d / 2 + 0.02]} material={glass}>
            <planeGeometry args={[1.4, 1.9]} />
          </mesh>
        )),
      )}
      <mesh position={[0, F + 1.5, d / 2 + 0.02]} material={glass}>
        <planeGeometry args={[1.6, 1.9]} />
      </mesh>
      {[2, 3].map((f) => (
        <mesh key={`t${f}`} position={[0, f * F + 1.65, uz + ud / 2 + 0.02]} material={glass}>
          <planeGeometry args={[uw - 1, 1.8]} />
        </mesh>
      ))}
      {/* the front door, double, under a porch on four columns with a flat canopy */}
      <mesh position={[0, STEP_UP + 1.2, d / 2 + 0.02]} material={door}>
        <planeGeometry args={[1.6, 2.4]} />
      </mesh>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 1.4, d / 2 + 1.3]} castShadow>
          <cylinderGeometry args={[0.13, 0.15, 2.8, 14]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      ))}
      <mesh position={[0, 2.9, d / 2 + 0.75]} castShadow>
        <boxGeometry args={[4.2, 0.22, 1.7]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {/* up to the door: a landing against the wall, a step down from it to the yard */}
      <mesh position={[0, STEP_UP / 2, d / 2 + 0.6]} castShadow receiveShadow>
        <boxGeometry args={[2.8, STEP_UP, 1.2]} />
        <meshStandardMaterial color="#d6d3d1" />
      </mesh>
      <mesh position={[0, STEP_UP / 4, d / 2 + 1.45]} castShadow receiveShadow>
        <boxGeometry args={[2.8, STEP_UP / 2, 0.5]} />
        <meshStandardMaterial color="#e7e5e4" />
      </mesh>
      {/* planters on the terrace and up top */}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh position={[sx * (w / 2 - 0.5), F * 2 + 0.45, d / 2 - 0.4]} castShadow>
            <boxGeometry args={[0.6, 0.5, 0.6]} />
            <meshStandardMaterial color="#57534e" />
          </mesh>
          <mesh position={[sx * (w / 2 - 0.5), F * 2 + 0.95, d / 2 - 0.4]} castShadow>
            <sphereGeometry args={[0.42, 10, 8]} />
            <meshStandardMaterial color="#15803d" />
          </mesh>
          <mesh position={[sx * (uw / 2 - 0.5), F * 4 + 0.85, uz]} castShadow>
            <sphereGeometry args={[0.38, 10, 8]} />
            <meshStandardMaterial color="#16a34a" />
          </mesh>
        </group>
      ))}
      {/* stone cladding across the ground floor's front, either side of the porch */}
      {[-1, 1].map((sx) => (
        <mesh key={`stone${sx}`} position={[sx * (w / 4 + 0.75), F / 2, d / 2 + 0.03]}>
          <planeGeometry args={[w / 2 - 1.5, F]} />
          <meshStandardMaterial color="#78716c" roughness={0.95} />
        </mesh>
      ))}
      {/* light strips up the corners and round the roofs' edges, lit at night */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`led${sx}${sz}`} position={[sx * (w / 2 + 0.02), F, sz * (d / 2 + 0.02)]} material={led}>
            <boxGeometry args={[0.06, F * 2, 0.06]} />
          </mesh>
        )),
      )}
      <mesh position={[0, F * 2 + 0.22, d / 2 + 0.17]} material={led}>
        <boxGeometry args={[w + 0.3, 0.05, 0.05]} />
      </mesh>
      <mesh position={[0, F * 4 + 0.52, uz + ud / 2 + 0.27]} material={led}>
        <boxGeometry args={[uw + 0.5, 0.05, 0.05]} />
      </mesh>
      {/* a glass rail on the top floor's front (a balcony to look out from) */}
      <mesh position={[0, F * 3 + 0.65, uz + ud / 2 + 0.45]} material={rail}>
        <boxGeometry args={[uw - 0.8, 0.9, 0.05]} />
      </mesh>
      <mesh position={[0, F * 3 + 0.22, uz + ud / 2 + 0.25]} castShadow>
        <boxGeometry args={[uw - 0.6, 0.12, 0.55]} />
        <meshStandardMaterial color="#e5e7eb" />
      </mesh>
      {/* the yard: two clipped cone trees, garden lamps along the path to the gate */}
      {[-1, 1].map((sx) => (
        <group key={`topi${sx}`} position={[sx * 2.9, 0, d / 2 + 2.6]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.35, 0.3, 0.4, 12]} />
            <meshStandardMaterial color="#57534e" />
          </mesh>
          <mesh position={[0, 1.2, 0]} castShadow>
            <coneGeometry args={[0.55, 1.7, 10]} />
            <meshStandardMaterial color="#166534" />
          </mesh>
        </group>
      ))}
      {[2.4, 3.8].flatMap((z) =>
        [-1, 1].map((sx) => (
          <group key={`gl${z}${sx}`} position={[sx * 0.95, 0, d / 2 + z]}>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 0.7, 6]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
            <mesh position={[0, 0.75, 0]} material={led}>
              <sphereGeometry args={[0.1, 10, 8]} />
            </mesh>
          </group>
        )),
      )}
      {/* windows round the sides and back, both parts, framed */}
      <HomeWindows
        glass={glass}
        wins={[...sideAndBack(w, d, 2, F, 0, 0, { w: 1.3, h: 1.5 }), ...sideAndBack(uw, ud, 2, F, F * 2 + 0.2, uz, { w: 1.1, h: 1.3 })]}
      />
      {/* a pergola on the top roof: four posts, slats across */}
      <group position={[-uw / 4, F * 4 + 0.5, uz]}>
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([sx, sz], i) => (
          <mesh key={i} position={[sx * 0.9, 0.9, sz * 0.9]} castShadow>
            <boxGeometry args={[0.12, 1.8, 0.12]} />
            <meshStandardMaterial color="#8a5a2b" />
          </mesh>
        ))}
        {[...Array(6).keys()].map((i) => (
          <mesh key={i} position={[-0.9 + i * 0.36, 1.85, 0]} castShadow>
            <boxGeometry args={[0.08, 0.1, 2.1]} />
            <meshStandardMaterial color="#a0703c" />
          </mesh>
        ))}
      </group>
      <Planter x={-1.9} z={d / 2 + 1.2} />
      <Planter x={1.9} z={d / 2 + 1.2} />
      {/* lamps either side of the door */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 1.15, 2.1, d / 2 + 0.08]} material={glass}>
          <boxGeometry args={[0.2, 0.3, 0.12]} />
        </mesh>
      ))}
    </group>
  );
}

/** One home on its plot: small, at the back, facing the plot's sign side (its name on the fence's gate). */
function HomeHouse({ plot, home, player }: { plot: Plot; home: Home; player: MutableRefObject<THREE.Vector3> }) {
  const k = homeKind(home.kind);
  const at = homeSpot(plot, home.kind);
  const wall = home.wall ?? HOME_WALLS_PAINT[plot.n % HOME_WALLS_PAINT.length];
  const roof = home.roof ?? HOME_ROOFS_PAINT[plot.n % HOME_ROOFS_PAINT.length];
  const doorColour = home.door ?? HOME_DOORS_PAINT[0];
  // (the door its paint; a tent's doorway dark, a lantern inside by night)
  const door = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: home.kind === "tent" ? "#1c1917" : doorColour, emissive: "#ffb347", emissiveIntensity: 0 }),
    [doorColour, home.kind],
  );
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#334155", emissive: "#ffd27a", emissiveIntensity: 0 }), []);
  useFrame(() => {
    // (a tent: a lantern glowing in its doorway; a house's door just its paint, its lamps beside it)
    door.emissiveIntensity = home.kind === "tent" ? NIGHT.v * 1.2 : 0;
    glass.emissiveIntensity = NIGHT.v * 1.6;
  });
  const h = k.floors * HOME_FLOOR;
  // standing between the camera and the player: faded out (as the town's buildings are)
  const house = useRef<THREE.Group>(null);
  const box = useMemo(() => {
    const b = homeBox(plot, home.kind);
    return new THREE.Box3(new THREE.Vector3(b.x0, 0, b.z0), new THREE.Vector3(b.x1, h + 2.5, b.z1));
  }, [plot, home.kind, h]);
  // (the camera this close to it counts as inside: a little round the walls)
  const near = useMemo(() => box.clone().expandByScalar(0.6), [box]);
  const ray = useMemo(() => new THREE.Ray(), []);
  const from = useMemo(() => new THREE.Vector3(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    from.copy(player.current).setY(1.2);
    const far = from.distanceTo(camera.position);
    ray.set(from, hit.copy(camera.position).sub(from).normalize());
    // in the way (the camera inside it, or it between the camera and the player): gone altogether, not faded. A faded
    // home is layer on layer of see-through walls, frames and rails that add up to a wall again, hiding the player.
    const inside = near.containsPoint(camera.position);
    // (standing right against it, the player isn't hidden by it: the ray would start inside and always "hit")
    const blocks =
      !box.containsPoint(from) && ray.intersectBox(box, hit) !== null && hit.distanceTo(from) > 0.05 && hit.distanceTo(from) < far;
    if (house.current) house.current.visible = !(inside || blocks);
  });
  return (
    <>
      <Still>
        <HomeFence plot={plot} sign={home.sign} front={-plot.d / 2 + HOME_BACK + k.d + (home.kind === "villa" ? 1.7 : 0.1)} />
      </Still>
      <group ref={house} position={[at.x, 0.17, at.z]} rotation-y={at.face === 1 ? 0 : Math.PI}>
        <Still>
          {home.kind === "tent" ? (
            <Tent s={0.95} colour={roof} door={door} />
          ) : home.kind === "villa" ? (
            <Villa w={k.w} d={k.d} wall={wall} roof={roof} door={door} glass={glass} />
          ) : (
            <>
              {/* the walls, floor lines between floors */}
              <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[k.w, h, k.d]} />
                <meshStandardMaterial color={wall} />
              </mesh>
              {[...Array(Math.max(0, k.floors - 1)).keys()].map((f) => (
                <mesh key={f} position={[0, (f + 1) * HOME_FLOOR, 0]}>
                  <boxGeometry args={[k.w + 0.1, 0.14, k.d + 0.1]} />
                  <meshStandardMaterial color="#000000" transparent opacity={0.2} />
                </mesh>
              ))}
              {/* windows: the front's two a floor, and round the sides and back, framed */}
              <HomeWindows
                glass={glass}
                wins={[
                  ...[...Array(k.floors).keys()].flatMap((f) =>
                    [-1, 1].map((sx) => ({ x: sx * k.w * 0.3, y: f * HOME_FLOOR + 1.55, z: k.d / 2 + 0.01, rot: 0, w: 1.1, h: 1 })),
                  ),
                  ...sideAndBack(k.w, k.d, k.floors, HOME_FLOOR),
                ]}
              />
              {/* the upper floors: a small balcony over the door, glass doors onto it */}
              {[...Array(Math.max(0, k.floors - 1)).keys()].map((i) => {
                const y = (i + 1) * HOME_FLOOR;
                return (
                  <group key={i}>
                    <mesh position={[0, y + 1.1, k.d / 2 + 0.01]} material={glass}>
                      <planeGeometry args={[1.1, 2]} />
                    </mesh>
                    <mesh position={[0, y + 0.05, k.d / 2 + 0.45]} castShadow receiveShadow>
                      <boxGeometry args={[2.1, 0.1, 0.9]} />
                      <meshStandardMaterial color="#e7e5e4" />
                    </mesh>
                    <mesh position={[0, y + 0.95, k.d / 2 + 0.88]}>
                      <boxGeometry args={[2.1, 0.06, 0.06]} />
                      <meshStandardMaterial color="#1f2937" metalness={0.5} />
                    </mesh>
                    {[...Array(8).keys()].map((j) => (
                      <mesh key={j} position={[-1 + j * 0.2857, y + 0.5, k.d / 2 + 0.88]}>
                        <boxGeometry args={[0.035, 0.9, 0.035]} />
                        <meshStandardMaterial color="#1f2937" metalness={0.5} />
                      </mesh>
                    ))}
                  </group>
                );
              })}
              {k.floors > 1 && (
                <>
                  {/* an air conditioner's box on the side wall */}
                  <mesh position={[k.w / 2 + 0.17, HOME_FLOOR + 0.6, -k.d * 0.3]} castShadow>
                    <boxGeometry args={[0.32, 0.55, 0.8]} />
                    <meshStandardMaterial color="#e5e7eb" />
                  </mesh>
                  {/* a steel water tank on the roof, on its stand, at the back */}
                  <group position={[k.w * 0.22, h + 0.24, -k.d * 0.25]}>
                    {[-0.5, 0.5].map((x) => (
                      <mesh key={x} position={[x, 0.25, 0]}>
                        <boxGeometry args={[0.08, 0.5, 0.7]} />
                        <meshStandardMaterial color="#6b7280" />
                      </mesh>
                    ))}
                    <mesh position={[0, 0.85, 0]} rotation-z={Math.PI / 2} castShadow>
                      <cylinderGeometry args={[0.45, 0.45, 1.5, 16]} />
                      <meshStandardMaterial color="#d1d5db" metalness={0.8} roughness={0.25} />
                    </mesh>
                  </group>
                </>
              )}
              <Planter x={-0.95} z={k.d / 2 + 0.45} />
              <Planter x={0.95} z={k.d / 2 + 0.45} />
              {/* the door, an awning over it */}
              <mesh position={[0, 1.05, k.d / 2 + 0.02]} material={door}>
                <planeGeometry args={[1.1, 2.1]} />
              </mesh>
              <mesh position={[0, 2.3, k.d / 2 + 0.45]} rotation-x={0.3} castShadow>
                <boxGeometry args={[1.9, 0.07, 0.9]} />
                <meshStandardMaterial color={roof} />
              </mesh>
              {k.floors === 1 ? (
                // one floor: a pitched roof
                <group position={[0, h, 0]}>
                  <GableRoof w={k.w} d={k.d} rise={1.8} colour={roof} wall={wall} />
                </group>
              ) : (
                // two or three floors: a flat roof in the roof's colour, a low parapet round it
                <>
                  <mesh position={[0, h + 0.12, 0]} castShadow>
                    <boxGeometry args={[k.w + 0.3, 0.24, k.d + 0.3]} />
                    <meshStandardMaterial color={roof} />
                  </mesh>
                  {(
                    [
                      [0, k.d / 2 + 0.1, k.w + 0.3, 0.12],
                      [0, -k.d / 2 - 0.1, k.w + 0.3, 0.12],
                      [k.w / 2 + 0.1, 0, 0.12, k.d + 0.3],
                      [-k.w / 2 - 0.1, 0, 0.12, k.d + 0.3],
                    ] as const
                  ).map(([x, z, w, d], i) => (
                    <mesh key={i} position={[x, h + 0.42, z]} castShadow>
                      <boxGeometry args={[w, 0.4, d]} />
                      <meshStandardMaterial color={roof} />
                    </mesh>
                  ))}
                </>
              )}
            </>
          )}
        </Still>
      </group>
    </>
  );
}

/** Every home built (`homes`: by plot number). */
export function Homes({ homes, player }: { homes: Record<number, Home>; player: MutableRefObject<THREE.Vector3> }) {
  return (
    <>
      {WORLD.plots
        .filter((p) => homes[p.n])
        .map((p) => (
          <HomeHouse
            key={`${p.n}-${homes[p.n].kind}-${homes[p.n].wall}-${homes[p.n].roof}-${homes[p.n].door}`}
            plot={p}
            home={homes[p.n]}
            player={player}
          />
        ))}
    </>
  );
}

/** The plots, each signed with its owner's name (`owners`: by number), mine (`mine`) in gold. */
export function Plots({
  owners,
  mine,
  built,
}: {
  owners: Record<number, string>;
  mine?: number | null;
  /** the plots with a home on */ built?: Record<number, unknown>;
}) {
  return (
    <>
      {WORLD.plots.map((p) => (
        <PlotPatch key={p.n} p={p} owner={owners[p.n]} mine={p.n === mine} built={!!built?.[p.n]} />
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- trees, lamps, the rest ---------------------------------------------------------------- */

/** The kinds of tree, by share: green 50%, cherry blossom 20%, maple 30% (picked by spot: the same for everyone). */
type TreeKind = "green" | "cherry" | "maple";
const TREE_KINDS: { kind: TreeKind; share: number; crowns: string[]; trunk: string }[] = [
  { kind: "green", share: 0.5, crowns: ["#2f6b2f", "#3f7d2c", "#24592b", "#4a8a3a"], trunk: "#6b4423" },
  { kind: "cherry", share: 0.2, crowns: ["#f9a8d4", "#f472b6", "#fbcfe8", "#f0abfc"], trunk: "#4a2c22" },
  { kind: "maple", share: 0.3, crowns: ["#dc2626", "#ea580c", "#b91c1c", "#f59e0b"], trunk: "#5b3a24" },
];
/** A tree's kind, from a hash of its index (spread evenly, not in runs). */
function kindOf(i: number): (typeof TREE_KINDS)[number] {
  const h = ((Math.imul(i + 1, 2654435761) >>> 0) % 1000) / 1000;
  let acc = 0;
  for (const k of TREE_KINDS) if (h < (acc += k.share)) return k;
  return TREE_KINDS[0];
}
type TreeSpot = { x: number; z: number; i: number };
/** A tree's size, its crown's height and squash (by kind), its crown's turn: worked out from its spot. */
function treeShape(kind: TreeKind, t: TreeSpot) {
  const s = 0.8 + ((t.i * 37) % 10) / 20;
  return {
    s,
    crownY: 0.16 + (kind === "cherry" ? 2.8 : 3) * s,
    flat: kind === "cherry" ? 0.78 : kind === "maple" ? 0.9 : 1,
    turn: t.i * 1.7,
  };
}
function CrownGeometry({ kind }: { kind: TreeKind }) {
  return kind === "cherry" ? (
    <dodecahedronGeometry args={[1.65, 0]} />
  ) : kind === "maple" ? (
    <icosahedronGeometry args={[1.55, 1]} />
  ) : (
    <icosahedronGeometry args={[1.5, 0]} />
  );
}

/**
 * One kind of tree, all at once (trunks, crowns: its own shape). A tree standing between the camera and the player is
 * taken out of the set and drawn on its own, see-through, so the player always shows.
 */
function TreeSet({
  kind,
  spots,
  player,
}: {
  kind: (typeof TREE_KINDS)[number];
  spots: TreeSpot[];
  player: MutableRefObject<THREE.Vector3>;
}) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const [ghosts, setGhosts] = useState<number[]>([]);
  const hidden = useRef(new Set<number>());
  const place = useCallback(
    (n: number, show: boolean) => {
      const t = spots[n];
      const sh = treeShape(kind.kind, t);
      const m = new THREE.Matrix4();
      if (!show) m.makeScale(0, 0, 0);
      else m.makeScale(sh.s, sh.s, sh.s).setPosition(t.x, 0.16 + 1.1 * sh.s, t.z);
      trunks.current!.setMatrixAt(n, m);
      if (show)
        m.compose(
          new THREE.Vector3(t.x, sh.crownY, t.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sh.turn),
          new THREE.Vector3(sh.s * 1.08, sh.s * sh.flat, sh.s * 1.08),
        );
      crowns.current!.setMatrixAt(n, m);
    },
    [kind, spots],
  );
  useLayoutEffect(() => {
    const c = new THREE.Color();
    spots.forEach((t, n) => {
      place(n, true);
      crowns.current!.setColorAt(n, c.set(kind.crowns[t.i % kind.crowns.length]));
    });
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
    if (crowns.current!.instanceColor) crowns.current!.instanceColor.needsUpdate = true;
  }, [kind, spots, place]);
  // which trees are in the way: their crown (a ball) near the line from the player's chest to the camera
  const a = useMemo(() => new THREE.Vector3(), []);
  const ab = useMemo(() => new THREE.Vector3(), []);
  const c = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    a.copy(player.current).setY(1.2);
    ab.copy(camera.position).sub(a);
    const len2 = ab.lengthSq();
    const now = new Set<number>();
    spots.forEach((t, n) => {
      const sh = treeShape(kind.kind, t);
      c.set(t.x, sh.crownY, t.z).sub(a);
      const f = THREE.MathUtils.clamp(c.dot(ab) / len2, 0, 1);
      if (f <= 0.02) return; // (behind the player: not in the way)
      c.set(t.x - (a.x + ab.x * f), sh.crownY - (a.y + ab.y * f), t.z - (a.z + ab.z * f));
      if (c.length() < 1.7 * sh.s) now.add(n);
    });
    const was = hidden.current;
    if (now.size === was.size && [...now].every((n) => was.has(n))) return;
    for (const n of was) if (!now.has(n)) place(n, true);
    for (const n of now) if (!was.has(n)) place(n, false);
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
    hidden.current = now;
    setGhosts([...now]);
  });
  const n = spots.length;
  return (
    <>
      <instancedMesh frustumCulled={false} ref={trunks} args={[undefined, undefined, n]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 2.2, 6]} />
        <meshStandardMaterial color={kind.trunk} />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={crowns} args={[undefined, undefined, n]} castShadow>
        <CrownGeometry kind={kind.kind} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </instancedMesh>
      {/* the trees in the way, see-through */}
      {ghosts.map((g) => {
        const t = spots[g];
        const sh = treeShape(kind.kind, t);
        return (
          <group key={g}>
            <mesh position={[t.x, 0.16 + 1.1 * sh.s, t.z]} scale={sh.s}>
              <cylinderGeometry args={[0.16, 0.22, 2.2, 6]} />
              <meshStandardMaterial color={kind.trunk} transparent opacity={0.2} depthWrite={false} />
            </mesh>
            <mesh position={[t.x, sh.crownY, t.z]} rotation-y={sh.turn} scale={[sh.s * 1.08, sh.s * sh.flat, sh.s * 1.08]}>
              <CrownGeometry kind={kind.kind} />
              <meshStandardMaterial
                color={kind.crowns[t.i % kind.crowns.length]}
                flatShading
                transparent
                opacity={0.2}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

/** All the trees: a few instanced meshes per kind, so hundreds cost a handful of draws. */
export function Trees({ player }: { player: MutableRefObject<THREE.Vector3> }) {
  const sets = useMemo(
    () =>
      TREE_KINDS.map((kind) => ({
        kind,
        spots: WORLD.trees.map((t, i) => ({ ...t, i })).filter((t) => kindOf(t.i).kind === kind.kind),
      })),
    [],
  );
  return (
    <>
      {sets.map((s) => (
        <TreeSet key={s.kind.kind} kind={s.kind} spots={s.spots} player={player} />
      ))}
    </>
  );
}

/** A soft round glow (bright middle, fading out), drawn once: for the pools of light and the halos round the bulbs. */
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.6)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const POOL = 7; // m: the pool of light's radius

/**
 * The street lamps: poles, bulbs that glow at night with a halo, a wide soft pool of light on the ground under each, and
 * real light from the few nearest the player (`player`), so people, cars and walls near them are lit.
 */
export function Lamps({ sky, player }: { sky: MutableRefObject<Sky>; player: MutableRefObject<THREE.Vector3> }) {
  const poles = useRef<THREE.InstancedMesh>(null);
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const pools = useRef<THREE.InstancedMesh>(null);
  const bulbMat = useRef<THREE.MeshStandardMaterial>(null);
  const poolMat = useRef<THREE.MeshBasicMaterial>(null);
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const glow = useMemo(glowTexture, []);
  // (one material for every halo: they all brighten together)
  const halo = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glow,
        color: "#ffd27a",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [glow],
  );
  const count = WORLD.lamps.length;
  // (the halos: one draw for all of them, a point each, sized in metres)
  const haloGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        WORLD.lamps.flatMap((l) => [l.x, 0.16 + 5.1, l.z]),
        3,
      ),
    );
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  const haloPts = useMemo(
    () =>
      new THREE.PointsMaterial({
        map: glow,
        color: "#ffd27a",
        size: 2.4,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [glow],
  );
  const lastPick = useRef(-1);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    WORLD.lamps.forEach((l, i) => {
      m.makeTranslation(l.x, 0.16 + 2.5, l.z);
      poles.current!.setMatrixAt(i, m);
      m.makeTranslation(l.x, 0.16 + 5.1, l.z);
      bulbs.current!.setMatrixAt(i, m);
      m.makeRotationX(-Math.PI / 2).setPosition(l.x, 0.21, l.z);
      pools.current!.setMatrixAt(i, m);
    });
    for (const r of [poles, bulbs, pools]) r.current!.instanceMatrix.needsUpdate = true;
    // (again whenever the count changes: the meshes are made anew then, at the origin)
  }, [count]);
  useFrame((st) => {
    const n = sky.current.night;
    if (bulbMat.current) bulbMat.current.emissiveIntensity = n * 5;
    if (poolMat.current) poolMat.current.opacity = n * 0.55;
    halo.opacity = n * 0.9;
    haloPts.opacity = n * 0.9;
    // the real lights: moved to the nearest lamps twice a second
    const t = st.clock.elapsedTime;
    if (t - lastPick.current > 0.5) {
      lastPick.current = t;
      const p = player.current;
      const near = WORLD.lamps
        .map((l) => ({ l, d: (l.x - p.x) ** 2 + (l.z - p.z) ** 2 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, Q.lampLights);
      near.forEach(({ l }, i) => lights.current[i]?.position.set(l.x, 4.8, l.z));
    }
    for (const L of lights.current) if (L) L.intensity = n * 40;
  });
  return (
    <>
      <instancedMesh frustumCulled={false} ref={poles} args={[undefined, undefined, count]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 5, 6]} />
        <meshStandardMaterial color="#374151" />
      </instancedMesh>
      <instancedMesh frustumCulled={false} ref={bulbs} args={[undefined, undefined, count]}>
        <sphereGeometry args={Q.high ? [0.3, 10, 8] : [0.3, 7, 5]} />
        <meshStandardMaterial ref={bulbMat} color="#fef9c3" emissive="#ffd27a" emissiveIntensity={0} />
      </instancedMesh>
      {/* the pool of light on the ground under each lamp: wide, soft at the edge */}
      <instancedMesh frustumCulled={false} ref={pools} args={[undefined, undefined, count]}>
        <circleGeometry args={[POOL, 32]} />
        <meshBasicMaterial
          ref={poolMat}
          map={glow}
          color="#ffd88a"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
      {/* a halo round each bulb */}
      <points geometry={haloGeo} material={haloPts} frustumCulled={false} />
      {[...Array(Q.lampLights).keys()].map((i) => (
        <pointLight
          key={i}
          ref={(L) => {
            lights.current[i] = L;
          }}
          color="#ffcf87"
          intensity={0}
          distance={16}
          decay={1.6}
        />
      ))}
    </>
  );
}

/** How high the plaza's logo cube floats (its middle): over the plinth's top (1.8 m), a gap of about a metre and a quarter. */
const FLOAT_Y = 5.05;

/** The plaza: a plinth, the logo cube floating over it, lighting the square round it (brightest at night). */
export function Plaza({ sky }: { sky: MutableRefObject<Sky> }) {
  const spin = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const shine = useRef<THREE.PointLight>(null);
  const pool = useRef<THREE.MeshBasicMaterial>(null);
  const haloTex = useMemo(glowTexture, []);
  const halo = useRef<THREE.SpriteMaterial>(null);
  // the cube floats: turning slowly, bobbing up and down, tipping a little; a soft glow on the plinth under it
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    if (spin.current) {
      spin.current.rotation.y += dt * 0.25;
      spin.current.position.y = FLOAT_Y + Math.sin(t * 1.1) * 0.35;
      spin.current.rotation.x = Math.sin(t * 0.7) * 0.05;
      spin.current.rotation.z = Math.cos(t * 0.6) * 0.05;
    }
    if (glow.current) glow.current.opacity = 0.32 - Math.sin(t * 1.1) * 0.08;
    // the logo's light on the square: a little by day, a lot by night (a slow breath in it)
    const n = sky.current.night;
    const breath = 1 + Math.sin(t * 1.1) * 0.06;
    // (halved, 2026-12-24)
    if (shine.current) shine.current.intensity = (6 + n * 55) * breath;
    if (pool.current) pool.current.opacity = (0.03 + n * 0.25) * breath;
    if (halo.current) halo.current.opacity = n * 0.38;
  });
  const cx = edgeX(PLAZA[0]) + BLOCK / 2;
  const cz = edgeZ(PLAZA[1]) + BLOCK / 2;
  return (
    <group position={[cx, 0.17, cz]}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.6, 3, 1.8, 8]} />
        <meshStandardMaterial color="#57534e" />
      </mesh>
      {/* a cube with the logo on all four sides, floating over the plinth */}
      <group ref={spin} position={[0, FLOAT_Y, 0]}>
        <LogoCube size={4} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 1.82, 0]}>
        <circleGeometry args={[2.2, 32]} />
        <meshBasicMaterial ref={glow} color="#fde68a" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* its light: a real one at the cube, a wide warm pool over the square, a halo round the cube at night */}
      <pointLight ref={shine} position={[0, FLOAT_Y, 0]} color="#ffd9a0" intensity={12} distance={32} decay={1.3} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 0]}>
        <circleGeometry args={[15, 48]} />
        <meshBasicMaterial
          ref={pool}
          map={haloTex}
          color="#ffd88a"
          transparent
          opacity={0.06}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <sprite position={[0, FLOAT_Y, 0]} scale={[11, 11, 1]}>
        <spriteMaterial
          ref={halo}
          map={haloTex}
          color="#ffcf87"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

/** Every bench on the map (the plaza's, the park's, the lake's): see BENCHES, also where people sit. */
export function Benches() {
  return (
    <>
      <Still>
        {BENCHES.map((b, i) => (
          <Bench key={i} x={b.x} z={b.z} rot={b.rot} y={b.y} />
        ))}
      </Still>
    </>
  );
}

function Bench({ x, z, rot, y = 0 }: { x: number; z: number; rot: number; y?: number }) {
  return (
    <group position={[x, y, z]} rotation-y={rot}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[2, 0.12, 0.6]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      <mesh position={[0, 0.8, -0.27]} castShadow>
        <boxGeometry args={[2, 0.5, 0.08]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      {[-0.85, 0.85].map((lx) => (
        <mesh key={lx} position={[lx, 0.22, 0]}>
          <boxGeometry args={[0.1, 0.44, 0.5]} />
          <meshStandardMaterial color="#333" />
        </mesh>
      ))}
    </group>
  );
}

/** The park: a pond with a wavy edge, its water a little below the lawn, a sloping bank, stones round it, lily pads. */
export function Park() {
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    for (let k = 0; k <= 72; k++) {
      const p = pondAt((k / 72) * Math.PI * 2, -0.9);
      if (k) shape.lineTo(p.x - POND.x, -(p.z - POND.z));
      else shape.moveTo(p.x - POND.x, -(p.z - POND.z));
    }
    return {
      water: new THREE.ShapeGeometry(shape, 32),
      bank: slopeRing((a, out) => pondAt(a, out), 0, 0.17, -1.4, -0.75, 72),
    };
  }, []);
  const stones = useMemo(
    () => [0.3, 1.1, 1.9, 2.6, 3.4, 4.3, 5.1, 5.8].map((a, i) => ({ ...pondAt(a, 0.35), s: 0.35 + (i % 3) * 0.12 })),
    [],
  );
  // (the pond's water meets its bank ~0.9 m in from the top edge: the leaves a metre past that, and their size more)
  const pads = useMemo(() => [0.7, 2.3, 3.9, 5.4].map((a, i) => ({ ...pondAt(a, -2.6 - (i % 2) * 0.6), r: 0.45 + (i % 2) * 0.15 })), []);
  return (
    <group>
      <mesh geometry={geo.bank} receiveShadow>
        <meshStandardMaterial color="#7a6a4f" side={THREE.DoubleSide} />
      </mesh>
      {/* (the water well below the lawn: about 60 cm down the bank) */}
      <mesh geometry={geo.water} rotation-x={-Math.PI / 2} position={[POND.x, -0.42, POND.z]}>
        <meshStandardMaterial color="#3d84c6" roughness={0.12} />
      </mesh>
      {stones.map((st, i) => (
        <mesh key={i} position={[st.x, 0.2, st.z]} scale={[st.s, st.s * 0.6, st.s]} rotation-y={i} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#8d8a84" flatShading />
        </mesh>
      ))}
      {pads.map((p, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[p.x, -0.41, p.z]}>
          <circleGeometry args={[p.r, 12, 0.3, Math.PI * 2 - 0.6]} />
          <meshStandardMaterial color="#3f8a3a" />
        </mesh>
      ))}
    </group>
  );
}

/** The caption under the picture. */
const MAYOR_LINES = ["Truy Nã thưởng 500"];
/** The mayor's picture (`size` m wide, on both faces), framed dark, his title on a strip under it (both faces too). */
function MayorBoard({ size }: { size: number }) {
  const tex = useTexture("/city/mayor.jpg");
  tex.colorSpace = THREE.SRGBColorSpace;
  const h = size * (997 / 1024);
  return (
    <group>
      <mesh position={[0, 0, -0.06]}>
        <boxGeometry args={[size + 0.3, h + 0.3, 0.1]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      {/* the picture on both faces (the back one turned round, so it reads the right way from behind) */}
      {[0, 1].map((back) => (
        <mesh key={back} position={[0, 0, back ? -0.12 : 0]} rotation-y={back ? Math.PI : 0}>
          <planeGeometry args={[size, h]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      ))}
      <group position={[0, -h / 2 - 0.65, -0.06]}>
        <mesh>
          <boxGeometry args={[size + 0.3, 0.95, 0.1]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <Sign2 lines={MAYOR_LINES} height={0.75} gap={0.14} bg="#111111" fg="#facc15" />
      </group>
    </group>
  );
}

/** Billboards by the roads: the logo; the one facing the lake, the mayor. */
export function Billboards() {
  const spots: [number, number, number][] = [
    [roadX(0) - ROAD / 2 - 3, edgeZ(1) + 10, Math.PI / 2],
    [edgeX(2) + 10, roadZ(GRID_R) + ROAD / 2 + 3, Math.PI],
    [edgeX(1) + 18, roadZ(0) - ROAD / 2 - 3, 0],
  ];
  return (
    <>
      {spots.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={r}>
          {[-2.2, 2.2].map((px) => (
            <mesh key={px} position={[px, 3, -0.1]} castShadow>
              <boxGeometry args={[0.25, 6, 0.25]} />
              <meshStandardMaterial color="#4b5563" />
            </mesh>
          ))}
          {i === 0 ? (
            <group position={[0, 7.2, 0]}>
              <MayorBoard size={4} />
            </group>
          ) : (
            <group position={[0, 6.6, 0]}>
              <Logo size={4} />
            </group>
          )}
        </group>
      ))}
    </>
  );
}

/* --------------------------------------------------------------------- the track --------------------------------------------------------------------- */

/** A flat strip along the track between two lines of points (closed), at height `y`; `colours`: one per segment, else none. */
function strip(a: Pt[], b: Pt[], y: number, colours?: (i: number) => THREE.Color) {
  const pos: number[] = [];
  const col: number[] = [];
  const n = a.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // two triangles a_i b_i a_j, b_i b_j a_j (each segment its own corners: hard colour changes)
    const quad = [a[i], b[i], a[j], b[i], b[j], a[j]];
    for (const p of quad) pos.push(p.x, y, p.z);
    if (colours) {
      const c = colours(i);
      for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (colours) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  // (the winding may face down on some stretches: both sides drawn)
  return g;
}
/** A line of points pushed out from the centre line past an edge by `by` m. */
const outward = (side: Pt[], by: number) =>
  side.map((e, i) => {
    const m = TRACK.mid[i];
    const k = (TRACK_W / 2 + by) / (TRACK_W / 2);
    return { x: m.x + (e.x - m.x) * k, z: m.z + (e.z - m.z) * k };
  });

/**
 * The race track: a long winding asphalt loop with red-and-white kerbs, a chequered start line, red-and-white barriers
 * both sides (a way in by the gate), the grandstand in the infield with the logo, the gate off the south road.
 */
/** Spectators' shirts. */
const CROWD = ["#ef4444", "#f59e0b", "#3b82f6", "#22c55e", "#f8fafc", "#a855f7", "#ec4899", "#0ea5e9", "#111827", "#facc15"];
const SKIN = ["#f1c9a5", "#e0ac83", "#c68b62", "#f5d6bc"];
const STAND_ROWS = 5;
const STEP_H = 0.5;

/** One grandstand: concrete tiers, a seat strip on each, a crowd (seeded) on most seats, a roof on posts, its name and the logo. */
function Grandstand({ g, seed }: { g: GrandstandT; seed: number }) {
  const rd = (g.d - 1) / STAND_ROWS; // a row's depth (a walkway of 1 m behind the top row)
  const top = STAND_ROWS * STEP_H;
  const rowZ = (i: number) => g.d / 2 - (i + 0.5) * rd;
  const people = useMemo(() => {
    const r = rng(seed);
    const out: { x: number; y: number; z: number; shirt: THREE.Color; skin: THREE.Color }[] = [];
    for (let i = 0; i < STAND_ROWS; i++)
      for (let sx = -g.w / 2 + 0.6; sx < g.w / 2 - 0.4; sx += 0.62)
        if (r() < 0.62)
          out.push({
            x: sx + (r() - 0.5) * 0.12,
            y: (i + 1) * STEP_H,
            z: rowZ(i) - rd * 0.05,
            shirt: new THREE.Color(CROWD[Math.floor(r() * CROWD.length)]),
            skin: new THREE.Color(SKIN[Math.floor(r() * SKIN.length)]),
          });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, seed]);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    people.forEach((p, i) => {
      m.makeTranslation(p.x, p.y + 0.42, p.z);
      bodies.current!.setMatrixAt(i, m);
      bodies.current!.setColorAt(i, p.shirt);
      m.makeTranslation(p.x, p.y + 0.86, p.z);
      heads.current!.setMatrixAt(i, m);
      heads.current!.setColorAt(i, p.skin);
    });
    for (const im of [bodies.current!, heads.current!]) {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  }, [people]);
  const roofY = top + 3;
  return (
    <group position={[g.x, 0, g.z]} rotation-y={g.rot}>
      {/* the plinth it stands on */}
      <mesh position={[0, STAND_LIFT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[g.w + 0.4, STAND_LIFT, g.d + 0.4]} />
        <meshStandardMaterial color="#7c838d" />
      </mesh>
      <group position-y={STAND_LIFT}>
        {/* the tiers: each a step up and back */}
        {Array.from({ length: STAND_ROWS }, (_, i) => (
          <group key={i}>
            <mesh position={[0, ((i + 1) * STEP_H) / 2, rowZ(i)]} castShadow receiveShadow>
              <boxGeometry args={[g.w, (i + 1) * STEP_H, rd]} />
              <meshStandardMaterial color={i % 2 ? "#9ca3af" : "#a8adb5"} />
            </mesh>
            {/* the seat strip, red and white by row */}
            <mesh position={[0, (i + 1) * STEP_H + 0.13, rowZ(i) - rd * 0.12]}>
              <boxGeometry args={[g.w - 0.3, 0.26, 0.42]} />
              <meshStandardMaterial color={i % 2 ? "#f1f5f9" : "#dc2626"} />
            </mesh>
          </group>
        ))}
        {/* the walkway at the top, and the back wall */}
        <mesh position={[0, top / 2, -g.d / 2 + 0.5]} castShadow receiveShadow>
          <boxGeometry args={[g.w, top, 1]} />
          <meshStandardMaterial color="#8b929c" />
        </mesh>
        <mesh position={[0, (roofY + 0.2) / 2, -g.d / 2 + 0.1]} castShadow>
          <boxGeometry args={[g.w, roofY + 0.2, 0.2]} />
          <meshStandardMaterial color="#9aa1ab" />
        </mesh>
        {/* the back: the logo, and the name */}
        <group position={[0, roofY * 0.55, -g.d / 2 - 0.02]} rotation-y={Math.PI}>
          <Logo size={2.6} />
        </group>
        <group position={[-g.w / 4, roofY * 0.55, -g.d / 2 - 0.03]} rotation-y={Math.PI}>
          <Sign lines={[`🏁 ${g.name.toUpperCase()}`]} height={0.8} bg="#111827" fg="#fde047" />
        </group>
        <group position={[g.w / 4, roofY * 0.55, -g.d / 2 - 0.03]} rotation-y={Math.PI}>
          <Sign lines={["RIDE OR DIE"]} height={0.8} bg="#111827" fg="#ffffff" />
        </group>
        {/* the side walls */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[(s * (g.w + 0.2)) / 2, top / 2 + 0.25, 0]} castShadow>
            <boxGeometry args={[0.2, top + 0.5, g.d]} />
            <meshStandardMaterial color="#6b7280" />
          </mesh>
        ))}
        {/* the front rail */}
        <mesh position={[0, STEP_H + 0.55, g.d / 2 - 0.05]}>
          <boxGeometry args={[g.w, 0.06, 0.06]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* the crowd */}
        <instancedMesh frustumCulled={false} ref={bodies} args={[undefined, undefined, people.length]} castShadow>
          {/* (the lighter look: fewer facets, a crowd far off) */}
          <capsuleGeometry args={Q.high ? [0.17, 0.36, 3, 8] : [0.17, 0.36, 2, 6]} />
          <meshStandardMaterial />
        </instancedMesh>
        <instancedMesh frustumCulled={false} ref={heads} args={[undefined, undefined, people.length]}>
          <sphereGeometry args={Q.high ? [0.14, 10, 8] : [0.14, 7, 5]} />
          <meshStandardMaterial />
        </instancedMesh>
        {/* the roof: on posts at the front, sloping down to the back wall; its fascia carries the name and the logo */}
        {[-0.5, -0.17, 0.17, 0.5].map((f) => (
          <mesh key={f} position={[f * (g.w - 0.6), roofY / 2, g.d / 2 - 0.3]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, roofY, 8]} />
            <meshStandardMaterial color="#e5e7eb" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, roofY + 0.35, 0.3]} rotation-x={0.1} castShadow receiveShadow>
          <boxGeometry args={[g.w + 0.6, 0.15, g.d + 0.8]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[0, roofY - 0.05, g.d / 2 + 0.72]}>
          <boxGeometry args={[g.w + 0.6, 0.7, 0.12]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <group position={[-g.w / 4, roofY - 0.05, g.d / 2 + 0.8]}>
          <Sign lines={[`🏁 ${g.name.toUpperCase()}`]} height={0.6} bg="#111827" fg="#fde047" />
        </group>
        <group position={[g.w / 4, roofY - 0.05, g.d / 2 + 0.8]}>
          <Sign lines={["RIDE OR DIE"]} height={0.6} bg="#111827" fg="#ffffff" />
        </group>
        <group position={[0, roofY + 0.05, g.d / 2 + 0.85]}>
          <Logo size={1.2} />
        </group>
      </group>
    </group>
  );
}

/** The leaderboard's face (for now a mock-up: the rows wait for the time trial). */
/** A lap time as m:ss.cc. */
export const fmtLap = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}.${String(Math.floor((ms % 1000) / 10)).padStart(2, "0")}`;

function boardTexture(rows: { name: string; ms: number }[]) {
  const c = document.createElement("canvas");
  c.width = 520;
  c.height = 640;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, "#111827");
  g.addColorStop(1, "#1e1b4b");
  x.fillStyle = g;
  x.fillRect(0, 0, 520, 640);
  x.strokeStyle = "#facc15";
  x.lineWidth = 8;
  x.strokeRect(8, 8, 504, 624);
  x.textAlign = "center";
  x.fillStyle = "#facc15";
  x.font = "bold 44px sans-serif";
  x.fillText("🏆 BẢNG XẾP HẠNG", 260, 70);
  x.fillStyle = "#cbd5e1";
  x.font = "24px sans-serif";
  x.fillText("Đua tính giờ · 1 vòng", 260, 108);
  const medal = ["#facc15", "#e5e7eb", "#d97706"];
  for (let i = 0; i < 10; i++) {
    const y = 150 + i * 46;
    x.fillStyle = i % 2 ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.09)";
    x.fillRect(24, y - 30, 472, 42);
    x.textAlign = "left";
    x.fillStyle = medal[i] ?? "#94a3b8";
    x.font = "bold 26px sans-serif";
    x.fillText(`${i + 1}`, 40, y);
    const r = rows[i];
    x.fillStyle = r ? "#f8fafc" : "#64748b";
    x.font = "24px sans-serif";
    x.fillText(r ? (r.name.length > 16 ? `${r.name.slice(0, 15)}…` : r.name) : "Chưa có ai", 90, y);
    x.textAlign = "right";
    x.fillStyle = r ? "#fde047" : "#64748b";
    x.font = "bold 24px monospace";
    x.fillText(r ? fmtLap(r.ms) : "--:--.--", 480, y);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The round podium in the infield, a step up, the leaderboard on it (its back: the logo). */
export function Podium({ rows = [] }: { rows?: { name: string; ms: number }[] }) {
  const tex = useMemo(() => boardTexture(rows), [rows]);
  // its light, like the plaza's logo: a real one before the board, a warm pool round the podium (no halo: a sprite that close
  // to the board was cut off along its edges)
  const shine = useRef<THREE.PointLight>(null);
  const pool = useRef<THREE.MeshBasicMaterial>(null);
  const glowTex = useMemo(glowTexture, []);
  useFrame((st) => {
    const n = NIGHT.v;
    const breath = 1 + Math.sin(st.clock.elapsedTime * 1.1) * 0.06;
    if (shine.current) shine.current.intensity = (6 + n * 55) * breath;
    if (pool.current) pool.current.opacity = (0.03 + n * 0.25) * breath;
  });
  const bh = (BOARD.w * 640) / 520;
  const by = PODIUM.h + 1.1 + bh / 2;
  return (
    <group position={[PODIUM.x, 0, PODIUM.z]}>
      <mesh position={[0, PODIUM.h / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[PODIUM.r, PODIUM.r + 0.15, PODIUM.h, 48]} />
        <meshStandardMaterial color="#d1d5db" />
      </mesh>
      {/* a red ring on top, chequered edge */}
      <mesh position={[0, PODIUM.h + 0.01, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[PODIUM.r - 0.6, PODIUM.r - 0.15, 48]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      {Q.podiumLight && (
        <pointLight ref={shine} position={[0, by, BOARD.z - PODIUM.z + 2]} color="#ffd9a0" intensity={6} distance={30} decay={1.3} />
      )}
      {/* (on the grass: it reaches well past the podium, which stands over its middle) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]}>
        <circleGeometry args={[13, 48]} />
        <meshBasicMaterial
          ref={pool}
          map={glowTex}
          color="#ffd88a"
          transparent
          opacity={0.03}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <group position={[0, 0, BOARD.z - PODIUM.z]}>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[(sx * (BOARD.w - 0.3)) / 2, (by + bh / 2) / 2, -0.08]} castShadow>
            <boxGeometry args={[0.22, by + bh / 2, 0.22]} />
            <meshStandardMaterial color="#374151" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, by, -0.08]} castShadow>
          <boxGeometry args={[BOARD.w + 0.25, bh + 0.25, 0.14]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh position={[0, by, 0.0]}>
          <planeGeometry args={[BOARD.w, bh]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <group position={[0, by, -0.16]} rotation-y={Math.PI}>
          <Logo size={3} />
        </group>
      </group>
    </group>
  );
}

/** The track's grandstands. */
export function Grandstands() {
  return (
    <>
      {GRANDSTANDS.map((g, i) => (
        <Grandstand key={g.name} g={g} seed={4100 + i * 77} />
      ))}
    </>
  );
}

export function RaceTrack() {
  const geo = useMemo(() => {
    const red = new THREE.Color("#dc2626");
    const white = new THREE.Color("#f8fafc");
    const kerb = (i: number) => (Math.floor(i / 2) % 2 ? red : white);
    return {
      asphalt: strip(TRACK.left, TRACK.right, 0.03),
      kerbL: strip(TRACK.left, outward(TRACK.left, 0.8), 0.035, kerb),
      kerbR: strip(TRACK.right, outward(TRACK.right, 0.8), 0.035, kerb),
    };
  }, []);
  // the barriers: one box per stretch between two points, red and white in turn
  const rails = useMemo(() => {
    const out: { x: number; z: number; len: number; rot: number }[] = [];
    for (const run of BARRIERS)
      for (let i = 0; i + 1 < run.length; i++) {
        const a = run[i];
        const b = run[i + 1];
        out.push({
          x: (a.x + b.x) / 2,
          z: (a.z + b.z) / 2,
          len: Math.hypot(b.x - a.x, b.z - a.z) + 0.08,
          rot: Math.atan2(b.x - a.x, b.z - a.z),
        });
      }
    return out;
  }, []);
  const railRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const red = new THREE.Color("#dc2626");
    const white = new THREE.Color("#f1f5f9");
    rails.forEach((r, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.rot);
      m.compose(new THREE.Vector3(r.x, 0.5, r.z), q, new THREE.Vector3(1, 1, r.len));
      railRef.current!.setMatrixAt(i, m);
      railRef.current!.setColorAt(i, i % 2 ? red : white);
    });
    railRef.current!.instanceMatrix.needsUpdate = true;
    if (railRef.current!.instanceColor) railRef.current!.instanceColor.needsUpdate = true;
  }, [rails]);
  const chequer = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const x = c.getContext("2d")!;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 8; j++) {
        x.fillStyle = (i + j) % 2 ? "#111" : "#fff";
        x.fillRect(i * 32, j * 32, 32, 32);
      }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    return t;
  }, []);
  // the start line: across the track at its start point
  const s0 = TRACK.mid[TRACK_START];
  const s1 = TRACK.mid[(TRACK_START + 1) % TRACK.mid.length];
  const startRot = Math.atan2(s1.x - s0.x, s1.z - s0.z);
  // at night the whole track surface lit evenly (the lamps alongside light it all the way round, no darker stretches)
  const litGeo = useMemo(() => strip(TRACK.left, TRACK.right, 0.045), []);
  const litMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (litMat.current) litMat.current.opacity = NIGHT.v * 0.55;
  });
  return (
    <group>
      <mesh geometry={litGeo}>
        {/* (both sides: the strip's winding faces down on some stretches, as the asphalt's does) */}
        <meshBasicMaterial
          ref={litMat}
          color="#ffe2b0"
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh geometry={geo.asphalt} receiveShadow>
        <meshStandardMaterial color="#26272b" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.kerbL}>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.kerbR}>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      {/* (over the night light laid on the track, which lies at 4.5 cm: the same height and the two flickered) */}
      <group position={[s0.x, 0.06, s0.z]} rotation-y={startRot}>
        <mesh rotation-x={-Math.PI / 2} rotation-z={Math.PI / 2}>
          <planeGeometry args={[1.6, TRACK_W]} />
          <meshBasicMaterial map={chequer} />
        </mesh>
      </group>
      <instancedMesh frustumCulled={false} ref={railRef} args={[undefined, undefined, rails.length]} castShadow>
        <boxGeometry args={[0.3, 0.9, 1]} />
        <meshStandardMaterial color="#ffffff" />
      </instancedMesh>
      {/* the gate: an arch with the track's name, off the south road */}
      <group position={[TRACK_GATE_AT.x, 0.03, TRACK_GATE_AT.z]}>
        {[-5, 5].map((px) => (
          <mesh key={px} position={[px, 2.5, 0]} castShadow>
            <boxGeometry args={[0.6, 5, 0.6]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        ))}
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[10.6, 1.2, 0.6]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <group position={[0, 5.2, 0.32]}>
          <Sign lines={["🏁 Trường đua Ride or Die"]} height={0.9} bg="#111" fg="#fde68a" />
        </group>
      </group>
    </group>
  );
}

/** Where the referee stands: by the track's gate. */
export const TRACK_GATE = { x: TRACK_GATE_AT.x + 6.5, z: TRACK_GATE_AT.z - 1 };

/* --------------------------------------------------------------------- the traffic --------------------------------------------------------------------- */

const CAR_SPEED = 7; // m/s
const BIKE_SPEED = 6; // the delivery riders: a little slower

/**
 * A food delivery rider: a motorbike (two wheels, a body, a seat, handlebars, a headlight), the rider sitting on it in a
 * helmet and a jacket the box's colour, a big delivery box behind; indicators front and back (`blink`'s materials).
 */
/** A headlight's beam on the road: bright near the lamp, fading out ahead and to the sides (drawn once, shared). */
let beamTex: THREE.CanvasTexture | null = null;
function beamTexture() {
  if (beamTex) return beamTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const x = c.getContext("2d")!;
  // an oval glow from the lamp end out to the road ahead, fading to nothing well inside the edges (no hard corners), drawn
  // squeezed sideways so it narrows as it goes. (Laid flat, the canvas's top is the end by the car: the plane's +y turns to
  // −z, back towards the lamp.)
  x.save();
  x.translate(64, 20);
  x.scale(0.5, 1);
  const g = x.createRadialGradient(0, 0, 6, 0, 40, 200);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(255,255,255,0.55)");
  g.addColorStop(0.65, "rgba(255,255,255,0.18)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(-128, -24, 256, 280);
  x.restore();
  // (and a soft fade at every edge, to be sure)
  x.globalCompositeOperation = "destination-in";
  const fx = x.createLinearGradient(0, 0, 128, 0);
  fx.addColorStop(0, "rgba(0,0,0,0)");
  fx.addColorStop(0.2, "rgba(0,0,0,1)");
  fx.addColorStop(0.8, "rgba(0,0,0,1)");
  fx.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = fx;
  x.fillRect(0, 0, 128, 256);
  const fy = x.createLinearGradient(0, 0, 0, 256);
  fy.addColorStop(0, "rgba(0,0,0,1)");
  fy.addColorStop(0.75, "rgba(0,0,0,1)");
  fy.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = fy;
  x.fillRect(0, 0, 128, 256);
  beamTex = new THREE.CanvasTexture(c);
  return beamTex;
}

function DeliveryBike({
  box,
  blink,
  head,
  beam,
}: {
  box: string;
  blink: { left: THREE.Material; right: THREE.Material };
  /** the headlight's glass, and its beam on the road (night) */
  head: THREE.Material;
  beam: THREE.Material;
}) {
  const sitting = useRef<Motion>({ speed: 0, sit: true });
  const label = useMemo(() => ["🍜 GIAO", "ĐỒ ĂN"], []);
  return (
    <group>
      {/* the wheels (front: +z) */}
      {[0.62, -0.62].map((z) => (
        <mesh key={z} position={[0, 0.3, z]} rotation-y={Math.PI / 2} castShadow>
          <torusGeometry args={[0.24, 0.08, 8, 18]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      ))}
      {/* the body, the seat, the front fork and bars */}
      <mesh position={[0, 0.52, 0.05]} castShadow>
        <boxGeometry args={[0.32, 0.32, 1.05]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.72, -0.18]}>
        <boxGeometry args={[0.3, 0.08, 0.55]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 0.72, 0.62]} rotation-x={-0.35}>
        <cylinderGeometry args={[0.03, 0.03, 0.75, 6]} />
        <meshStandardMaterial color="#9ca3af" metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.02, 0.52]}>
        <boxGeometry args={[0.62, 0.04, 0.04]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 0.85, 0.72]} material={head}>
        <boxGeometry args={[0.16, 0.12, 0.04]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 3.2]} material={beam}>
        <planeGeometry args={[2, 4.6]} />
      </mesh>
      {/* indicators: either side, front and back (left: +x) */}
      {[1, -1].flatMap((side) =>
        [0.7, -0.62].map((z) => (
          <mesh key={`${side}${z}`} position={[side * 0.22, 0.82, z]} material={side === 1 ? blink.left : blink.right}>
            <boxGeometry args={[0.08, 0.06, 0.06]} />
          </mesh>
        )),
      )}
      {/* the rider, sitting on the seat */}
      <group position={[0, 0.2, -0.12]} scale={0.95}>
        <Person look={{ shirt: box, pants: "#1f2937", hat: "#f8fafc" }} motion={sitting} />
      </group>
      {/* the delivery box behind, on the rack */}
      <group position={[0, 1.08, -0.62]}>
        <mesh castShadow>
          <boxGeometry args={[0.62, 0.58, 0.55]} />
          <meshStandardMaterial color={box} />
        </mesh>
        <group position={[0, 0, -0.28]} rotation-y={Math.PI}>
          <Sign lines={label} height={0.38} bg={box} fg="#ffffff" />
        </group>
      </group>
    </group>
  );
}

/**
 * The traffic lights at the crossroads: a pole at each corner, its head facing the traffic coming up on that side (on
 * the right, as they drive), red, yellow and green lamps lit by the round; a stop line across each lane coming in.
 */
const LAMP_Y = 5.15; // the top (red) lamp's height
const LAMP_GAP = 0.5; // between the lamps

export function TrafficLights() {
  const H = ROAD / 2 + 1.1;
  // each corner: where, which way its head faces (the traffic it's for comes from there), which way that traffic goes
  const poles: { x: number; z: number; face: number; ns: boolean }[] = [
    { x: H, z: H, face: 0, ns: true }, // for northbound traffic (coming from the south: +z)
    { x: -H, z: -H, face: Math.PI, ns: true }, // southbound
    { x: H, z: -H, face: Math.PI / 2, ns: false }, // westbound (coming from the east: +x)
    { x: -H, z: H, face: -Math.PI / 2, ns: false }, // eastbound
  ];
  const mats = useMemo(
    () =>
      poles.map(() => ({
        red: new THREE.MeshStandardMaterial({ color: "#3b0d0d", emissive: "#ff2d2d", emissiveIntensity: 0, toneMapped: false }),
        yellow: new THREE.MeshStandardMaterial({ color: "#3b2a0d", emissive: "#ffc02d", emissiveIntensity: 0, toneMapped: false }),
        green: new THREE.MeshStandardMaterial({ color: "#0d3b16", emissive: "#2dff6a", emissiveIntensity: 0, toneMapped: false }),
        // the glow round the lit lamp
        glow: new THREE.MeshBasicMaterial({
          color: "#ffffff",
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const glows = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((st) => {
    const lamps = lightsAt(st.clock.elapsedTime);
    poles.forEach((p, i) => {
      const on = p.ns ? lamps.ns : lamps.ew;
      mats[i].red.emissiveIntensity = on === "red" ? 4 : 0;
      mats[i].yellow.emissiveIntensity = on === "yellow" ? 4 : 0;
      mats[i].green.emissiveIntensity = on === "green" ? 4 : 0;
      mats[i].glow.color.set(on === "red" ? "#ff3b3b" : on === "yellow" ? "#ffc83b" : "#3bff7a");
      const g = glows.current[i];
      if (g) g.position.y = LAMP_Y - (on === "red" ? 0 : on === "yellow" ? 1 : 2) * LAMP_GAP;
    });
  });
  return (
    <group position={[LIGHTS.x, 0, LIGHTS.z]}>
      {poles.map((p, i) => (
        <group key={i} position={[p.x, 0.16, p.z]} rotation-y={p.face}>
          <mesh position={[0, 2.3, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.13, 4.6, 8]} />
            <meshStandardMaterial color="#374151" />
          </mesh>
          <mesh position={[0, LAMP_Y - LAMP_GAP, 0]} castShadow>
            <boxGeometry args={[0.6, 1.7, 0.45]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          {(["red", "yellow", "green"] as const).map((c, k) => (
            <group key={c} position={[0, LAMP_Y - k * LAMP_GAP, 0.23]}>
              <mesh material={mats[i][c]}>
                <circleGeometry args={[0.19, 20]} />
              </mesh>
              {/* a little hood over the lamp */}
              <mesh position={[0, 0.2, 0.1]} rotation-x={0.3}>
                <boxGeometry args={[0.46, 0.04, 0.24]} />
                <meshStandardMaterial color="#0b0f19" />
              </mesh>
            </group>
          ))}
          <mesh
            ref={(m) => {
              glows.current[i] = m;
            }}
            position={[0, LAMP_Y, 0.26]}
            material={mats[i].glow}
          >
            <circleGeometry args={[0.45, 20]} />
          </mesh>
        </group>
      ))}
      {/* the stop lines: across the lane coming in, on each side (the right-hand lane) */}
      {[
        [ROAD / 4, ROAD / 2 + 0.4, 0],
        [-ROAD / 4, -ROAD / 2 - 0.4, 0],
        [ROAD / 2 + 0.4, -ROAD / 4, Math.PI / 2],
        [-ROAD / 2 - 0.4, ROAD / 4, Math.PI / 2],
      ].map(([x, z, r], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} rotation-z={r} position={[x, 0.035, z]}>
          <planeGeometry args={[ROAD / 2 - 0.3, 0.4]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      ))}
    </group>
  );
}

/** Where every car is now (for bumping the player), its heading and speed: written by the cars each frame. */
export const CAR_SPOTS: { x: number; z: number }[] = ROUTES.map(() => ({ x: 1e9, z: 1e9 }));
export const CAR_HEADS: number[] = ROUTES.map(() => 0);
export const CAR_SPEEDS: number[] = ROUTES.map(() => 0);
/** A car held still (a passenger getting out): true while it is. */
export const CAR_HOLD: boolean[] = ROUTES.map(() => false);
/**
 * The player as the traffic sees them: not there at all (`ghost`: asleep, up high, a passenger), on a bike (`riding`:
 * waited for and honked at, never run into); and the last time a car ran them down (`seq` goes up; which way they're
 * flung, to the roadside).
 */
export const ME_ON_ROAD = { ghost: false, riding: false, car: -1, ranRed: false };
export const KNOCK = { seq: 0, dx: 0, dz: 0 };
/**
 * A delivery: one of the riders (its number), off its round to fetch an order from a shop and bring it to the player
 * (the nearest road to them): to the shop, two seconds there picking it up, to the player, waiting for them (following
 * if they move off), then back to its round. The game starts it and hears how it's going (`onStage`), and when the
 * player's reached it (`onHanded`); it can call it off (`stage = "back"`).
 */
export type Errand = {
  bike: number;
  stage: "toShop" | "pickup" | "toYou" | "waiting" | "back";
  shop: { x: number; z: number };
  path: { x: number; z: number }[];
  d: number;
  until: number;
  /** where round its route it joins again, coming back */
  rejoin: number;
  /** where it's heading for the player (to see if they've moved off) */
  drop: { x: number; z: number };
  /** the shop's door (it pulls in on that side of the road to pick up) */
  door: { x: number; z: number };
};
export const DELIVERY: { e: Errand | null; onStage?: (stage: Errand["stage"]) => void; onHanded?: () => void } = { e: null };
/** The riders' numbers (their routes), for picking the one nearest a shop. */
export const RIDERS = ROUTES.map((r, i) => (r.kind === "bike" ? i : -1)).filter((i) => i >= 0);
const PICKUP_MS = 2000;
/** A rider out on a delivery: 25% quicker than on its round, riding this far right of the road's middle (its lane). */
const ERRAND_SPEED = BIKE_SPEED * 1.25;
const ERRAND_LANE = 2.5;
const ERRAND_KERB = 4.3;
/** A rider stopped at the kerb (picking up an order, or waiting for the player): no one's in its way. */
const atKerb = (j: number) => DELIVERY.e?.bike === j && (DELIVERY.e.stage === "pickup" || DELIVERY.e.stage === "waiting");
/** How near (m) the player comes to the rider to take the order; how far they may move off before it follows. */
const HAND_REACH = 3;
const FOLLOW_AFTER = 8;

/** A rider's way from where it is to a spot, along the town's roads' middle lines (it rides its lane beside them). */
export function riderPath(from: { x: number; z: number }, to: { x: number; z: number }) {
  return roundCorners(townRoute(from, to), TURN_R);
}
/** How wide (m) a turn is taken on a way found through the town (its middle line: a lane's ±2.5 m either side). */
const TURN_R = 6;
/** A way's corners rounded off: each a curve (a few points) from `r` m before it to `r` m after (less on a short leg). */
function roundCorners(pts: { x: number; z: number }[], r: number) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let k = 1; k < pts.length - 1; k++) {
    const a = pts[k - 1];
    const b = pts[k];
    const c = pts[k + 1];
    const l1 = Math.hypot(b.x - a.x, b.z - a.z);
    const l2 = Math.hypot(c.x - b.x, c.z - b.z);
    const ux = (b.x - a.x) / (l1 || 1);
    const uz = (b.z - a.z) / (l1 || 1);
    const wx = (c.x - b.x) / (l2 || 1);
    const wz = (c.z - b.z) / (l2 || 1);
    // (straight on: nothing to round)
    if (ux * wx + uz * wz > 0.99) {
      out.push(b);
      continue;
    }
    const t = Math.min(r, l1 / 2, l2 / 2);
    const p1 = { x: b.x - ux * t, z: b.z - uz * t };
    const p2 = { x: b.x + wx * t, z: b.z + wz * t };
    for (let q = 0; q <= 8; q++) {
      const f = q / 8;
      const m = 1 - f;
      out.push({ x: m * m * p1.x + 2 * m * f * b.x + f * f * p2.x, z: m * m * p1.z + 2 * m * f * b.z + f * f * p2.z });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Along a path (points) `d` m: where, and which way it faces. */
function along(path: { x: number; z: number }[], d: number) {
  for (let k = 0; k < path.length - 1; k++) {
    const a = path[k];
    const b = path[k + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (d <= len || k === path.length - 2) {
      const f = len ? Math.max(0, Math.min(1, d / len)) : 1;
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, heading: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    d -= len;
  }
  const p = path[path.length - 1] ?? { x: 0, z: 0 };
  return { x: p.x, z: p.z, heading: 0 };
}
/**
 * Riding `lane` m right of a path's middle line, `d` m along: where, and which way it faces. Its heading's taken across
 * a few metres (not from the one short piece it's on), so round a bend both turn smoothly, not a piece at a time.
 */
function laneAt(path: { x: number; z: number }[], d: number, lane: number) {
  const c = along(path, d);
  const a = along(path, d - 1.5);
  const b = along(path, d + 1.5);
  const h = Math.hypot(b.x - a.x, b.z - a.z) > 0.2 ? Math.atan2(b.x - a.x, b.z - a.z) : c.heading;
  return { x: c.x - Math.cos(h) * lane, z: c.z + Math.sin(h) * lane, heading: h };
}
const pathLen = (path: { x: number; z: number }[]) =>
  path.slice(1).reduce((t, p, k) => t + Math.hypot(p.x - path[k].x, p.z - path[k].z), 0);
/** The spot round a route nearest a point (as 0–1 round it). */
function nearestOnRoute(rt: (typeof ROUTES)[number], x: number, z: number) {
  let best = 0;
  let bd = Infinity;
  const n = Math.ceil(rt.total / 2);
  for (let k = 0; k < n; k++) {
    const q = carAt(rt, k / n);
    const d = (q.x - x) ** 2 + (q.z - z) ** 2;
    if (d < bd) {
      bd = d;
      best = k / n;
    }
  }
  return best;
}

/** The rider out on a delivery called back to its round (the order taken, or given up on). */
export function riderGoBack() {
  const e = DELIVERY.e;
  if (!e || e.stage === "back") return;
  const rt = ROUTES[e.bike];
  const here = CAR_SPOTS[e.bike];
  e.rejoin = nearestOnRoute(rt, here.x, here.z);
  e.path = riderPath(here, carAt(rt, e.rejoin));
  e.d = 0;
  e.stage = "back";
}

/** How long (s) a car waits for the player to get out of its way, before driving on. */
const WAIT_MAX = 5;
/** How long (ms) its headlights flash at them. */
const FLASH_MS = 1100;
/** After that, how long (ms) it drives on, through where they stand. */
const RAM_MS = 4000;
const LOOK_AHEAD = 7; // m: how far ahead along its lane a car looks for someone in the road
const IN_WAY = 2.4; // m: that near its lane is in its way (a little more than the 2.3 m it keeps the player off it)
const BRAKE = 9; // m/s², slowing down; and speeding up again
const SIGNAL_AHEAD = 16; // m: how far ahead a car looks for a turn, to put its indicator on

/**
 * A car driving round its route at its own pace: it looks ahead along its lane and, the player standing in the way, slows
 * to a stop and waits for them to get out of the road (after a second: two honks and a flash of its lights); after WAIT_MAX s it drives on
 * and knocks them to the roadside. Each phone drives its own traffic (nobody else's player stops it).
 */
function Car({
  colour,
  at,
  rt,
  i,
  player,
  sky,
}: {
  colour: string;
  at: number;
  rt: (typeof ROUTES)[number];
  i: number;
  player: MutableRefObject<THREE.Vector3>;
  sky: MutableRefObject<Sky>;
}) {
  const g = useRef<THREE.Group>(null);
  // the headlights: lit a little by day, dipped beams (a pool of light on the road ahead) at night
  const head = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fffbe6", emissive: "#fff3c4", emissiveIntensity: 1 }), []);
  const beam = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: beamTexture(),
        color: "#fff1c9",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const s = useRef(at); // where round its route (0–1)
  const v = useRef(CAR_SPEED);
  // how long the player's been in its way (s), the last second it honked, until when it drives on regardless (ms)
  const wait = useRef(0);
  const honked = useRef(0);
  const ram = useRef(0);
  // its headlights flashing at them, till when (ms)
  const flash = useRef(0);
  // a rider out with the player's order: a tag over it; how far right of the road's middle it rides (its lane, or the
  // other one, overtaking), and where it's heading for
  const tag = useRef<THREE.Group>(null);
  // its heading as drawn (eased with the player aboard)
  const smooth = useRef(0);
  const lane = useRef(ERRAND_LANE);
  const laneTo = useRef(ERRAND_LANE);
  // the indicators: amber, lit in turn (blinking) on the side it's about to turn to
  const blink = useMemo(
    () => ({
      left: new THREE.MeshStandardMaterial({ color: "#7c4a03", emissive: "#ffb020", emissiveIntensity: 0 }),
      right: new THREE.MeshStandardMaterial({ color: "#7c4a03", emissive: "#ffb020", emissiveIntensity: 0 }),
    }),
    [],
  );
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const total = rt.total;
    // off on a delivery (a rider only): along its own way, not its round
    const e = DELIVERY.e;
    if (e && e.bike === i) {
      const now = performance.now();
      const pl = player.current;
      const here = CAR_SPOTS[i];
      const go = (to: { x: number; z: number }, stage: Errand["stage"]) => {
        laneTo.current = ERRAND_LANE;
        e.path = riderPath(here, to);
        e.d = 0;
        e.stage = stage;
        DELIVERY.onStage?.(stage);
      };
      if (e.stage === "pickup" && now > e.until) {
        const t = nearestTownRoad(pl.x, pl.z);
        e.drop = { x: t.x, z: t.z };
        go(e.drop, "toYou");
      }
      // (on the way to them, or waiting: they've moved off a good way, after them)
      if (e.stage === "toYou" || e.stage === "waiting") {
        const t = nearestTownRoad(pl.x, pl.z);
        if (Math.hypot(t.x - e.drop.x, t.z - e.drop.z) > FOLLOW_AFTER) {
          e.drop = { x: t.x, z: t.z };
          go(e.drop, "toYou");
        }
      }
      // (reached: theirs)
      if (e.stage === "waiting" && Math.hypot(pl.x - here.x, pl.z - here.z) < HAND_REACH) {
        DELIVERY.onHanded?.();
        riderGoBack();
      }
      const moving = e.stage === "toShop" || e.stage === "toYou" || e.stage === "back";
      // (its lane: the right one, beside the road's middle; something slow in it ahead: round it on the other side if
      // nothing's coming that way, else held behind it; past it, back to the right. Red lights: straight through)
      const c = along(e.path, e.d);
      const fx = Math.sin(c.heading);
      const fz = Math.cos(c.heading);
      const rx = -Math.cos(c.heading);
      const rz = Math.sin(c.heading);
      const inLane = (lat: number, from: number, to: number, width: number) =>
        CAR_SPOTS.some((q, j) => {
          if (j === i) return false;
          const ax = q.x - c.x;
          const az = q.z - c.z;
          const f = ax * fx + az * fz;
          return f > from && f < to && Math.abs(ax * rx + az * rz - lat) < width;
        });
      let hold = false;
      if (moving) {
        if (Math.abs(laneTo.current) > ERRAND_LANE) laneTo.current = ERRAND_LANE;
        if (inLane(lane.current, 1.5, 7, 1.4)) {
          if (!inLane(-ERRAND_LANE, -3, 18, 1.6)) laneTo.current = -ERRAND_LANE;
          else hold = true;
        } else if (laneTo.current < 0 && !inLane(ERRAND_LANE, -4, 5, 1.4)) laneTo.current = ERRAND_LANE;
      } else {
        // (on the side of the road the shop's on, picking up; the player's side, waiting for them)
        const t = e.stage === "pickup" ? e.door : pl;
        laneTo.current = ERRAND_KERB * ((t.x - c.x) * rx + (t.z - c.z) * rz >= 0 ? 1 : -1);
      }
      // (stopped, picking up or waiting: pulled in to the kerb, out of everyone's way)
      lane.current += THREE.MathUtils.clamp(laneTo.current - lane.current, -3 * dt, 3 * dt);
      v.current = moving && !hold ? Math.min(ERRAND_SPEED, v.current + BRAKE * 0.6 * dt) : Math.max(0, v.current - BRAKE * 1.6 * dt);
      if (moving) {
        e.d += v.current * dt;
        if (e.d >= pathLen(e.path)) {
          if (e.stage === "toShop") {
            e.stage = "pickup";
            e.until = now + PICKUP_MS;
            DELIVERY.onStage?.("pickup");
          } else if (e.stage === "toYou") {
            e.stage = "waiting";
            DELIVERY.onStage?.("waiting");
          } else {
            // back on its round, where it joined it
            s.current = e.rejoin;
            DELIVERY.e = null;
          }
        }
      }
      const p = DELIVERY.e ? laneAt(e.path, e.d, lane.current) : carAt(rt, s.current);
      g.current!.position.set(p.x, 0.02, p.z);
      g.current!.rotation.y = p.heading;
      g.current!.visible = isNear(st.camera, p.x, p.z, near() + 15);
      if (tag.current) tag.current.visible = !!DELIVERY.e && e.stage !== "back";
      CAR_SPOTS[i].x = p.x;
      CAR_SPOTS[i].z = p.z;
      CAR_HEADS[i] = p.heading;
      CAR_SPEEDS[i] = v.current;
      return;
    }
    if (tag.current) tag.current.visible = false;
    // is the player in the way? within IN_WAY m of the lane, from the car's front out to LOOK_AHEAD m, or just in front of
    // its bonnet (on a bend the lane ahead swings away from where the car's nose is going); not while it's driving on
    // through them, nor while they're not there at all
    const pl = player.current;
    const now = performance.now();
    let blocked = false;
    if (!ME_ON_ROAD.ghost && now > ram.current) {
      for (let d = 1.5; d <= LOOK_AHEAD; d += 0.75) {
        const q = carAt(rt, s.current + d / total);
        if (Math.hypot(q.x - pl.x, q.z - pl.z) < IN_WAY) {
          blocked = true;
          break;
        }
      }
      const c0 = carAt(rt, s.current);
      const ax = pl.x - c0.x;
      const az = pl.z - c0.z;
      if (!blocked && Math.hypot(ax, az) < 3 && ax * Math.sin(c0.heading) + az * Math.cos(c0.heading) > 0) blocked = true;
    }
    // waited on them: after a second, two honks and a flash of its headlights (once); past WAIT_MAX, on it goes (a rider's
    // only ever waited for)
    if (blocked) {
      wait.current += dt;
      if (wait.current >= 1 && !honked.current) {
        honked.current = 1;
        const here0 = carAt(rt, s.current);
        const vol = Math.max(0, 1 - Math.hypot(here0.x - pl.x, here0.z - pl.z) / 40);
        honk(rt.kind, vol);
        setTimeout(() => honk(rt.kind, vol), 380);
        flash.current = now + FLASH_MS;
      }
      if (wait.current >= WAIT_MAX && !ME_ON_ROAD.riding) {
        ram.current = now + RAM_MS;
        blocked = false;
      }
    } else if (now > ram.current) {
      wait.current = 0;
      honked.current = 0;
    }
    // driving on through them: reaching them, a car knocks them to the roadside (to the side of the lane they're on); a
    // motorbike only shoves them along out of its way
    if (now < ram.current && !ME_ON_ROAD.ghost && rt.kind === "car") {
      const h0 = carAt(rt, s.current);
      // (within reach of its bumper: the player's kept 2.3 m off a car's middle, so a little more than that)
      if (Math.hypot(h0.x - pl.x, h0.z - pl.z) < 2.8) {
        const rx = -Math.cos(h0.heading);
        const rz = Math.sin(h0.heading);
        const side = (pl.x - h0.x) * rx + (pl.z - h0.z) * rz >= 0 ? 1 : -1;
        Object.assign(KNOCK, { seq: KNOCK.seq + 1, dx: rx * side, dz: rz * side });
        ram.current = now + 900;
      }
    }
    // a passenger getting out: held still
    if (CAR_HOLD[i]) blocked = true;
    // a car ahead in its lane (queueing at the lights, or just slower): keep back from it
    if (!blocked)
      for (let d = 3; d <= 6.5 && !blocked; d += 0.7) {
        const q = carAt(rt, s.current + d / total);
        for (let j = 0; j < CAR_SPOTS.length; j++)
          if (j !== i && !atKerb(j) && Math.hypot(CAR_SPOTS[j].x - q.x, CAR_SPOTS[j].z - q.z) < 1.6) {
            blocked = true;
            break;
          }
      }
    // the traffic lights: not yet in the crossroads, about to drive into it, its way not green: stop at the line (not
    // with the player aboard: they're in a hurry, it runs the red)
    const here = carAt(rt, s.current);
    const aboard = ME_ON_ROAD.car === i;
    // (with the player aboard: crossing on a red, noted (a once-only quest))
    if (aboard && inLights(here.x, here.z)) {
      const lamps = lightsAt(st.clock.elapsedTime);
      const ns = Math.abs(Math.cos(here.heading)) > Math.abs(Math.sin(here.heading));
      if ((ns ? lamps.ns : lamps.ew) === "red") ME_ON_ROAD.ranRed = true;
    }
    if (!blocked && !aboard && !inLights(here.x, here.z)) {
      const lamps = lightsAt(st.clock.elapsedTime);
      for (let d = 2.2; d <= 5; d += 0.4) {
        const q = carAt(rt, s.current + d / total);
        if (inLights(q.x, q.z)) {
          // (its way: mostly along z, north–south; else east–west)
          const ns = Math.abs(Math.cos(here.heading)) > Math.abs(Math.sin(here.heading));
          if ((ns ? lamps.ns : lamps.ew) !== "green") blocked = true;
          break;
        }
      }
    }
    const top = (rt.kind === "bike" ? BIKE_SPEED : CAR_SPEED) * (aboard ? 1.25 : 1);
    v.current = blocked ? Math.max(0, v.current - BRAKE * 1.6 * dt) : Math.min(top, v.current + BRAKE * 0.5 * dt);
    s.current = (s.current + (v.current * dt) / total) % 1;
    const p = carAt(rt, s.current);
    // (with the player aboard: its heading eased round the bends, not turned a corner piece at a time)
    if (aboard) {
      const dh = Math.atan2(Math.sin(p.heading - smooth.current), Math.cos(p.heading - smooth.current));
      smooth.current += dh * Math.min(1, dt * 6);
    } else smooth.current = p.heading;
    g.current!.position.set(p.x, 0.02, p.z);
    g.current!.rotation.y = smooth.current;
    g.current!.visible = isNear(st.camera, p.x, p.z, near() + 15);
    CAR_SPOTS[i].x = p.x;
    CAR_SPOTS[i].z = p.z;
    CAR_HEADS[i] = smooth.current;
    CAR_SPEEDS[i] = v.current;
    // a turn coming up (its heading swinging by more than ~35° in the next 16 m): blink that side
    const ahead = carAt(rt, s.current + SIGNAL_AHEAD / total).heading;
    const turn = Math.atan2(Math.sin(ahead - p.heading), Math.cos(ahead - p.heading));
    // (its heading growing turns it towards +x on the map: its left, as it faces +z at heading 0)
    const on = Math.floor(st.clock.elapsedTime * 3) % 2 === 0;
    const n = sky.current.night;
    // (flashing at the player: on full and off, a few times)
    const flashing = now < flash.current && Math.floor((flash.current - now) / 170) % 2 === 0;
    head.emissiveIntensity = flashing ? 9 : 1 + n * 3;
    beam.opacity = flashing ? 0.9 : n * 0.6;
    blink.left.emissiveIntensity = turn > 0.6 && on ? 2.2 : 0;
    blink.right.emissiveIntensity = turn < -0.6 && on ? 2.2 : 0;
  });
  if (rt.kind === "bike")
    return (
      <group ref={g}>
        <DeliveryBike box={colour} blink={blink} head={head} beam={beam} />
        <group ref={tag} visible={false}>
          <Label text="🛵 Đơn của bạn" y={2.3} height={0.5} bg="#16a34a" fg="#ffffff" />
        </group>
      </group>
    );
  return (
    <group ref={g}>
      {/* the body and the cabin: rounded off (not bare boxes) */}
      <RoundedBox args={[1.8, 0.7, 4]} radius={0.26} smoothness={3} position={[0, 0.65, 0]} castShadow>
        <meshStandardMaterial color={colour} metalness={0.3} roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[1.6, 0.62, 2.1]} radius={0.24} smoothness={3} position={[0, 1.22, -0.2]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.2} />
      </RoundedBox>
      {[-0.85, 0.85].flatMap((x) =>
        [-1.3, 1.3].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.35, z]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.35, 0.35, 0.3, 12]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        )),
      )}
      {/* the indicators at its four corners (left: +x, as it faces +z) */}
      {[1, -1].flatMap((side) =>
        [2.01, -2.01].map((z) => (
          <mesh key={`${side}${z}`} position={[side * 0.78, 0.72, z]} material={side === 1 ? blink.left : blink.right}>
            <boxGeometry args={[0.22, 0.14, 0.06]} />
          </mesh>
        )),
      )}
      {/* the dipped beams on the road ahead (night) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 5.2]} material={beam}>
        <planeGeometry args={[3.4, 6.5]} />
      </mesh>
      {/* headlights (front: +z, its heading) */}
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.7, 2.01]}>
          <planeGeometry args={[0.4, 0.2]} />
          <primitive object={head} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

/** How many police cars patrol the town (each with its spot after the route cars' in CAR_SPOTS). */
const PATROLS = 2;
for (let k = 0; k < PATROLS; k++) {
  CAR_SPOTS.push({ x: 1e9, z: 1e9 });
  CAR_HEADS.push(0);
  CAR_SPEEDS.push(0);
  CAR_HOLD.push(false);
}
/** The town's crossroads (where a patrol may head for next). */
const CROSSROADS = Array.from({ length: (GRID_C + 1) * (GRID_R + 1) }, (_, k) => ({
  x: roadX(k % (GRID_C + 1)),
  z: roadZ(Math.floor(k / (GRID_C + 1))),
}));

/** The police cars' numbers (in CAR_SPOTS), for giving the player a lift too. */
export const PATROL_IDS = Array.from({ length: PATROLS }, (_, k) => ROUTES.length + k);

/**
 * A police car on patrol: white with a blue stripe, its light bar flashing red and blue; off to one crossroads after
 * another (picked at random: in time, every street). Always by the rules: in its lane, queueing behind whatever's ahead,
 * stopping at red lights, waiting for the player if they're in the road. It gives the player a lift (held still for
 * them to get out), never any quicker for it.
 */
function Patrol({ k, player, sky }: { k: number; player: MutableRefObject<THREE.Vector3>; sky: MutableRefObject<Sky> }) {
  const i = ROUTES.length + k;
  const g = useRef<THREE.Group>(null);
  const start = CROSSROADS[(k * 7 + 3) % CROSSROADS.length];
  const path = useRef<{ x: number; z: number }[]>([start, start]);
  const d = useRef(0);
  const v = useRef(0);
  const lane = useRef(ERRAND_LANE);
  const red = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7f1d1d", emissive: "#ff1a1a", emissiveIntensity: 0 }), []);
  const blue = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1e3a8a", emissive: "#2f6bff", emissiveIntensity: 0 }), []);
  // headlights (dipped beams on the road at night) and indicators, as every car has
  const head = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fffbe6", emissive: "#fff3c4", emissiveIntensity: 1 }), []);
  const beam = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: beamTexture(),
        color: "#fff1c9",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const blink = useMemo(
    () => ({
      left: new THREE.MeshStandardMaterial({ color: "#7c4a03", emissive: "#ffb020", emissiveIntensity: 0 }),
      right: new THREE.MeshStandardMaterial({ color: "#7c4a03", emissive: "#ffb020", emissiveIntensity: 0 }),
    }),
    [],
  );
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    // (there: off to another crossroads)
    if (d.current >= pathLen(path.current)) {
      const here = CAR_SPOTS[i].x < 1e8 ? CAR_SPOTS[i] : start;
      let next = CROSSROADS[Math.floor(Math.random() * CROSSROADS.length)];
      if (Math.hypot(next.x - here.x, next.z - here.z) < 20) next = CROSSROADS[(CROSSROADS.indexOf(next) + 5) % CROSSROADS.length];
      path.current = roundCorners(townRoute(here, next), TURN_R);
      d.current = 0;
    }
    const c = along(path.current, d.current);
    const fx = Math.sin(c.heading);
    const fz = Math.cos(c.heading);
    const rx = -Math.cos(c.heading);
    const rz = Math.sin(c.heading);
    const inLane = (lat: number, from: number, to: number, width: number) =>
      CAR_SPOTS.some((q, j) => {
        if (j === i) return false;
        const ax = q.x - c.x;
        const az = q.z - c.z;
        const f = ax * fx + az * fz;
        return f > from && f < to && Math.abs(ax * rx + az * rz - lat) < width;
      });
    // the player in the road ahead: waited for
    const pl = player.current;
    const ax = pl.x - c.x;
    const az = pl.z - c.z;
    const pf = ax * fx + az * fz;
    let hold = !ME_ON_ROAD.ghost && pf > 0 && pf < 7 && Math.abs(ax * rx + az * rz - ERRAND_LANE) < IN_WAY;
    // (something ahead in its lane: behind it; a passenger getting out: held still)
    if (!hold && inLane(ERRAND_LANE, 1.5, 7, 1.4)) hold = true;
    if (CAR_HOLD[i]) hold = true;
    // (the lights: not yet in the crossroads, about to drive into it, its way not green: stop at the line)
    if (!hold && !inLights(c.x, c.z)) {
      const lamps = lightsAt(st.clock.elapsedTime);
      for (let dd = 2.2; dd <= 5; dd += 0.4) {
        const q = along(path.current, d.current + dd);
        if (inLights(q.x, q.z)) {
          const ns = Math.abs(Math.cos(c.heading)) > Math.abs(Math.sin(c.heading));
          if ((ns ? lamps.ns : lamps.ew) !== "green") hold = true;
          break;
        }
      }
    }
    v.current = hold ? Math.max(0, v.current - BRAKE * 1.6 * dt) : Math.min(CAR_SPEED, v.current + BRAKE * 0.5 * dt);
    d.current += v.current * dt;
    const p = laneAt(path.current, d.current, lane.current);
    const { x, z } = p;
    const grp = g.current!;
    grp.rotation.y = p.heading;
    grp.position.set(x, 0.02, z);
    grp.visible = isNear(st.camera, x, z, near() + 15);
    CAR_SPOTS[i].x = x;
    CAR_SPOTS[i].z = z;
    CAR_HEADS[i] = grp.rotation.y;
    CAR_SPEEDS[i] = v.current;
    // the light bar: red and blue by turns, quick; brighter at night
    const on = Math.floor(st.clock.elapsedTime * 4) % 2 === 0;
    const n = sky.current.night;
    const glow = 2.5 + n * 4;
    red.emissiveIntensity = on ? glow : 0.2;
    blue.emissiveIntensity = on ? 0.2 : glow;
    // headlights; a turn coming up along its way (its heading swinging by more than ~35° in the next 16 m): that side blinks
    head.emissiveIntensity = 1 + n * 3;
    beam.opacity = n * 0.6;
    const ahead = along(path.current, d.current + SIGNAL_AHEAD).heading;
    const turn = Math.atan2(Math.sin(ahead - p.heading), Math.cos(ahead - p.heading));
    const tick = Math.floor(st.clock.elapsedTime * 3) % 2 === 0;
    blink.left.emissiveIntensity = turn > 0.6 && tick ? 2.2 : 0;
    blink.right.emissiveIntensity = turn < -0.6 && tick ? 2.2 : 0;
  });
  return (
    <group ref={g}>
      <RoundedBox args={[1.8, 0.7, 4.2]} radius={0.26} smoothness={3} position={[0, 0.65, 0]} castShadow>
        <meshStandardMaterial color="#f8fafc" metalness={0.3} roughness={0.45} />
      </RoundedBox>
      {/* the blue stripe down each side */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.905, 0.62, 0]}>
          <boxGeometry args={[0.02, 0.16, 3.6]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
      ))}
      <RoundedBox args={[1.6, 0.62, 2.1]} radius={0.24} smoothness={3} position={[0, 1.22, -0.2]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.2} />
      </RoundedBox>
      {/* the light bar on the roof: red on one side, blue on the other */}
      <mesh position={[0, 1.58, -0.2]}>
        <boxGeometry args={[1.2, 0.08, 0.32]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[-0.32, 1.7, -0.2]} material={red}>
        <boxGeometry args={[0.52, 0.16, 0.3]} />
      </mesh>
      <mesh position={[0.32, 1.7, -0.2]} material={blue}>
        <boxGeometry args={[0.52, 0.16, 0.3]} />
      </mesh>
      {[-0.85, 0.85].flatMap((x) =>
        [-1.3, 1.3].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.35, z]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.35, 0.35, 0.3, 12]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        )),
      )}
      {/* the indicators at its four corners (left: +x, as it faces +z) */}
      {[1, -1].flatMap((side) =>
        [2.11, -2.11].map((z) => (
          <mesh key={`${side}${z}`} position={[side * 0.78, 0.72, z]} material={side === 1 ? blink.left : blink.right}>
            <boxGeometry args={[0.22, 0.14, 0.06]} />
          </mesh>
        )),
      )}
      {/* headlights (front: +z), the dipped beams on the road ahead at night */}
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.7, 2.11]} material={head}>
          <planeGeometry args={[0.4, 0.2]} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 5.3]} material={beam}>
        <planeGeometry args={[3.4, 6.5]} />
      </mesh>
    </group>
  );
}

export function Traffic({ player, sky }: { player: MutableRefObject<THREE.Vector3>; sky: MutableRefObject<Sky> }) {
  return (
    <>
      {ROUTES.map((rt, i) => (
        <Car key={i} i={i} colour={rt.colour} at={rt.at} rt={rt} player={player} sky={sky} />
      ))}
      {Array.from({ length: PATROLS }, (_, k) => (
        <Patrol key={`p${k}`} k={k} player={player} sky={sky} />
      ))}
    </>
  );
}

/* ----------------------------------------------------------------------- the people ----------------------------------------------------------------------- */

/** One of the few walking round a block. */
function Walker({ w, look }: { w: (typeof WALKERS)[number]; look: Look }) {
  const g = useRef<THREE.Group>(null);
  const motion = useRef<Motion>({ speed: w.speed });
  useFrame((st) => {
    const side = walkAt(w, 0).side;
    const p = walkAt(w, w.at + (st.clock.elapsedTime * w.speed) / side);
    g.current!.position.set(p.x, 0.16, p.z);
    g.current!.rotation.y = p.heading;
    g.current!.visible = isNear(st.camera, p.x, p.z);
  });
  return (
    <group ref={g}>
      <Person look={look} motion={motion} phase={w.at * 10} />
    </group>
  );
}

/** One strolling round the big lake, on the sand. */
function LakeWalker({ w, look, i }: { w: (typeof LAKE_WALKERS)[number]; look: Look; i: number }) {
  const g = useRef<THREE.Group>(null);
  const motion = useRef<Motion>({ speed: w.speed });
  useFrame((st) => {
    const p = lakeWalkAt(w, st.clock.elapsedTime);
    g.current!.position.set(p.x, 0.02, p.z);
    g.current!.rotation.y = p.heading;
    g.current!.visible = isNear(st.camera, p.x, p.z);
  });
  return (
    <group ref={g}>
      <Person look={look} motion={motion} phase={i * 2.3} />
    </group>
  );
}

export function Walkers() {
  return (
    <>
      {WALKERS.map((w, i) => (
        <Walker key={i} w={w} look={WALKER_LOOKS[i % WALKER_LOOKS.length]} />
      ))}
      {LAKE_WALKERS.map((w, i) => (
        <LakeWalker key={`lake${i}`} w={w} i={i} look={LAKE_LOOKS[i % LAKE_LOOKS.length]} />
      ))}
    </>
  );
}

/** Those strolling round the lake: in light summer clothes, two women and two men. */
const LAKE_LOOKS: Look[] = [
  { shirt: "#fde68a", pants: "#f8fafc", hair: "#1f1a17", body: "female", hairdo: "long", bottom: "skirt" },
  { shirt: "#38bdf8", pants: "#475569", hair: "#3b2417", hat: "#f8fafc" },
  {
    shirt: "#f472b6",
    pants: "#1f2937",
    hair: "#6b4226",
    body: "female",
    hairdo: "braids",
    tie: "#fde68a",
    top: "crop",
    bottom: "miniskirt",
  },
  { shirt: "#f8fafc", pants: "#a16207", hair: "#111" },
];

/** Each door's keeper, dressed for the job (about half of them women). */
const KEEPER_LOOKS: Record<BuildingId, Look> = {
  club: { shirt: "#111111", pants: "#1e3a8a", hair: "#9ca3af" }, // the club's head: a black leather jacket, jeans, going grey
  hall: { shirt: "#1e3a5f", pants: "#1e3a5f", hair: "#2b2b2b" }, // the mayor: a navy suit
  board: { shirt: "#facc15", pants: "#1e40af", hair: "#3b2417", body: "female", hairdo: "braids", tie: "#ef4444" },
  photo: { shirt: "#e7d3b0", pants: "#78350f", hair: "#1f1a17", body: "female", hairdo: "long" },
  post: { shirt: "#f59e0b", pants: "#1f2937", hat: "#facc15" }, // the postman: post-office yellow
  arcade: { shirt: "#7c3aed", pants: "#111827", hair: "#be185d", body: "female", hairdo: "long", bottom: "miniskirt" },
  clinic: { shirt: "#f8fafc", pants: "#f8fafc", hair: "#1f1a17", body: "female", hairdo: "long", bottom: "skirt", hat: "#f8fafc" }, // the nurse
  fuel: { shirt: "#1d4ed8", pants: "#1e3a8a", hat: "#dc2626" }, // the pump attendant: the station's blue, a red cap
  garage: { shirt: "#475569", pants: "#475569", hair: "#111" }, // the mechanic: grey-blue overalls
  gear: { shirt: "#b91c1c", pants: "#111827", hair: "#111" },
  showroom: { shirt: "#f8fafc", pants: "#111827", hair: "#3b2417", body: "female", hairdo: "long", bottom: "skirt" },
  cafe: { shirt: "#6f4e37", pants: "#f5e6cc", hair: "#1f1a17", body: "female", hairdo: "braids", tie: "#f5e6cc" }, // coffee brown
  pho: { shirt: "#f8fafc", pants: "#5b3a29", hair: "#111", body: "female", hairdo: "long" },
  grocery: { shirt: "#15803d", pants: "#292524", hair: "#57534e" },
  bank: { shirt: "#1e3a8a", pants: "#1e3a8a", hair: "#1f1a17", body: "female", hairdo: "long", bottom: "skirt" }, // the teller: a navy suit
  police: { shirt: "#556b2f", pants: "#556b2f", hat: "#556b2f" }, // olive green
  wash: { shirt: "#7dd3fc", pants: "#1e40af", hair: "#111" },
  homestay: { shirt: "#9f1239", pants: "#111827", hair: "#3b2417", body: "female", hairdo: "long", bottom: "skirt" },
  karaoke: { shirt: "#ec4899", pants: "#111827", hair: "#111", body: "female", hairdo: "braids", tie: "#f0abfc", bottom: "miniskirt" },
  school: { shirt: "#f8fafc", pants: "#1e3a5f", hair: "#2b2b2b" }, // the driving teacher: a white shirt
};
/** The people out walking: two men, two women. */
const WALKER_LOOKS: Look[] = [
  { shirt: "#f97316", pants: "#1f2937" },
  { shirt: "#22c55e", pants: "#334155", hair: "#3b2417", body: "female", hairdo: "long", bottom: "skirt" },
  { shirt: "#a855f7", pants: "#111827", hair: "#1f1a17", body: "female", hairdo: "braids", tie: "#facc15", bottom: "miniskirt" },
  { shirt: "#0ea5e9", pants: "#3f3f46" },
];

/** The people at the doors (and the referee by the track), standing, facing the street, their job over their heads. */
/** How fast the door keepers stroll (slow), and their patch in front of the door (along the front × out from it), in m. */
const PACE = 0.8;
const PATCH_W = 7;
const PATCH_D = 2.6;
/** The player this near: the keeper stops and turns to them, ready to talk. */
const HEED = 4.5;

/**
 * A door keeper strolling about an unseen patch of pavement in front of the door: off to a random spot in it (not too
 * near the last), a pause there (a few seconds, never the same), then another; the player coming near, it stops and
 * turns to face them.
 */
function Keeper({ b, i, player }: { b: Building; i: number; player: MutableRefObject<THREE.Vector3> }) {
  const door = doorOf(b);
  // the patch: along the front (x), from just off the wall out (z: away from the door, the building's face)
  const patch = useMemo(
    () => ({ x0: door.x - PATCH_W / 2, x1: door.x + PATCH_W / 2, z0: door.z + b.face * 0.7, z1: door.z + b.face * (0.7 + PATCH_D) }),
    [door.x, door.z, b.face],
  );
  return (
    <Pacer
      patch={patch}
      start={door.keeper}
      heading={b.face === 1 ? 0 : Math.PI}
      i={i}
      y={0.16}
      player={player}
      look={KEEPER_LOOKS[b.id]}
      label={BUILDINGS[b.id].npc}
    />
  );
}

/**
 * Someone strolling about a patch of ground (a keeper at a door, the referee at the track's gate): a few steps to
 * somewhere else in it, a pause, again; the player near, they stop and face them. Their job over their head.
 */
function Pacer({
  patch,
  start,
  heading,
  i,
  y,
  player,
  look,
  label,
}: {
  patch: { x0: number; x1: number; z0: number; z1: number };
  start: { x: number; z: number };
  heading: number;
  i: number;
  y: number;
  player: MutableRefObject<THREE.Vector3>;
  look: Look;
  label: string;
}) {
  const g = useRef<THREE.Group>(null);
  const motion = useRef<Motion>({ speed: 0 });
  const st8 = useRef({
    x: start.x,
    z: start.z,
    tx: start.x,
    tz: start.z,
    wait: 1 + (i % 4),
    heading,
    seed: i * 7919 + 17,
  });
  // (its own little random: the same town for everyone, but each keeper strolling its own way)
  const rand = () => {
    const s = st8.current;
    s.seed = (s.seed * 16807) % 2147483647;
    return s.seed / 2147483647;
  };
  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = st8.current;
    const pl = player.current;
    const near = Math.hypot(pl.x - s.x, pl.z - s.z) < HEED;
    let speed = 0;
    let want = s.heading;
    if (near) {
      // stop, face the player
      want = Math.atan2(pl.x - s.x, pl.z - s.z);
    } else if (s.wait > 0) {
      s.wait -= dt;
    } else {
      const dx = s.tx - s.x;
      const dz = s.tz - s.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.08) {
        // there: a pause, then somewhere else in the patch, a good step away
        s.wait = 1.5 + rand() * 4;
        for (let k = 0; k < 8; k++) {
          const nx = patch.x0 + rand() * (patch.x1 - patch.x0);
          const nz = Math.min(patch.z0, patch.z1) + rand() * Math.abs(patch.z1 - patch.z0);
          if (Math.hypot(nx - s.x, nz - s.z) > 1.6 || k === 7) {
            s.tx = nx;
            s.tz = nz;
            break;
          }
        }
      } else {
        speed = PACE;
        const step = Math.min(d, PACE * dt);
        s.x += (dx / d) * step;
        s.z += (dz / d) * step;
        want = Math.atan2(dx, dz);
      }
    }
    // turning towards where it heads (or the player), the short way round, not in a snap
    let dh = want - s.heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    s.heading += dh * Math.min(1, dt * 5);
    motion.current.speed = speed;
    g.current!.position.set(s.x, y, s.z);
    g.current!.rotation.y = s.heading;
    g.current!.visible = isNear(camera, s.x, s.z);
  });
  return (
    <group ref={g}>
      <Person look={look} motion={motion} phase={i} />
      <Label text={label} y={2.45} height={0.38} bg="rgba(120,53,15,0.85)" fg="#fde68a" />
    </group>
  );
}

/** The referee's look, and the patch by the track's gate he strolls about (near enough to talk to anywhere in it). */
const REFEREE_LOOK: Look = { shirt: "#111", pants: "#111", hair: "#e5e7eb", stripes: true, hat: "#111" };
// (beside the gate's pillar, never into it: it stands 5 m out from the gate's middle, 0.6 m thick)
const REFEREE_PATCH = { x0: TRACK_GATE.x - 0.6, x1: TRACK_GATE.x + 3.5, z0: TRACK_GATE.z - 1.4, z1: TRACK_GATE.z + 0.3 };

export function Keepers({ player }: { player: MutableRefObject<THREE.Vector3> }) {
  return (
    <>
      {WORLD.buildings.map((b, i) => (
        <Keeper key={b.id} b={b} i={i} player={player} />
      ))}
      <Pacer patch={REFEREE_PATCH} start={TRACK_GATE} heading={0} i={41} y={0.05} player={player} look={REFEREE_LOOK} label="Trọng tài" />
    </>
  );
}

/* ----------------------------------------------------------------------- day and night ----------------------------------------------------------------------- */

const DAY_SKY = new THREE.Color("#8ecae6");
const DUSK_SKY = new THREE.Color("#f4a261");
const NIGHT_SKY = new THREE.Color("#16204a");

/**
 * The sun going round with the hour (everyone's the same: from the wall clock), its shadow following `focus` (a small
 * shadow box round the player: cheap), the sky's colour, the fog, how dark it is (into `sky`).
 */
/** Where the sun and moon rise: towards the islands (Hoàng Sa, Trường Sa), from the town; and the way their path leans. */
const RISE = new THREE.Vector2(
  (ISLANDS[0].x + ISLANDS[1].x) / 2 - (edgeX(0) + edgeX(GRID_C)) / 2,
  (ISLANDS[0].z + ISLANDS[1].z) / 2 - (edgeZ(0) + edgeZ(GRID_R)) / 2,
).normalize();
const LEAN = new THREE.Vector2(-RISE.y, RISE.x).multiplyScalar(0.3);
/** The way to the sun (or moon) `a` radians along its path: 0 rising (towards the islands), π/2 at its highest, π setting. */
function skyPath(a: number) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new THREE.Vector3(RISE.x * c + LEAN.x * s, s, RISE.y * c + LEAN.y * s).normalize();
}

/** The sun's colours: high in the sky, and low (dawn, dusk). */
const SUN_HIGH = new THREE.Color("#fff3b0");
const SUN_LOW = new THREE.Color("#ff8a3d");
const GLOW_HIGH = new THREE.Color("#ffd27a");
const GLOW_LOW = new THREE.Color("#ff5e2b");

/** How near the camera small things (people, cars) must be to be drawn at all (m: less with the lighter graphics). */
const near = () => (Q.high ? 75 : 45);
const isNear = (camera: THREE.Camera, x: number, z: number, r = near()) =>
  (camera.position.x - x) ** 2 + (camera.position.z - z) ** 2 < r * r;

/** Its children drawn only while the camera is within `pad` m of the box (`always`: drawn anyway). */
export function NearBox({ box, pad, always, children }: { box: Box; pad: number; always?: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (!g.current) return;
    const dx = Math.max(box.x0 - camera.position.x, 0, camera.position.x - box.x1);
    const dz = Math.max(box.z0 - camera.position.z, 0, camera.position.z - box.z1);
    g.current.visible = !!always || dx * dx + dz * dz < pad * pad;
  });
  return <group ref={g}>{children}</group>;
}

/** How dark it is now (0 day, 1 night): DayNight keeps it, for the lights that don't get the sky handed down. */
export const NIGHT = { v: 0 };

/**
 * Strings of small coloured bulbs at the given points (in the parent's space: they turn with it), chasing round in turn
 * (a third dark at any moment), dim by day, bright by night.
 */
function TwinkleBulbs({ points, size = 0.1, speed = 4 }: { points: THREE.Vector3[]; size?: number; speed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const col = useMemo(() => new THREE.Color(), []);
  const last = useRef(-1);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    points.forEach((p, i) => {
      ref.current!.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
      ref.current!.setColorAt(i, BULB_COLOURS[i % BULB_COLOURS.length]);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [points]);
  useFrame((st) => {
    if (mat.current) mat.current.opacity = 0.25 + NIGHT.v * 0.75;
    const step = Math.floor(st.clock.elapsedTime * speed);
    if (step === last.current || !ref.current) return;
    last.current = step;
    points.forEach((_, i) => {
      col.copy(BULB_COLOURS[(i + step) % BULB_COLOURS.length]).multiplyScalar((i + step) % 3 === 0 ? 0.15 : 1);
      ref.current!.setColorAt(i, col);
    });
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh frustumCulled={false} ref={ref} args={[undefined, undefined, points.length]}>
      {/* (a bulb's a few cm across: 8 faces look as round as 80) */}
      <octahedronGeometry args={[size, 0]} />
      <meshBasicMaterial ref={mat} toneMapped={false} transparent opacity={0.25} />
    </instancedMesh>
  );
}

export function DayNight({ sky, focus, hour }: { sky: MutableRefObject<Sky>; focus: MutableRefObject<THREE.Vector3>; hour: () => number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const sunDisc = useRef<THREE.Group>(null);
  const moonDisc = useRef<THREE.Group>(null);
  const sunCore = useRef<THREE.MeshBasicMaterial>(null);
  const sunGlow = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ scene, camera }) => {
    const h = hour();
    // the sun's height: up from 6 to 18, highest at noon
    const a = ((h - 6) / 12) * Math.PI;
    const up = Math.sin(a);
    const night = THREE.MathUtils.clamp(0.5 - up * 2.5, 0, 1);
    sky.current.night = night;
    NIGHT.v = night;
    const dusk = THREE.MathUtils.clamp(1 - Math.abs(up) * 4, 0, 1);
    col
      .copy(DAY_SKY)
      .lerp(NIGHT_SKY, night)
      .lerp(DUSK_SKY, dusk * 0.55);
    if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color();
    (scene.background as THREE.Color).copy(col);
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(col);
    const f = focus.current;
    const s = sun.current!;
    // (at night: the moon, dimmer and bluish, from the other side)
    const dir = up > 0 ? new THREE.Vector3(Math.cos(a), Math.max(up, 0.25), 0.45) : new THREE.Vector3(-Math.cos(a), 0.6, 0.3);
    dir.normalize().multiplyScalar(60);
    s.position.copy(f).add(dir);
    target.position.copy(f);
    s.target = target;
    // the sun and the moon going over the sky: up out of the sea towards Hoàng Sa and Trường Sa at dawn, over (leaning a
    // little east), down behind the mountains the other side at dusk; the moon the same way through the night. (The light
    // keeps coming from the south, so the faces we see stay lit.)
    const sd = skyPath(a);
    if (sunDisc.current) {
      sunDisc.current.position.copy(camera.position).addScaledVector(sd, 420);
      sunDisc.current.visible = up > -0.12;
      sunDisc.current.lookAt(camera.position);
      // (low: bigger and orange; high: small and pale)
      sunDisc.current.scale.setScalar(1 + dusk * 0.45);
      if (sunCore.current) sunCore.current.color.copy(SUN_HIGH).lerp(SUN_LOW, dusk);
      if (sunGlow.current) sunGlow.current.color.copy(GLOW_HIGH).lerp(GLOW_LOW, dusk);
    }
    if (moonDisc.current) {
      moonDisc.current.position.copy(camera.position).addScaledVector(skyPath(a - Math.PI), 420);
      moonDisc.current.visible = up < 0.12;
      moonDisc.current.lookAt(camera.position);
    }
    s.intensity = up > 0 ? 0.7 + up * 1.8 : 0.55;
    s.color.set(up > 0 ? (dusk > 0.3 ? "#ffc58a" : "#fff7e6") : "#9db4ff");
    hemi.current!.intensity = 0.55 + (1 - night) * 0.45;
  });
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={sun}
        castShadow={Q.shadows}
        shadow-mapSize={[Q.shadowSize, Q.shadowSize]}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-bias={-0.0006}
      />
      <hemisphereLight ref={hemi} args={["#cfe8ff", "#3d5a2a", 0.7]} />
      <group ref={sunDisc}>
        <mesh>
          <circleGeometry args={[16, 40]} />
          <meshBasicMaterial ref={sunCore} color="#fff3b0" fog={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.5]}>
          <circleGeometry args={[34, 40]} />
          <meshBasicMaterial ref={sunGlow} color="#ffd27a" transparent opacity={0.28} fog={false} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <group ref={moonDisc}>
        <mesh>
          <circleGeometry args={[10, 32]} />
          <meshBasicMaterial color="#e5ecff" fog={false} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}
