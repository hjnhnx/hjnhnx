"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { holdMusic } from "@/lib/bg-music";
import { Phone } from "./Phone";
import { BuildingPanel } from "./BuildingPanel";
import { TIRELESS_MS } from "@/lib/city/shops";
import { Still } from "./merge";
import { Crowd } from "./crowd";
import { DEBUG, PHONE, Q, setQuality } from "@/lib/city/quality";
import { PerformanceMonitor } from "@react-three/drei";
import { Others } from "./Others";
import { BUBBLE_MS, useCityPresence, type Other } from "./presence";
import { BuildHome } from "./BuildHome";
import { HOME_WALLS, fenceBoxes, homeBox, type Home } from "@/lib/city/home";
import { CharacterCreator, GUEST_LOOK, lookOf } from "./CharacterCreator";
import { PlotDraw } from "./PlotDraw";
import { START_LOOK, type CityLook } from "@/lib/city/look";
import { lofi, type Lofi } from "@/lib/lofi";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import {
  BLOCK,
  BOUNDS,
  BUILDINGS,
  type BuildingId,
  COASTER,
  FAIR,
  FAIR_PATHS,
  FAIR_ZONES,
  FOREST,
  FUNFAIR,
  CAMPS,
  GRID_C,
  RING,
  ROAD,
  ISLANDS,
  GRID_R,
  LAKE,
  PARK,
  PLAZA,
  ROADS,
  TRACK,
  TRACK_AREA,
  teleportSpot,
  GRANDSTANDS,
  standBox,
  TRACK_W,
  WORLD,
  doorOf,
  edgeX,
  edgeZ,
  hourNow,
  keepOutOfLake,
  keepOutOfPond,
  onPier,
  onPodium,
  PODIUM,
  PIER,
  SEATS,
  lakeAt,
  onPavement,
  pushFromBarriers,
  type Bench,
} from "@/lib/city/world";
import {
  Benches,
  Billboards,
  Camps,
  DayNight,
  Edges,
  Funfair,
  FunfairLights,
  NearBox,
  Ground,
  Houses,
  Keepers,
  Label,
  Lake,
  Lamps,
  Park,
  Person,
  type Look,
  Plaza,
  Plots,
  Homes,
  RaceTrack,
  Grandstands,
  Podium,
  TRACK_GATE,
  Traffic,
  TrafficLights,
  Trees,
  Walkers,
  Windows,
  CAR_SPOTS,
  type Motion,
  type Sky,
  type View,
} from "./parts";

/** Someone to talk to: a building's keeper, or the referee. */
type Talk = { id: string; x: number; z: number; npc: string; place: string; greet: string };
const TALKS: Talk[] = [
  ...WORLD.buildings.map((b) => {
    const s = BUILDINGS[b.id];
    // (the keepers pace about in front of the door: talked to anywhere along that stretch, measured from its middle)
    const d = doorOf(b);
    return { id: b.id, x: d.x, z: d.keeper.z, npc: s.npc, place: `${s.icon} ${s.name}`, greet: s.greet };
  }),
  {
    id: "mascot",
    x: FAIR.mascot.x,
    z: FAIR.mascot.z,
    npc: "Gấu bông",
    place: "🎡 Khu vui chơi",
    greet: "Chào bạn! Vào chơi vòng quay, tàu lượn, thuyền hải tặc hay xe điện đụng nào! 🧸",
  },
  {
    id: "race",
    x: TRACK_GATE.x,
    z: TRACK_GATE.z,
    npc: "Trọng tài",
    place: "🏁 Trường đua",
    greet: "Trường đua sắp mở: chạy tính giờ một mình, có bảng xếp hạng cho cả nhóm.",
  },
];
const TALK_RANGE = 4.4;
const WALK = 3.06; // m/s (15% slower again, 2026-12-24)
const RUN = 8.62; // m/s (15% faster, 2026-12-24)
const JUMP_V = 6.2; // m/s up at take-off
const GRAVITY = 18;
const RADIUS = 0.45; // the player's, for bumping into walls
// from the player: up and behind; 38° down, 11.9 m away (was 42°, 14.9 m: then 10% lower, 20% nearer)
const CAM = new THREE.Vector3(0, 7.33, 9.37);
const AHEAD = 4; // the camera looks this far in front of the player (away from it), so more of what's ahead shows
const SWING = 0.009; // radians the camera turns per px swiped (sideways: round; up and down: higher or lower)
const MOUSE_SWING = 0.004; // the same per px the held mouse moves (on a computer)
/**
 * The camera's height angle: the default, and how far a swipe may take it: down 20° (the camera higher), up 40° (lower:
 * past the first 20° the camera stays near the ground and looks up instead, at the sky).
 */
const TILT = Math.atan2(CAM.y, CAM.z);
const TILT_UP = THREE.MathUtils.degToRad(20);
const TILT_DOWN = THREE.MathUtils.degToRad(40);
/** How low the camera may get before it looks up instead (radians below the default), and its lowest height. */
const LOOK_UP_PAST = THREE.MathUtils.degToRad(20);
const CAM_LOW = 0.6;
const CAM_DIST = Math.hypot(CAM.y, CAM.z);
// (45° was the first field of view: 20% wider across, at any depth, is tan(fov / 2) × 1.2)
const FOV = THREE.MathUtils.radToDeg(2 * Math.atan(1.2 * Math.tan(THREE.MathUtils.degToRad(45 / 2))));
const SAVE_KEY = "rod-city-pos-2";
const MUSIC_KEY = "rod-city-music"; // (-2: the map was laid out anew; old spots are elsewhere now)

/** Where the player starts: last time's spot (on this phone), else in front of the clubhouse. */
function startSpot() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
    if (s && Number.isFinite(s.x) && Number.isFinite(s.z)) return new THREE.Vector3(s.x, 0, s.z);
  } catch {}
  const club = WORLD.buildings.find((b) => b.id === "club")!;
  const d = doorOf(club);
  return new THREE.Vector3(d.x - 1.5, 0, d.z + club.face * 4);
}

/** Pushes a circle (x, z, r) out of a box: the shortest way. */
function pushOut(p: THREE.Vector3, b: { x0: number; x1: number; z0: number; z1: number }, r: number) {
  const cx = THREE.MathUtils.clamp(p.x, b.x0, b.x1);
  const cz = THREE.MathUtils.clamp(p.z, b.z0, b.z1);
  const dx = p.x - cx;
  const dz = p.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    p.x = cx + (dx / d) * r;
    p.z = cz + (dz / d) * r;
  } else {
    // (the centre inside the box: out by the nearest side)
    const out = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z];
    const m = Math.min(...out);
    if (m === out[0]) p.x = b.x0 - r;
    else if (m === out[1]) p.x = b.x1 + r;
    else if (m === out[2]) p.z = b.z0 - r;
    else p.z = b.z1 + r;
  }
}

/** The controls: the stick (−1…1, y down as on screen), running, a jump asked for (taken by the next frame). */
/** The controls: the stick (−1…1, y down as on screen), Shift held (run), the run button (on till the stick is let go), a jump asked for (taken by the next frame). */
type Input = { x: number; y: number; run: boolean; runBtn: boolean; jump: boolean };
/** Running tires: a full tank of breath lasts RUN_FOR s; it comes back in REST_FOR s; out of it, rest till RUN_AGAIN of it is back. */
const RUN_FOR = 15;
const REST_FOR = 5;
const RUN_AGAIN = 0.3;

/** The player: moved by the stick (or keys), bumping into walls and cars; the camera follows from above. */
function Player({
  input,
  name,
  look,
  bubble,
  height,
  taken,
  teleport,
  focus,
  at,
  yaw,
  tilt,
  onNear,
  seat,
  onBench,
  onStand,
  stamina,
  onRun,
}: {
  input: MutableRefObject<Input>;
  name: string;
  look: Look;
  /** what I last said (for a few seconds) */
  bubble?: string;
  /** how high I am now (the ground, a seat, a jump: m), and how far up off it in a jump, for the others to see */
  height?: MutableRefObject<{ y: number; air: number }>;
  /** the others in town (their seats are taken) */
  taken?: MutableRefObject<Map<string, Other>>;
  /** a spot to be moved to at once (set by the map's teleport; cleared once there) */
  teleport?: MutableRefObject<{ x: number; z: number; h: number } | null>;
  focus: MutableRefObject<THREE.Vector3>;
  /** where the player is (for fading the houses in the way) */
  at: MutableRefObject<THREE.Vector3>;
  /** which way round the player the camera is (radians about y: 0 behind, looking towards −z), set by swiping */
  yaw: MutableRefObject<number>;
  /** how much higher (+, up to 20°) or lower (−, down to 20°) than the default the camera is, radians, set by swiping */
  tilt: MutableRefObject<number>;
  onNear: (t: Talk | null) => void;
  /** the bench the player sits on (set by the "Ngồi" button; cleared on standing up) */
  seat: MutableRefObject<Bench | null>;
  /** a bench near enough to sit on (or none) */
  onBench: (b: Bench | null) => void;
  /** they stood up by moving or jumping */
  onStand: () => void;
  /** breath for running (0–1), and whether it ran out (then resting till some is back) */
  stamina: MutableRefObject<{ v: number; out: boolean; free?: number }>;
  /** the run button turned itself off (the stick let go, or out of breath) */
  onRun: (on: boolean) => void;
}) {
  const g = useRef<THREE.Group>(null);
  const motion = useRef<Motion>({ speed: 0 });
  const pos = useMemo(startSpot, []);
  const heading = useRef(0);
  const air = useRef({ h: 0, v: 0 });
  const floor = useRef(0.16);
  const ring = useRef<THREE.Mesh>(null);
  const near = useRef<string | null>(null);
  const nearBench = useRef<Bench | null>(null);
  const wasSeated = useRef<Bench | null>(null);
  const saved = useRef(0);
  const { camera } = useThree();
  // the camera: eased after the player (`eye`: the spot it follows) and after the swiped turn (`turn`)
  const eye = useMemo(() => pos.clone(), [pos]);
  const turn = useRef(yaw.current);
  const lift = useRef(tilt.current);
  const off = useMemo(() => new THREE.Vector3(), []);
  /** Puts the camera at its offset round `eye`, turned by `a` and raised by `up` (from the default), looking ahead. */
  const aim = useCallback(
    (a: number, up: number) => {
      // (lowered past LOOK_UP_PAST: the camera stops going down and turns its look up by the rest)
      const el = TILT + Math.max(up, -LOOK_UP_PAST);
      const skyward = Math.max(0, -up - LOOK_UP_PAST);
      const flat = Math.cos(el) * CAM_DIST;
      off.set(Math.sin(a) * flat, Math.max(CAM_LOW, Math.sin(el) * CAM_DIST), Math.cos(a) * flat);
      camera.position.copy(eye).add(off);
      camera.lookAt(eye.x - Math.sin(a) * AHEAD, 1 + Math.tan(skyward) * (flat + AHEAD), eye.z - Math.cos(a) * AHEAD);
    },
    [camera, eye, off],
  );
  useEffect(() => aim(turn.current, lift.current), [aim]);
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    // a teleport: there at once, standing, facing along the road (the camera too, no long swoop)
    const tp = teleport?.current;
    if (tp) {
      teleport!.current = null;
      if (seat.current) {
        seat.current = null;
        onStand();
      }
      pos.set(tp.x, 0, tp.z);
      eye.copy(pos);
      heading.current = tp.h;
    }
    const { x, y } = input.current;
    const mag = Math.min(1, Math.hypot(x, y));
    // sitting: held on the bench, facing its way; the stick pushed or a jump stands them up (a step off it, forwards)
    if (seat.current && (mag > 0.5 || input.current.jump)) {
      seat.current = null;
      input.current.jump = false;
      onStand();
    }
    const bench = seat.current;
    if (bench) {
      pos.x = bench.x + Math.sin(bench.rot) * 0.05;
      pos.z = bench.z + Math.cos(bench.rot) * 0.05;
      heading.current = bench.rot;
    } else if (wasSeated.current) {
      const b = wasSeated.current;
      pos.x = b.x + Math.sin(b.rot) * 0.95;
      pos.z = b.z + Math.cos(b.rot) * 0.95;
    }
    wasSeated.current = bench;
    motion.current.sit = !!bench;
    // (the stick's up (y < 0, as on screen): away from the camera, −z; a person faces +z at heading 0)
    // walking by default; running while Shift is held or the run button is on, and only while there's breath for it
    const moving = !bench && mag >= 0.08;
    if (!moving && input.current.runBtn) {
      input.current.runBtn = false;
      onRun(false);
    }
    if (stamina.current.out && stamina.current.v >= RUN_AGAIN) stamina.current.out = false;
    const running = moving && (input.current.run || input.current.runBtn) && !stamina.current.out;
    const st0 = stamina.current;
    // (a coffee: running doesn't tire for a while)
    if (running && !(st0.free && st0.free > performance.now())) {
      st0.v = Math.max(0, st0.v - dt / RUN_FOR);
      if (st0.v === 0) {
        st0.out = true;
        if (input.current.runBtn) {
          input.current.runBtn = false;
          onRun(false);
        }
      }
    } else st0.v = Math.min(1, st0.v + dt / REST_FOR);
    const speed = moving ? (running ? RUN * Math.max(mag, 0.6) : WALK * mag) : 0;
    if (speed > 0) {
      // (relative to the camera: the stick's up goes away from it, whichever way round it is)
      const ang = Math.atan2(x, y) + turn.current;
      pos.x += Math.sin(ang) * speed * dt;
      pos.z += Math.cos(ang) * speed * dt;
      // turn towards where it goes, the short way round
      let d = ang - heading.current;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      heading.current += d * Math.min(1, dt * 12);
    }
    for (const w of WORLD.walls) pushOut(pos, w, RADIUS);
    // (and the homes members have built)
    for (const w of HOME_WALLS) pushOut(pos, w, RADIUS);
    pushFromBarriers(pos, RADIUS);
    for (const c of CAR_SPOTS) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.3 && d > 1e-3) {
        pos.x = c.x + (dx / d) * 2.3;
        pos.z = c.z + (dz / d) * 2.3;
      }
    }
    keepOutOfLake(pos);
    keepOutOfPond(pos);
    pos.x = THREE.MathUtils.clamp(pos.x, BOUNDS.x0, BOUNDS.x1);
    pos.z = THREE.MathUtils.clamp(pos.z, BOUNDS.z0, BOUNDS.z1);
    // the jump: up, and gravity brings it down
    const a = air.current;
    if (input.current.jump && a.h <= 0) a.v = JUMP_V;
    input.current.jump = false;
    if (a.v !== 0 || a.h > 0) {
      a.v -= GRAVITY * dt;
      a.h = Math.max(0, a.h + a.v * dt);
      if (a.h === 0) a.v = 0;
    }
    motion.current.speed = speed;
    motion.current.air = a.h;
    // (on a block, the pavement is 16 cm up)
    const ground = bench
      ? bench.y
      : onPier(pos.x, pos.z)
        ? PIER.top
        : onPodium(pos.x, pos.z)
          ? PODIUM.h + 0.02
          : onPavement(pos.x, pos.z)
            ? 0.16
            : 0.02;
    floor.current += (ground - floor.current) * Math.min(1, dt * 14);
    g.current!.position.y = floor.current + a.h;
    if (height) {
      height.current.y = g.current!.position.y;
      height.current.air = a.h;
    }
    // (the ring stays on the ground: a shadow under the jump)
    if (ring.current) ring.current.position.y = 0.08 - a.h;
    g.current!.position.x = pos.x;
    g.current!.position.z = pos.z;
    g.current!.rotation.y = heading.current;
    at.current.set(pos.x, heading.current, pos.z); // (y: which way they face, for the map)
    // (the shadows: round what the camera sees, a little ahead)
    focus.current.set(pos.x - Math.sin(turn.current) * AHEAD * 1.6, 0, pos.z - Math.cos(turn.current) * AHEAD * 1.6);
    // the camera: eased after the player
    eye.lerp(pos, Math.min(1, dt * 5));
    // (the short way round to the swiped angle)
    const d = Math.atan2(Math.sin(yaw.current - turn.current), Math.cos(yaw.current - turn.current));
    turn.current += d * Math.min(1, dt * 10);
    lift.current += (tilt.current - lift.current) * Math.min(1, dt * 10);
    aim(turn.current, lift.current);
    // who's near enough to talk to
    let best: Talk | null = null;
    let bd = TALK_RANGE;
    for (const t of TALKS) {
      const d = Math.hypot(t.x - pos.x, t.z - pos.z);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    if ((best?.id ?? null) !== near.current) {
      near.current = best?.id ?? null;
      onNear(best);
    }
    // a bench near enough to sit on
    let seatNear: Bench | null = null;
    if (!bench) {
      let sd = 1.2;
      for (const b of SEATS) {
        const d = Math.hypot(b.x - pos.x, b.z - pos.z);
        // (a seat someone's already sitting on is taken: the bench's other one, then)
        if (taken && [...taken.current.values()].some((o) => o.sit && Math.hypot(o.x - b.x, o.z - b.z) < 0.3)) continue;
        if (d < sd) {
          sd = d;
          seatNear = b;
        }
      }
    }
    if (seatNear !== nearBench.current) {
      nearBench.current = seatNear;
      onBench(seatNear);
    }
    // where they are, kept on this phone (every 2 s)
    if (st.clock.elapsedTime - saved.current > 2) {
      saved.current = st.clock.elapsedTime;
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ x: +pos.x.toFixed(1), z: +pos.z.toFixed(1) }));
      } catch {}
    }
  });
  return (
    <group ref={g}>
      <Person look={look} motion={motion} />
      <Label text={name} y={2.45} height={0.42} />
      {bubble && <Label text={`💬 ${bubble}`} y={3.05} height={0.46} bg="#ffffff" fg="#111827" />}
      {/* a ring under the player: easy to find */}
      {/* (8 cm up, over the forecourt, the light pools and the paving that lie a few cm up; still behind the player's own legs,
          seen from above) */}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.08, 0]} renderOrder={5}>
        <ringGeometry args={[0.55, 0.72, 32]} />
        <meshBasicMaterial
          color="#f26a21"
          transparent
          opacity={0.8}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
    </group>
  );
}

/** The stick: put a thumb down anywhere on the left half, drag; the knob shows where. */
function Stick({ input }: { input: MutableRefObject<Input> }) {
  const [at, setAt] = useState<{ x: number; y: number; kx: number; ky: number } | null>(null);
  const id = useRef<number | null>(null);
  const R = 52;
  const move = (e: React.PointerEvent, base: { x: number; y: number }) => {
    let dx = e.clientX - base.x;
    let dy = e.clientY - base.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    input.current.x = dx / R;
    input.current.y = dy / R;
    setAt({ ...base, kx: dx, ky: dy });
  };
  return (
    <div
      className="absolute bottom-0 left-0 top-16 w-1/2 touch-none"
      onPointerDown={(e) => {
        // (a mouse: it looks round instead, held by the game, see the pointer lock in CityGame)
        if (e.pointerType === "mouse" || id.current !== null) return;
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setAt({ x: e.clientX, y: e.clientY, kx: 0, ky: 0 });
      }}
      onPointerMove={(e) => {
        if (e.pointerId === id.current && at) move(e, at);
      }}
      onPointerUp={(e) => {
        if (e.pointerId !== id.current) return;
        id.current = null;
        input.current.x = input.current.y = 0;
        setAt(null);
      }}
      onPointerCancel={() => {
        id.current = null;
        input.current.x = input.current.y = 0;
        setAt(null);
      }}
    >
      {/* (where it rests, when no thumb is down: a hint of where to put one) */}
      <div
        className="pointer-events-none absolute h-[120px] w-[120px] rounded-full bg-black/25 ring-2 ring-white/30"
        style={at ? { left: at.x - 60, top: at.y - 60 } : { left: "max(1.5rem, env(safe-area-inset-left))", bottom: "1.5rem" }}
      >
        <div
          className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/80 shadow-lg"
          style={{ transform: `translate(calc(-50% + ${at?.kx ?? 0}px), calc(-50% + ${at?.ky ?? 0}px))` }}
        />
      </div>
    </div>
  );
}

/** The right half: swipe sideways to turn the camera round the player; up to lower it (20° at most), down to raise it (20°); a double tap: back as it was. */
function Swipe({ yaw, tilt }: { yaw: MutableRefObject<number>; tilt: MutableRefObject<number> }) {
  const last = useRef<{ id: number; x: number; y: number } | null>(null);
  const tapped = useRef(0);
  return (
    <div
      className="absolute bottom-0 right-0 top-16 w-1/2 touch-none"
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" || last.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        const now = performance.now();
        if (now - tapped.current < 300) yaw.current = tilt.current = 0;
        tapped.current = now;
      }}
      onPointerMove={(e) => {
        const l = last.current;
        if (!l || l.id !== e.pointerId) return;
        yaw.current -= (e.clientX - l.x) * SWING;
        // (up: the camera comes down, looking further ahead; down: it goes up, looking down more)
        tilt.current = THREE.MathUtils.clamp(tilt.current + (e.clientY - l.y) * SWING, -TILT_DOWN, TILT_UP);
        l.x = e.clientX;
        l.y = e.clientY;
      }}
      onPointerUp={(e) => {
        if (last.current?.id === e.pointerId) last.current = null;
      }}
      onPointerCancel={() => {
        last.current = null;
      }}
    />
  );
}

/* full screen, with the older webkit names as a fallback; turned sideways too where the phone allows it (Android) */
type WebkitDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type WebkitEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
const fullscreenEl = () => document.fullscreenElement ?? (document as WebkitDoc).webkitFullscreenElement ?? null;
/** Goes full screen (and sideways); false where the phone won't. */
async function enterFull() {
  const el = document.documentElement as WebkitEl;
  try {
    if (el.requestFullscreen) await el.requestFullscreen();
    else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    else return false;
  } catch {
    return false;
  }
  try {
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape");
  } catch {}
  return true;
}
function exitFull() {
  const d = document as WebkitDoc;
  if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  else d.webkitExitFullscreen?.();
}

/** The map: small, round the player (VIEW m across); held, the whole map, big (a rectangle). Sizes in CSS px. */
const MAP_SMALL = 66;
const MAP_BIG_W = 478; // (320 at first, then 30% bigger, then 15% more)
/** What the map shows: the town and all round it (the sea north and east, out to the islands; the mountains west and south). */
const MAP_EXT = { x0: BOUNDS.x0 - 60, x1: BOUNDS.x1 + 80, z0: BOUNDS.z0 - 120, z1: BOUNDS.z1 + 60 };
const MAP_W = MAP_EXT.x1 - MAP_EXT.x0;
const MAP_H = MAP_EXT.z1 - MAP_EXT.z0;
const MAP_BIG_H = Math.round((MAP_BIG_W * MAP_H) / MAP_W);
const VIEW = 60;
/** The map's picture: px a metre (sharp enough for the small map's zoom). */
const TOWN_PX = 5; // (sharp enough to zoom the big map in on)

/** The map drawn once: grass, the areas, roads, the lake, blocks, the track, the rides, plots, buildings (`s` px a metre). */
function drawTown(x: CanvasRenderingContext2D, s: number) {
  const mx = (v: number) => (v - MAP_EXT.x0) * s;
  const mz = (v: number) => (v - MAP_EXT.z0) * s;
  const rect = (b: { x0: number; x1: number; z0: number; z1: number }, colour: string) => {
    x.fillStyle = colour;
    x.fillRect(mx(b.x0), mz(b.z0), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s);
  };
  x.fillStyle = "#4b7a33";
  x.fillRect(0, 0, MAP_W * s, MAP_H * s);
  // all round: the mountains west and south (ridges of peaks), the sea north and east past a strip of sand, its islands
  const north = RING.z0 - ROAD / 2; // (the ring road's outer edges)
  const east = RING.x1 + ROAD / 2;
  rect({ x0: MAP_EXT.x0, x1: BOUNDS.x0 + 2, z0: MAP_EXT.z0, z1: MAP_EXT.z1 }, "#55703f");
  rect({ x0: MAP_EXT.x0, x1: MAP_EXT.x1, z0: BOUNDS.z1 - 2, z1: MAP_EXT.z1 }, "#55703f");
  x.fillStyle = "#3d5530";
  for (let z = MAP_EXT.z0; z < MAP_EXT.z1; z += 14)
    for (let k = 0; k < 3; k++) {
      const px = MAP_EXT.x0 + 8 + k * 16 + ((z / 14) % 2) * 7;
      if (px > BOUNDS.x0 - 4) continue;
      x.beginPath();
      x.moveTo(mx(px - 6), mz(z + 6));
      x.lineTo(mx(px), mz(z - 7));
      x.lineTo(mx(px + 6), mz(z + 6));
      x.fill();
    }
  for (let px = MAP_EXT.x0; px < east - 10; px += 14)
    for (let k = 0; k < 3; k++) {
      const z = BOUNDS.z1 + 8 + k * 16 + ((px / 14) % 2) * 7;
      if (z > MAP_EXT.z1 + 4) continue;
      x.beginPath();
      x.moveTo(mx(px - 6), mz(z + 6));
      x.lineTo(mx(px), mz(z - 7));
      x.lineTo(mx(px + 6), mz(z + 6));
      x.fill();
    }
  rect({ x0: MAP_EXT.x0, x1: east + 9, z0: north - 9, z1: north }, "#e9d8a6");
  rect({ x0: east, x1: east + 9, z0: north - 9, z1: MAP_EXT.z1 }, "#e9d8a6");
  rect({ x0: MAP_EXT.x0, x1: MAP_EXT.x1, z0: MAP_EXT.z0, z1: north - 9 }, "#1d5f99");
  rect({ x0: east + 9, x1: MAP_EXT.x1, z0: north - 9, z1: MAP_EXT.z1 }, "#1d5f99");
  for (const i of ISLANDS) {
    x.fillStyle = "#e9d8a6";
    x.beginPath();
    x.ellipse(mx(i.x), mz(i.z), i.s * 1.15 * s, i.s * 0.95 * s, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#4d7c3a";
    x.beginPath();
    x.ellipse(mx(i.x), mz(i.z), i.s * s, i.s * 0.8 * s, 0, 0, Math.PI * 2);
    x.fill();
  }
  rect(FOREST, "#2f5d23");
  rect(FUNFAIR, "#cbbf9f");
  rect(TRACK_AREA, "#4f7f34");
  // the lake: its road round it, the sand, the water (its wavy shore)
  const lakeLine = (out: number) => {
    x.beginPath();
    for (let k = 0; k <= 120; k++) {
      const p = lakeAt((k / 120) * Math.PI * 2, out);
      if (k) x.lineTo(mx(p.x), mz(p.z));
      else x.moveTo(mx(p.x), mz(p.z));
    }
    x.closePath();
  };
  x.strokeStyle = "#2b2d31";
  x.lineWidth = LAKE.road.w * s;
  lakeLine(LAKE.road.off);
  x.stroke();
  x.fillStyle = "#e5d3a1";
  lakeLine(5);
  x.fill();
  x.fillStyle = "#3b82f6";
  lakeLine(0);
  x.fill();
  for (const r of ROADS) rect(r, "#2b2d31");
  for (let c = 0; c < GRID_C; c++)
    for (let r = 0; r < GRID_R; r++) {
      const park = c === PARK[0] && r === PARK[1];
      rect(
        { x0: edgeX(c), x1: edgeX(c) + BLOCK, z0: edgeZ(r), z1: edgeZ(r) + BLOCK },
        park ? "#3f7d2c" : c === PLAZA[0] && r === PLAZA[1] ? "#cbc3b6" : "#a8a29e",
      );
    }
  // the track: its line, as wide as it is
  x.strokeStyle = "#1c1c1f";
  x.lineWidth = TRACK_W * s;
  x.lineJoin = "round";
  x.beginPath();
  TRACK.mid.forEach((p, i) => (i ? x.lineTo(mx(p.x), mz(p.z)) : x.moveTo(mx(p.x), mz(p.z))));
  x.closePath();
  x.stroke();
  // the grandstands
  for (const g of GRANDSTANDS) rect(standBox(g), "#9ca3af");
  x.beginPath();
  x.arc(mx(PODIUM.x), mz(PODIUM.z), PODIUM.r * s, 0, Math.PI * 2);
  x.fillStyle = "#d1d5db";
  x.fill();
  // the funfair's ride plots and stone paths
  for (const z of FAIR_ZONES) rect(z, "#6aa84f");
  for (const p of FAIR_PATHS) rect(p, "#9a9286");
  // the rides: the wheel, the carousel, the coaster's rail
  x.fillStyle = "#e11d48";
  x.fillRect(mx(FAIR.wheel.x - FAIR.wheel.r), mz(FAIR.wheel.z - 1.5), FAIR.wheel.r * 2 * s, 3 * s);
  x.beginPath();
  x.arc(mx(FAIR.carousel.x), mz(FAIR.carousel.z), FAIR.carousel.r * s, 0, Math.PI * 2);
  x.fillStyle = "#f59e0b";
  x.fill();
  x.strokeStyle = "#7c3aed";
  x.lineWidth = 1.2 * s;
  x.beginPath();
  COASTER.forEach((p, i) => (i ? x.lineTo(mx(p.x), mz(p.z)) : x.moveTo(mx(p.x), mz(p.z))));
  x.closePath();
  x.stroke();
  for (const p of WORLD.plots) rect({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2 }, "#8b6b4a");
  for (const b of WORLD.buildings)
    rect({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 }, b.id === "club" ? "#f26a21" : b.roof);
}

/** The big areas, named on the big map (where each label goes). */
const AREAS = [
  { name: "🏙️ Thành phố", x: (edgeX(0) + edgeX(GRID_C) - 10) / 2, z: edgeZ(1) + BLOCK / 2 },
  { name: "🌊 Hồ lớn", x: LAKE.x, z: LAKE.z },
  { name: "🎡 Khu vui chơi", x: (FUNFAIR.x0 + FUNFAIR.x1) / 2, z: (FUNFAIR.z0 + FUNFAIR.z1) / 2 },
  { name: "🌲 Rừng thông", x: (FOREST.x0 + FOREST.x1) / 2, z: (FOREST.z0 + FOREST.z1) / 2 },
  { name: "🏁 Trường đua", x: (TRACK_AREA.x0 + TRACK_AREA.x1) / 2, z: (TRACK_AREA.z0 + TRACK_AREA.z1) / 2 },
  // (the two named islands, out at sea)
  ...ISLANDS.filter((i) => i.name).map((i) => ({ name: `🇻🇳 ${i.name}`, x: i.x, z: i.z + i.s + 8 })),
];

/** The player's arrow, at (0, 0): pointing the way they face (heading 0: +z, down the map), `size` px. */
function drawArrow(x: CanvasRenderingContext2D, heading: number, size: number) {
  x.save();
  x.rotate(-heading);
  x.scale(size / 7, size / 7);
  x.fillStyle = "#f26a21";
  x.strokeStyle = "#fff";
  x.lineWidth = 1.5;
  x.beginPath();
  x.moveTo(0, 7);
  x.lineTo(4.5, -4);
  x.lineTo(0, -1.5);
  x.lineTo(-4.5, -4);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
}

/**
 * The map in the corner: small, showing round the player (north up, the player in the middle); tapped, the whole map,
 * big, with where the player is (tapped again: small).
 */
/** The event the M key sends the map (open it, or shut it). */
const MAP_KEY_EVENT = "city-map-key";

/** The big map's zoom: from the whole map (1) in to this; past LABELS_AT, every building's and ride's name shows. */
const ZOOM_MAX = 6;
const LABELS_AT = 2;
/** The names shown when zoomed in: every building, the rides, a few other places (the plots are named apart, inside each). */
const PLACES: { name: string; x: number; z: number }[] = [
  ...WORLD.buildings.map((b) => ({ name: `${BUILDINGS[b.id].icon} ${BUILDINGS[b.id].name}`, x: b.x, z: b.z })),
  { name: "🎡 Vòng quay", x: FAIR.wheel.x, z: FAIR.wheel.z },
  { name: "🎠 Đu quay ngựa gỗ", x: FAIR.carousel.x, z: FAIR.carousel.z },
  { name: "🎢 Tàu lượn", x: FAIR.coaster.x, z: FAIR.coaster.z },
  { name: "🪂 Đu quay dây văng", x: FAIR.swing.x, z: FAIR.swing.z },
  { name: "🗼 Tháp rơi", x: FAIR.drop.x, z: FAIR.drop.z },
  { name: "🏴‍☠️ Thuyền hải tặc", x: FAIR.ship.x, z: FAIR.ship.z },
  { name: "🚗 Xe điện đụng", x: FAIR.bumper.x, z: FAIR.bumper.z },
  { name: "⛲ Đài phun nước", x: LAKE.x, z: LAKE.z },
  ...GRANDSTANDS.map((g) => ({ name: `🏟️ ${g.name}`, x: g.x, z: g.z })),
  { name: "🏆 Bảng xếp hạng", x: PODIUM.x, z: PODIUM.z },
  { name: "🏁 Trường đua", x: (TRACK_AREA.x0 + TRACK_AREA.x1) / 2, z: (TRACK_AREA.z0 + TRACK_AREA.z1) / 2 },
  { name: "🗿 Quảng trường", x: edgeX(PLAZA[0]) + BLOCK / 2, z: edgeZ(PLAZA[1]) + BLOCK / 2 },
  { name: "🌳 Công viên", x: edgeX(PARK[0]) + BLOCK / 2, z: edgeZ(PARK[1]) + BLOCK / 2 },
];

/**
 * The map in the corner: small, showing round the player (north up, the player in the middle). Tapped, the whole map,
 * big; pinched with two fingers (or the mouse wheel) it zooms, dragged it pans; zoomed in, every place's name shows.
 * Closed by its ✕ or a tap outside it.
 */
function MiniMap({
  at,
  owners,
  mine,
  onClose,
  onTeleport,
}: {
  at: MutableRefObject<THREE.Vector3>;
  /** whose each plot is (by its number), once owned */ owners?: Record<number, string>;
  /** my own plot's number (marked out, in gold) */
  mine?: number | null;
  /** it was shut (by its ✕, a tap outside, or M): on a computer, the mouse goes back to looking round */
  onClose?: () => void;
  /** go to a pinned spot (the map works out where: a road's middle, a gate) */
  onTeleport?: (spot: { x: number; z: number; h: number }) => void;
}) {
  // the pin (where on the map, and where it takes you), and a touch that may turn out to be a tap
  const [pin, setPin] = useState<{ x: number; z: number; spot: ReturnType<typeof teleportSpot> } | null>(null);
  const pinRef = useRef(pin);
  useEffect(() => {
    pinRef.current = pin;
  }, [pin]);
  const tap = useRef<{ x: number; y: number; t: number } | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const close = () => {
    setBig(false);
    onCloseRef.current?.();
  };
  const mineRef = useRef(mine);
  useEffect(() => {
    mineRef.current = mine;
  }, [mine]);
  const ownersRef = useRef(owners);
  useEffect(() => {
    ownersRef.current = owners;
  }, [owners]);
  const ref = useRef<HTMLCanvasElement>(null);
  const [big, setBig] = useState(false);
  const bigRef = useRef(false);
  // the big map's view: how far in, and the point (in the world) at its middle
  const view = useRef({ zoom: 1, cx: (MAP_EXT.x0 + MAP_EXT.x1) / 2, cz: (MAP_EXT.z0 + MAP_EXT.z1) / 2 });
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; zoom: number } | null>(null);
  // (M on a computer: open or close it; see CityGame's keys)
  useEffect(() => {
    const toggle = () => (bigRef.current ? close() : setBig(true));
    addEventListener(MAP_KEY_EVENT, toggle);
    return () => removeEventListener(MAP_KEY_EVENT, toggle);
  }, []);
  useEffect(() => {
    bigRef.current = big;
    if (big) view.current = { zoom: 1, cx: (MAP_EXT.x0 + MAP_EXT.x1) / 2, cz: (MAP_EXT.z0 + MAP_EXT.z1) / 2 };
  }, [big]);
  /** Keeps the view on the map (zoom in range, the middle where the edges stay inside). */
  const clampView = () => {
    const v = view.current;
    v.zoom = Math.max(1, Math.min(ZOOM_MAX, v.zoom));
    const hw = MAP_W / v.zoom / 2;
    const hh = MAP_H / v.zoom / 2;
    v.cx = Math.max(MAP_EXT.x0 + hw, Math.min(MAP_EXT.x1 - hw, v.cx));
    v.cz = Math.max(MAP_EXT.z0 + hh, Math.min(MAP_EXT.z1 - hh, v.cz));
  };
  /** Zooms by `f` keeping the world point under (px, py) (CSS px on the canvas) where it is. */
  const zoomAt = (f: number, px: number, py: number) => {
    const v = view.current;
    const wx = v.cx + (px / MAP_BIG_W - 0.5) * (MAP_W / v.zoom);
    const wz = v.cz + (py / MAP_BIG_H - 0.5) * (MAP_H / v.zoom);
    v.zoom *= f;
    clampView();
    v.cx = wx - (px / MAP_BIG_W - 0.5) * (MAP_W / v.zoom);
    v.cz = wz - (py / MAP_BIG_H - 0.5) * (MAP_H / v.zoom);
    clampView();
  };
  useEffect(() => {
    const cv = ref.current!;
    const k = Math.min(2, devicePixelRatio || 1);
    const town = document.createElement("canvas");
    town.width = MAP_W * TOWN_PX;
    town.height = MAP_H * TOWN_PX;
    drawTown(town.getContext("2d")!, TOWN_PX);
    const x = cv.getContext("2d")!;
    // (the wheel: zoom about the pointer; not passive, so the page doesn't scroll)
    const wheel = (e: WheelEvent) => {
      if (!bigRef.current) return;
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    cv.addEventListener("wheel", wheel, { passive: false });
    // the page itself never zooms: a trackpad pinch (ctrl + wheel) or Safari's gesture is stopped anywhere
    const noPageZoom = (e: Event) => {
      if (e.type !== "wheel" || (e as WheelEvent).ctrlKey) e.preventDefault();
    };
    window.addEventListener("wheel", noPageZoom, { passive: false });
    window.addEventListener("gesturestart", noPageZoom);
    window.addEventListener("gesturechange", noPageZoom);
    const label = (text: string, lx: number, ly: number, size: number) => {
      x.font = `bold ${size}px sans-serif`;
      x.lineWidth = Math.max(2, size * 0.3);
      x.strokeStyle = "rgba(0,0,0,0.75)";
      x.strokeText(text, lx, ly);
      x.fillStyle = "#fff";
      x.fillText(text, lx, ly);
    };
    /** My plot, marked out: a gold glow round it (breathing). */
    const markMine = (sx: (wx: number) => number, sz: (wz: number) => number, t: number) => {
      const pl = WORLD.plots.find((q) => q.n === mineRef.current);
      if (!pl) return;
      const x0 = sx(pl.x - pl.w / 2);
      const y0 = sz(pl.z - pl.d / 2);
      const pw = sx(pl.x + pl.w / 2) - x0;
      const ph = sz(pl.z + pl.d / 2) - y0;
      const glow = 0.55 + 0.45 * Math.sin(t / 300);
      x.fillStyle = `rgba(250, 204, 21, ${0.25 + 0.25 * glow})`;
      x.fillRect(x0, y0, pw, ph);
      x.lineWidth = 2;
      x.strokeStyle = `rgba(250, 204, 21, ${0.6 + 0.4 * glow})`;
      x.strokeRect(x0, y0, pw, ph);
    };
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 40) return;
      last = t;
      const w = bigRef.current ? MAP_BIG_W : MAP_SMALL;
      const h = bigRef.current ? MAP_BIG_H : MAP_SMALL;
      if (cv.width !== w * k || cv.height !== h * k) {
        cv.width = w * k;
        cv.height = h * k;
      }
      x.setTransform(k, 0, 0, k, 0, 0);
      x.imageSmoothingEnabled = true;
      const p = at.current;
      if (bigRef.current) {
        // the view: a window onto the map, its size by the zoom
        const v = view.current;
        const vw = MAP_W / v.zoom;
        const vh = MAP_H / v.zoom;
        const vx0 = v.cx - vw / 2;
        const vz0 = v.cz - vh / 2;
        const sx = (wx: number) => ((wx - vx0) / vw) * w;
        const sz = (wz: number) => ((wz - vz0) / vh) * h;
        x.drawImage(town, (vx0 - MAP_EXT.x0) * TOWN_PX, (vz0 - MAP_EXT.z0) * TOWN_PX, vw * TOWN_PX, vh * TOWN_PX, 0, 0, w, h);
        markMine(sx, sz, t);
        x.textAlign = "center";
        x.textBaseline = "middle";
        // zoomed out: the big areas' names; zoomed in: every place's
        if (v.zoom < LABELS_AT) for (const a of AREAS) label(a.name, sx(a.x), sz(a.z), 10);
        else {
          // small, and a name that would land on one already drawn waits for a closer zoom
          const size = Math.min(9.5, 5 + v.zoom * 0.8);
          x.font = `bold ${size}px sans-serif`;
          const taken: { x0: number; x1: number; y0: number; y1: number }[] = [];
          // every plot first, named inside itself: "Nhà <owner>" once someone owns it, else "Ô đất n" (just "n" when tight)
          for (const pl of WORLD.plots) {
            const lx = sx(pl.x);
            const ly = sz(pl.z);
            const pw = (pl.w / vw) * w - 3;
            if (lx + pw < 0 || lx - pw > w || ly < -10 || ly > h + 10) continue;
            const owner = ownersRef.current?.[pl.n];
            const fits = (t: string) => x.measureText(t).width <= pw;
            const text = owner
              ? ([`Nhà ${owner}`, owner, owner.split(" ").pop() ?? owner].find(fits) ?? `${pl.n}`)
              : fits(`Ô đất ${pl.n}`)
                ? `Ô đất ${pl.n}`
                : `${pl.n}`;
            const hw = Math.min(pw, x.measureText(text).width) / 2 + 1;
            taken.push({ x0: lx - hw, x1: lx + hw, y0: ly - size / 2 - 1, y1: ly + size / 2 + 1 });
            label(text, lx, ly, size);
          }
          for (const pl of PLACES) {
            const lx = sx(pl.x);
            const ly = sz(pl.z);
            const hw = x.measureText(pl.name).width / 2 + 1;
            const hh = size / 2 + 1;
            if (lx + hw < 0 || lx - hw > w || ly + hh < 0 || ly - hh > h) continue;
            const box = { x0: lx - hw, x1: lx + hw, y0: ly - hh, y1: ly + hh };
            if (taken.some((b) => b.x0 < box.x1 && box.x0 < b.x1 && b.y0 < box.y1 && box.y0 < b.y1)) continue;
            taken.push(box);
            label(pl.name, lx, ly, size);
          }
        }
        // the pin, if one's been put down
        const pin = pinRef.current;
        if (pin) {
          x.textAlign = "center";
          x.textBaseline = "bottom";
          x.font = "22px sans-serif";
          x.fillText("📍", sx(pin.x), sz(pin.z) + 3);
        }
        x.translate(sx(p.x), sz(p.z));
        drawArrow(x, p.y, 7);
      } else {
        // VIEW m round the player, the player in the middle
        const sx = (p.x - MAP_EXT.x0 - VIEW / 2) * TOWN_PX;
        const sz = (p.z - MAP_EXT.z0 - VIEW / 2) * TOWN_PX;
        x.fillStyle = "#4b7a33";
        x.fillRect(0, 0, w, h);
        x.drawImage(town, sx, sz, VIEW * TOWN_PX, VIEW * TOWN_PX, 0, 0, w, h);
        markMine(
          (wx) => ((wx - (p.x - VIEW / 2)) / VIEW) * w,
          (wz) => ((wz - (p.z - VIEW / 2)) / VIEW) * h,
          t,
        );
        x.translate(w / 2, h / 2);
        drawArrow(x, p.y, 6);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      cv.removeEventListener("wheel", wheel);
      window.removeEventListener("wheel", noPageZoom);
      window.removeEventListener("gesturestart", noPageZoom);
      window.removeEventListener("gesturechange", noPageZoom);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  // the fingers on the big map: one drags it about, two pinch it in or out
  const pos = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!big) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, pos(e));
    tap.current = fingers.current.size === 1 ? { ...pos(e), t: performance.now() } : null;
    if (fingers.current.size === 2) {
      const [a, b] = [...fingers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.current.zoom };
    }
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const f = fingers.current;
    const prev = f.get(e.pointerId);
    if (!big || !prev) return;
    const now = pos(e);
    f.set(e.pointerId, now);
    const v = view.current;
    if (f.size >= 2 && pinch.current) {
      const [a, b] = [...f.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const target = pinch.current.zoom * (d / Math.max(1, pinch.current.d));
      zoomAt(target / v.zoom, (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (f.size === 1) {
      v.cx -= ((now.x - prev.x) / MAP_BIG_W) * (MAP_W / v.zoom);
      v.cz -= ((now.y - prev.y) / MAP_BIG_H) * (MAP_H / v.zoom);
      clampView();
    }
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(e.pointerId);
    if (fingers.current.size < 2) pinch.current = null;
    // a tap (one finger, hardly moved, quick): the pin goes there
    const t = tap.current;
    tap.current = null;
    if (!big || !t || fingers.current.size) return;
    const now = pos(e);
    if (Math.hypot(now.x - t.x, now.y - t.y) > 8 || performance.now() - t.t > 450) return;
    const v = view.current;
    const wx = v.cx + (now.x / MAP_BIG_W - 0.5) * (MAP_W / v.zoom);
    const wz = v.cz + (now.y / MAP_BIG_H - 0.5) * (MAP_H / v.zoom);
    const spot = teleportSpot(wx, wz);
    setPin({ x: wx, z: wz, spot });
  };
  return (
    <>
      {/* open: a tap anywhere outside it closes it */}
      {big && <div data-nolock className="pointer-events-auto fixed inset-0 z-[5]" onClick={close} aria-hidden="true" />}
      <div className="relative z-[6] shrink-0" style={{ width: MAP_SMALL, height: MAP_SMALL }}>
        <canvas
          ref={ref}
          role="img"
          aria-label="Bản đồ (bấm để mở; mở rồi: hai ngón tay hoặc lăn chuột để phóng to, kéo để di chuyển)"
          onClick={() => !big && setBig(true)}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="pointer-events-auto absolute left-0 top-0 touch-none rounded-xl shadow-lg shadow-black/40 ring-2 ring-white/30"
          style={big ? { width: MAP_BIG_W, height: MAP_BIG_H } : { width: MAP_SMALL, height: MAP_SMALL }}
        />
        {/* with a pin down: go there (to the nearest road's middle, or a gate) */}
        {big && pin && (
          <div
            className="pointer-events-auto absolute flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/70 py-1 pl-3 pr-1 text-xs ring-1 ring-white/20"
            style={{ left: MAP_BIG_W / 2, top: MAP_BIG_H - 46 }}
          >
            <span className="whitespace-nowrap text-white/80">📍 {pin.spot.place}</span>
            <button
              type="button"
              onClick={() => {
                onTeleport?.(pin.spot);
                setPin(null);
                close();
              }}
              className="whitespace-nowrap rounded-full bg-ember px-3 py-1.5 text-sm font-bold active:scale-95"
            >
              🧭 Dịch chuyển
            </button>
          </div>
        )}
        {big && (
          <button
            type="button"
            aria-label="Đóng bản đồ"
            onClick={close}
            className="pointer-events-auto absolute left-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-base text-white ring-1 ring-white/30"
          >
            ✕
          </button>
        )}
      </div>
    </>
  );
}

/** The breath bar beside the run button: shown while not full (red once run out, till it's back enough). */
function Breath({ stamina }: { stamina: MutableRefObject<{ v: number; out: boolean; free?: number }> }) {
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const { v, out } = stamina.current;
      if (box.current) box.current.style.opacity = v >= 0.999 ? "0" : "1";
      if (bar.current) {
        bar.current.style.height = `${v * 100}%`;
        bar.current.style.background = out ? "#ef4444" : v < 0.3 ? "#f59e0b" : "#22c55e";
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stamina]);
  return (
    <div
      ref={box}
      className="pointer-events-none absolute bottom-[11.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+74px)] h-[52px] w-2 overflow-hidden rounded-full bg-black/40 ring-1 ring-white/30 transition-opacity"
    >
      <div ref={bar} className="absolute inset-x-0 bottom-0 rounded-full" />
    </div>
  );
}

/** The hour as hh:mm, and its part of the day. */
function clockText(h: number) {
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  // 23h–1h đêm, 2h–10h sáng, 11h–12h trưa, 13h–18h chiều, the rest (19h–22h) tối
  const part = hh >= 23 || hh <= 1 ? "🌙 Đêm" : hh <= 10 ? "🌤️ Sáng" : hh <= 12 ? "☀️ Trưa" : hh <= 18 ? "⛅ Chiều" : "🌆 Tối";
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} · ${part}`;
}

/**
 * Ride or Die City (phase 1): the town in 3D, the player walking about it (landscape only), the traffic, a few people,
 * the day going round with the wall clock (the same hour for everyone), the keepers to talk to.
 */
/** Where the campsites are (round them all). */
const CAMP_BOX = {
  x0: Math.min(...CAMPS.map((c) => c.x)) - 8,
  x1: Math.max(...CAMPS.map((c) => c.x)) + 8,
  z0: Math.min(...CAMPS.map((c) => c.z)) - 8,
  z1: Math.max(...CAMPS.map((c) => c.z)) + 8,
};

/** A setting's switch: its name, a sliding knob. */
function Toggle({ label, on, set, hint }: { label: string; on: boolean; set: () => void; hint?: string }) {
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={set}
        className="flex w-full items-center justify-between gap-3 text-sm font-semibold"
      >
        <span>{label}</span>
        <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-ember" : "bg-white/20"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[1.375rem]" : "left-0.5"}`} />
        </span>
      </button>
      {hint && <p className="mt-1 text-[11px] leading-snug text-white/50">{hint}</p>}
    </div>
  );
}

/** The shadows redrawn every Q.shadowEvery frames (a phone: not every frame), not left to redraw themselves. */
function ShadowPace() {
  const gl = useThree((s) => s.gl);
  const n = useRef(0);
  useEffect(() => {
    gl.shadowMap.autoUpdate = Q.shadowEvery <= 1;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);
  useFrame(() => {
    if (Q.shadowEvery <= 1) return;
    if (++n.current % Q.shadowEvery === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

/**
 * Everything made ready once the town is built: every material's shader compiled and every picture (signs, labels)
 * sent to the GPU, so turning round doesn't stutter as each new thing comes into view for the first time.
 */
function Warmup() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const t = setTimeout(() => {
      gl.compile(scene, camera);
      const seen = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const mats = (o as THREE.Mesh).material;
        for (const m of Array.isArray(mats) ? mats : mats ? [mats] : []) {
          const map = (m as THREE.MeshStandardMaterial).map;
          if (map && !seen.has(map)) {
            seen.add(map);
            gl.initTexture(map);
          }
        }
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [gl, scene, camera]);
  return null;
}

/** ?debug: the frame rate, the draw calls and triangles of a frame, the resolution, twice a second. */
function Stats({ out }: { out: MutableRefObject<HTMLParagraphElement | null> }) {
  const gl = useThree((s) => s.gl);
  const acc = useRef({ frames: 0, t: 0 });
  useFrame((st, dt) => {
    const a = acc.current;
    a.frames++;
    a.t += dt;
    if (a.t < 0.5 || !out.current) return;
    const i = gl.info.render;
    out.current.textContent = `${Math.round(a.frames / a.t)} fps · ${i.calls} lệnh vẽ · ${Math.round(i.triangles / 1000)}k tam giác · dpr ${st.viewport.dpr} · ${Q.high ? "đồ họa đẹp" : "đồ họa nhẹ"}`;
    a.frames = 0;
    a.t = 0;
  });
  return null;
}

/** Where a member's first visit starts: the plaza, a few steps south of the logo. */
const PLAZA_SPOT = { x: edgeX(PLAZA[0]) + BLOCK / 2, z: edgeZ(PLAZA[1]) + BLOCK / 2 + 5 };

export default function CityGame({
  name,
  look,
  plot,
  owners,
  homes,
  me,
  gameUrl,
  token,
  fixedHour,
}: {
  /** null: a guest (a blank figure; nothing kept, no server) */
  name: string | null;
  look: CityLook | null;
  plot: number | null;
  owners: Record<number, string>;
  homes: Record<number, Home>;
  me: string | null;
  gameUrl: string | null;
  token: string | null;
  /** (tests only: the hour held still) */
  fixedHour?: number;
}) {
  const guest = name === null;
  // a member's first visit (nothing picked yet) starts at the plaza
  useState(() => {
    if (!guest && !look)
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(PLAZA_SPOT));
      } catch {}
  });
  const [myLook, setMyLook] = useState(look);
  const [myPlot, setMyPlot] = useState(plot);
  const [plotOwners, setPlotOwners] = useState(owners);
  const [myHomes, setMyHomes] = useState(homes);
  // (the homes' walls, for bumping into)
  useEffect(() => {
    HOME_WALLS.length = 0;
    for (const p of WORLD.plots) if (myHomes[p.n]) HOME_WALLS.push(homeBox(p, myHomes[p.n].kind), ...fenceBoxes(p));
  }, [myHomes]);
  // standing on my own plot: the build button shows
  const [onMine, setOnMine] = useState(false);
  const [building, setBuilding] = useState(false);
  // the dressing room: on the first visit (must), or opened from the name (may)
  const [dressing, setDressing] = useState(false);
  // a member's first visit: pick what to wear, then draw a plot (a guest: neither)
  const stage = guest ? null : !myLook ? "dress" : myPlot === null ? "draw" : null;
  const shown = guest ? GUEST_LOOK : lookOf(myLook ?? START_LOOK.f);
  // on a computer: a click on the game (on nothing else: no button, the map, the phone) holds the mouse, which then turns
  // the view; TAB (or Esc) lets it go
  const root = useRef<HTMLDivElement>(null);
  const [locked, setLocked] = useState(false);
  const [mouseKind] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(pointer: fine)").matches);
  const input = useRef<Input>({ x: 0, y: 0, run: false, runBtn: false, jump: false });
  const stamina = useRef<{ v: number; out: boolean; free?: number }>({ v: 1, out: false });
  const [running, setRunning] = useState(false);
  const [phone, setPhone] = useState(false);
  const sky = useRef<Sky>({ night: 0 });
  const focus = useRef(new THREE.Vector3());
  const playerAt = useRef(new THREE.Vector3());
  const [dpr, setDpr] = useState(Q.dpr[1]);
  // "Đồ họa đẹp": on or off (the scene is built again with the other settings)
  const [hq, setHq] = useState(Q.high);
  const [settings, setSettings] = useState(false);
  const toggleHq = () => {
    const next = !hq;
    setQuality(next);
    setDpr(Q.dpr[1]);
    setHq(next);
  };
  const statsOut = useRef<HTMLParagraphElement>(null);
  // in town with the others (members only): where everyone is, what they say
  const sitRef = useRef(false);
  const heightRef = useRef({ y: 0, air: 0 });
  const teleportTo = useRef<{ x: number; z: number; h: number } | null>(null);
  const town = useCityPresence({
    url: gameUrl,
    token: guest ? null : token,
    me,
    look: myLook,
    at: playerAt,
    sitting: sitRef,
    height: heightRef,
  });
  const [bubbles, setBubbles] = useState<Record<string, string>>({});
  const [chatOpen, setChatOpen] = useState(false);
  const chatReady = useRef(false);
  useEffect(() => {
    chatReady.current = town.status === "online";
  }, [town.status]);
  const [chatText, setChatText] = useState("");
  // (the log on screen shows the last 15 s: "now", moved on when a line comes and again after)
  const [logNow, setLogNow] = useState(0);
  // each new line hangs over its speaker for BUBBLE_MS
  const seenLines = useRef(0);
  useEffect(() => {
    const fresh = town.lines.slice(seenLines.current);
    seenLines.current = town.lines.length;
    for (const l of fresh) {
      setBubbles((b) => ({ ...b, [l.id]: l.text }));
      setTimeout(
        () => setBubbles((b) => (b[l.id] === l.text ? Object.fromEntries(Object.entries(b).filter(([k]) => k !== l.id)) : b)),
        BUBBLE_MS,
      );
    }
    // (and the log on screen fades: a redraw a little after)
    if (fresh.length) {
      setLogNow(Date.now());
      setTimeout(() => setLogNow(Date.now()), 15500);
    }
  }, [town.lines]);
  // (four times a second: am I on my own plot?)
  useEffect(() => {
    const plot = guest ? undefined : WORLD.plots.find((p) => p.n === myPlot);
    const t = setInterval(() => {
      const p = playerAt.current;
      setOnMine(!!plot && Math.abs(p.x - plot.x) < plot.w / 2 && Math.abs(p.z - plot.z) < plot.d / 2);
    }, 250);
    return () => clearInterval(t);
  }, [myPlot, guest]);
  const yaw = useRef(0);
  const tilt = useRef(0);
  const view = useRef<View>({ faded: new Set(), version: 0 });
  const [near, setNear] = useState<Talk | null>(null);
  const [talk, setTalk] = useState<Talk | null>(null);
  // inside a building (its panel open)
  const [inside, setInside] = useState<BuildingId | null>(null);
  const now = useCallback(() => fixedHour ?? hourNow(), [fixedHour]);
  const [clock, setClock] = useState(() => clockText(now()));
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setClock(clockText(now())), 1000);
    return () => clearInterval(t);
  }, [now]);
  // keys: WASD / arrows, Shift to run, E to talk
  useEffect(() => {
    const down = new Set<string>();
    const sync = () => {
      const i = input.current;
      i.x = (down.has("d") || down.has("arrowright") ? 1 : 0) - (down.has("a") || down.has("arrowleft") ? 1 : 0);
      i.y = (down.has("s") || down.has("arrowdown") ? 1 : 0) - (down.has("w") || down.has("arrowup") ? 1 : 0);
      i.run = down.has("shift");
    };
    const kd = (e: KeyboardEvent) => {
      // (typing in a field, e.g. logging in on the phone: the keys are the field's)
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea")) return;
      // Enter: say something (in town with the others)
      if (e.key === "Enter" && chatReady.current) {
        e.preventDefault();
        if (document.pointerLockElement) document.exitPointerLock();
        setChatOpen(true);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "e") setTalk((t) => (t ? null : nearRef.current));
      if (k === " ") {
        e.preventDefault();
        input.current.jump = true;
      }
      down.add(k);
      sync();
    };
    const ku = (e: KeyboardEvent) => {
      down.delete(e.key.toLowerCase());
      sync();
    };
    addEventListener("keydown", kd);
    // M (a computer's): the big map, open or shut, and the mouse let go to use it. Its own listener, first in line (the
    // capture phase), knowing M by its place, its letter or its old number, whatever the keyboard's input mode
    const mapKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea")) return;
      if (e.code !== "KeyM" && e.key?.toLowerCase() !== "m" && e.keyCode !== 77) return;
      if (document.pointerLockElement) document.exitPointerLock();
      dispatchEvent(new Event(MAP_KEY_EVENT));
    };
    document.addEventListener("keydown", mapKey, true);
    addEventListener("keyup", ku);
    return () => {
      removeEventListener("keydown", kd);
      document.removeEventListener("keydown", mapKey, true);
      removeEventListener("keyup", ku);
    };
  }, []);
  const nearRef = useRef<Talk | null>(null);
  const seat = useRef<Bench | null>(null);
  const [bench, setBench] = useState<Bench | null>(null);
  const [sitting, setSitting] = useState(false);
  useEffect(() => {
    sitRef.current = sitting;
  }, [sitting]);
  const onNear = useCallback((t: Talk | null) => {
    nearRef.current = t;
    setNear(t);
    if (!t) setTalk(null);
  }, []);

  // into the town: full screen, held sideways where the phone allows it (Android; an iPhone only shows the hint)
  const [full, setFull] = useState(false);
  const [fsHelp, setFsHelp] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!fullscreenEl());
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
      if (fullscreenEl()) exitFull();
    };
  }, []);
  // the music: a chill loop (on unless turned off here; the app's own music waits meanwhile)
  const music = useRef<Lofi | null>(null);
  // (the page only runs in the browser: the choice is read straight away)
  const [musicOn, setMusicOn] = useState(() => {
    try {
      return localStorage.getItem(MUSIC_KEY) !== "0";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    holdMusic(true);
    return () => {
      holdMusic(false);
      music.current?.close();
    };
  }, []);
  const toggleMusic = () => {
    const on = !musicOn;
    setMusicOn(on);
    try {
      localStorage.setItem(MUSIC_KEY, on ? "1" : "0");
    } catch {}
    if (on) (music.current ??= lofi()).start();
    else music.current?.stop();
  };
  const start = async () => {
    setStarted(true);
    // (sound may only start on a tap: this one)
    if (musicOn) (music.current ??= lofi()).start();
    await enterFull();
  };
  // the ⛶ button: in and out of full screen; where the phone can't (an iPhone), how to get the app's own window
  const toggleFull = async () => {
    if (fullscreenEl()) return exitFull();
    if (!(await enterFull())) setFsHelp(true);
  };

  const busy = !started || phone || dressing || building || chatOpen || inside !== null || stage !== null || talk !== null;
  /** A click on the game itself (not a button, the map, a field or the phone): the mouse is held, to look round with. */
  const lockMouse = (e: React.MouseEvent) => {
    if (!mouseKind || e.button !== 0 || busy || document.pointerLockElement) return;
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select, [role=img], [role=dialog], [data-nolock]")) return;
    root.current?.requestPointerLock?.();
  };
  /** Back to looking round with the mouse (a computer's), once the map is shut. */
  const relock = () => {
    if (mouseKind && !busy && !document.pointerLockElement) root.current?.requestPointerLock?.();
  };
  useEffect(() => {
    const change = () => setLocked(document.pointerLockElement === root.current);
    // held: the mouse turns the view round (sideways) and up and down, like a swipe
    const move = (e: MouseEvent) => {
      if (document.pointerLockElement !== root.current) return;
      yaw.current -= e.movementX * MOUSE_SWING;
      tilt.current = THREE.MathUtils.clamp(tilt.current + e.movementY * MOUSE_SWING, -TILT_DOWN, TILT_UP);
    };
    // TAB lets it go (Esc does by itself)
    const tab = (e: KeyboardEvent) => {
      if (e.key === "Tab" && document.pointerLockElement === root.current) {
        e.preventDefault();
        document.exitPointerLock();
      }
    };
    document.addEventListener("pointerlockchange", change);
    document.addEventListener("mousemove", move);
    addEventListener("keydown", tab);
    return () => {
      document.removeEventListener("pointerlockchange", change);
      document.removeEventListener("mousemove", move);
      removeEventListener("keydown", tab);
    };
  }, []);
  // (something to read or tap came up: the mouse is let go)
  useEffect(() => {
    if (busy && document.pointerLockElement) document.exitPointerLock();
  }, [busy]);

  return (
    <div ref={root} onMouseDown={lockMouse} className="fixed inset-0 z-[70] select-none overflow-hidden bg-black text-white">
      <Canvas
        key={hq ? "hq" : "lq"}
        shadows={Q.shadows}
        dpr={dpr}
        camera={{ fov: FOV, near: 0.5, far: Q.far }}
        gl={{ antialias: Q.antialias, powerPreference: "high-performance" }}
      >
        {/* the resolution follows how smoothly it runs (down a step while frames drop, back up when there's room) */}
        <PerformanceMonitor
          flipflops={3}
          onFallback={() => setDpr(Q.dpr[0])}
          onDecline={() => setDpr((d) => Math.max(Q.dpr[0], Math.round((d - 0.25) * 100) / 100))}
          onIncline={() => setDpr((d) => Math.min(Q.dpr[1], Math.round((d + 0.25) * 100) / 100))}
        />
        <ShadowPace />
        <Warmup />
        {DEBUG && <Stats out={statsOut} />}
        <fog attach="fog" args={["#8ecae6", Q.fog[0], Q.fog[1]]} />
        <Suspense fallback={null}>
          <DayNight sky={sky} focus={focus} hour={now} />
          <Still>
            <Ground />
          </Still>
          <Houses player={playerAt} view={view} sky={sky} />
          <Windows sky={sky} view={view} />
          <Still version={JSON.stringify([plotOwners, myPlot, Object.keys(myHomes)])}>
            <Plots owners={plotOwners} mine={guest ? null : myPlot || null} built={myHomes} />
          </Still>
          <Homes homes={myHomes} player={playerAt} />
          <Trees player={playerAt} />
          <Lamps sky={sky} player={playerAt} />
          <Plaza sky={sky} />
          <Still>
            <Park />
          </Still>
          <Billboards />
          <Still>
            <RaceTrack />
          </Still>
          <Still>
            <Grandstands />
          </Still>
          <Podium />
          <Lake />
          {/* (the funfair: skipped from afar unless the graphics are on high; its wheel and coaster show over the town then) */}
          <NearBox box={FUNFAIR} pad={90} always={Q.high}>
            <Funfair />
            <FunfairLights sky={sky} />
          </NearBox>
          <Still>
            <Edges />
          </Still>
          {/* (the campsites, in the pines: only near) */}
          <NearBox box={CAMP_BOX} pad={70}>
            <Camps sky={sky} player={playerAt} />
          </NearBox>
          <Still>
            <TrafficLights />
          </Still>
          {/* the town's people (and the delivery riders), drawn together: a part shape a draw */}
          <Crowd>
            <Others people={town.people} others={town.others} bubbles={bubbles} />
            <Traffic player={playerAt} sky={sky} />
            <Walkers />
            <Keepers player={playerAt} />
          </Crowd>
          <Benches />
          <Player
            input={input}
            name={name ?? "Khách"}
            look={shown}
            bubble={me ? bubbles[me] : undefined}
            height={heightRef}
            taken={town.others}
            teleport={teleportTo}
            focus={focus}
            at={playerAt}
            yaw={yaw}
            tilt={tilt}
            onNear={onNear}
            seat={seat}
            onBench={setBench}
            onStand={() => setSitting(false)}
            stamina={stamina}
            onRun={setRunning}
          />
        </Suspense>
      </Canvas>

      {DEBUG && (
        <p
          ref={statsOut}
          className="pointer-events-none absolute bottom-2 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded bg-black/70 px-2 py-0.5 font-mono text-[11px] text-lime-300"
        />
      )}
      {/* the top bar: the map, the hour; who you are, full screen, out */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 px-[max(0.75rem,env(safe-area-inset-left))] pt-3">
        <MiniMap
          at={playerAt}
          owners={plotOwners}
          mine={guest ? null : myPlot || null}
          onClose={relock}
          onTeleport={(spot) => (teleportTo.current = spot)}
        />
        <div className="flex items-center gap-2">
          <p className="whitespace-nowrap rounded-full bg-black/45 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/15">{clock}</p>
          {/* in town with the others: how many are here (or the connection's state) */}
          {town.status !== "off" && (
            <p className="whitespace-nowrap rounded-full bg-black/45 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/15">
              {town.status === "online"
                ? `🟢 ${town.people.length + 1}`
                : town.status === "waking"
                  ? "⏳ Đang thức dậy…"
                  : town.status === "offline"
                    ? "🔴 Mất kết nối"
                    : "Đang kết nối…"}
            </p>
          )}
        </div>
        <div className="flex items-start gap-2">
          {guest ? (
            <button
              type="button"
              onClick={() => setPhone(true)}
              className="pointer-events-auto whitespace-nowrap rounded-full bg-black/45 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/15"
            >
              👤 Khách · <span className="text-ember">Đăng nhập</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDressing(true)}
              aria-label="Đổi trang phục"
              className="pointer-events-auto max-w-[40vw] truncate whitespace-nowrap rounded-full bg-black/45 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/15"
            >
              👕 {name}
            </button>
          )}
          {town.status === "online" && (
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              aria-label="Chat"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-lg ring-1 ring-white/20"
            >
              💬
            </button>
          )}
          {/* the settings: music, and how much it draws */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSettings((v) => !v)}
              aria-label="Cài đặt"
              aria-expanded={settings}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-lg ring-1 ring-white/20"
            >
              ⚙️
            </button>
            {settings && (
              <>
                <div
                  data-nolock
                  className="pointer-events-auto fixed inset-0 z-[5]"
                  onClick={() => setSettings(false)}
                  aria-hidden="true"
                />
                <div
                  role="dialog"
                  aria-label="Cài đặt"
                  className="pointer-events-auto absolute right-0 top-12 z-[6] w-60 space-y-3 rounded-2xl bg-black/80 p-3 ring-1 ring-white/15 backdrop-blur"
                >
                  <Toggle label="🎵 Nhạc" on={musicOn} set={toggleMusic} />
                  <Toggle
                    label="✨ Đồ họa đẹp"
                    on={hq}
                    set={toggleHq}
                    hint={PHONE ? "Nhiều đèn hơn, nhìn xa hơn. Tắt để mượt hơn." : "Bóng đổ, nhiều đèn hơn, nhìn xa hơn."}
                  />
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={toggleFull}
            aria-label={full ? "Thoát toàn màn hình" : "Toàn màn hình"}
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-lg ring-1 ring-white/20"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
            </svg>
          </button>
          <Link
            href="/game?tab=online"
            aria-label="Rời thành phố"
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-lg ring-1 ring-white/20"
          >
            ✕
          </Link>
        </div>
      </div>
      {fsHelp && (
        <div className="absolute left-1/2 top-16 w-[min(92vw,26rem)] -translate-x-1/2 space-y-2 rounded-2xl bg-black/80 p-4 text-sm ring-1 ring-white/15 backdrop-blur">
          <p className="font-semibold text-gold">Máy này không cho trang web chạy toàn màn hình</p>
          <p className="text-white/80">
            iPhone: mở app bằng Safari → nút Chia sẻ → <b>Thêm vào MH chính</b>, rồi mở Ride or Die từ màn hình chính: app chạy riêng, không
            còn thanh trình duyệt.
          </p>
          <div className="text-right">
            <button type="button" onClick={() => setFsHelp(false)} className="rounded-full bg-white/15 px-4 py-1.5 font-semibold">
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      <Stick input={input} />
      <Swipe yaw={yaw} tilt={tilt} />

      {/* above the phone: jump (on the press, not the release: it answers at once) */}
      <button
        type="button"
        aria-label="Nhảy"
        onPointerDown={(e) => {
          e.preventDefault();
          input.current.jump = true;
        }}
        className="absolute bottom-[6.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+6px)] flex h-[60px] w-[60px] touch-none flex-col items-center justify-center rounded-full bg-white/20 text-xs font-bold ring-2 ring-white/40 backdrop-blur-sm active:scale-90 active:bg-white/35"
      >
        <span className="text-xl leading-none">⤒</span>
        Nhảy
      </button>
      {/* and beside it: talk to whoever is near */}
      {/* above the jump button: run (while moving; off when the stick is let go, or out of breath), its breath beside it */}
      <button
        type="button"
        aria-label="Chạy"
        aria-pressed={running}
        onPointerDown={(e) => {
          e.preventDefault();
          if (stamina.current.out) return;
          input.current.runBtn = !input.current.runBtn;
          setRunning(input.current.runBtn);
        }}
        className={`absolute bottom-[11.25rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+6px)] flex h-[60px] w-[60px] touch-none flex-col items-center justify-center rounded-full text-xs font-bold ring-2 backdrop-blur-sm active:scale-90 ${
          running ? "bg-ember/80 ring-white/70" : "bg-white/20 ring-white/40"
        }`}
      >
        <span className="text-xl leading-none">🏃</span>
        Chạy
      </button>
      <Breath stamina={stamina} />
      {/* the chat: the last few lines (for 15 s), and the box to type in */}
      {town.lines.length > 0 && (
        <div className="pointer-events-none absolute left-[max(0.75rem,env(safe-area-inset-left))] top-24 max-w-[38vw] space-y-1">
          {town.lines
            .filter((l) => logNow - l.at < 15000)
            .slice(-4)
            .map((l) => (
              <p key={`${l.id}${l.at}`} className="truncate rounded-lg bg-black/45 px-2 py-1 text-[11px]">
                <b className="text-gold">{l.name}:</b> {l.text}
              </p>
            ))}
        </div>
      )}
      {chatOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            town.say(chatText);
            setChatText("");
            setChatOpen(false);
          }}
          className="pointer-events-auto absolute bottom-4 left-1/2 z-20 flex w-[min(92vw,30rem)] -translate-x-1/2 gap-2 rounded-2xl bg-black/75 p-2 ring-1 ring-white/15 backdrop-blur"
        >
          <input
            autoFocus
            value={chatText}
            maxLength={80}
            onChange={(e) => setChatText(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setChatOpen(false)}
            placeholder="Nói gì đó với mọi người…"
            className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-sm outline-none ring-1 ring-white/15 focus:ring-ember"
          />
          <button type="submit" className="rounded-xl bg-ember px-4 text-sm font-bold">
            Gửi
          </button>
          <button type="button" onClick={() => setChatOpen(false)} aria-label="Đóng chat" className="rounded-xl bg-white/10 px-3 text-sm">
            ✕
          </button>
        </form>
      )}
      {/* the right thumb: the phone */}
      <button
        type="button"
        aria-label="Điện thoại"
        onClick={() => setPhone(true)}
        className="absolute bottom-6 right-[max(1.5rem,env(safe-area-inset-right))] flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full bg-white/20 text-[10px] font-bold ring-2 ring-white/40 backdrop-blur-sm active:scale-90"
      >
        <span className="text-3xl leading-none">📱</span>
      </button>
      {phone && <Phone time={clock.split(" ")[0]} guest={guest} close={() => setPhone(false)} />}
      {/* on my own plot: build (a house, its sign) */}
      {onMine && !guest && !!myPlot && !building && (
        <button
          type="button"
          onClick={() => setBuilding(true)}
          aria-label="Xây nhà"
          className="absolute bottom-[7.25rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          🏠 {myHomes[myPlot] ? "Sửa nhà" : "Xây nhà"}
        </button>
      )}
      {building && !!myPlot && (
        <BuildHome
          plot={myPlot}
          name={name ?? ""}
          now={myHomes[myPlot] ?? null}
          cancel={() => setBuilding(false)}
          done={(h) => {
            setMyHomes((m) => ({ ...m, [myPlot]: h }));
            setBuilding(false);
          }}
        />
      )}
      {/* left of the run button: sit on the bench nearby, or stand up */}
      {(sitting || bench) && (
        <button
          type="button"
          onClick={() => {
            if (sitting) {
              seat.current = null;
              setSitting(false);
            } else if (bench) {
              seat.current = bench;
              setSitting(true);
            }
          }}
          className="absolute bottom-[7.25rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-sky-600 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          {sitting ? "🧍 Đứng dậy" : "🪑 Ngồi"}
        </button>
      )}
      {near && !talk && (
        <div className="absolute bottom-9 right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] flex gap-2">
          {/* at a building's door: go in (its own panel) */}
          {near.id in BUILDINGS && (
            <button
              type="button"
              onClick={() => setInside(near.id as BuildingId)}
              className="rounded-full bg-sky-600 px-5 py-3 text-base font-bold shadow-lg shadow-black/40 active:scale-95"
            >
              🚪 Vào
            </button>
          )}
          <button
            type="button"
            onClick={() => setTalk(near)}
            className="rounded-full bg-ember px-5 py-3 text-base font-bold shadow-lg shadow-black/40 active:scale-95"
          >
            💬 {near.npc}
          </button>
        </div>
      )}
      {inside && (
        <BuildingPanel
          id={inside}
          guest={guest}
          owners={plotOwners}
          homes={myHomes}
          mine={guest ? null : myPlot || null}
          close={() => setInside(null)}
          onEffect={(e) => {
            if (e === "refill") stamina.current = { ...stamina.current, v: 1, out: false };
            if (e === "tireless") stamina.current = { ...stamina.current, v: 1, out: false, free: performance.now() + TIRELESS_MS };
          }}
        />
      )}
      {talk && (
        <div className="absolute bottom-4 left-1/2 w-[min(92vw,30rem)] -translate-x-1/2 space-y-2 rounded-2xl bg-black/75 p-4 ring-1 ring-white/15 backdrop-blur">
          <p className="text-xs font-semibold text-gold">{talk.place}</p>
          <p className="text-sm">
            <b className="text-ember">{talk.npc}:</b> {talk.greet}
          </p>
          <div className="text-right">
            <button type="button" onClick={() => setTalk(null)} className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold">
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* first: a tap to go in (full screen and sideways need a tap) */}
      {!started && (
        <button
          type="button"
          onClick={start}
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 text-center backdrop-blur-sm"
        >
          <p className="text-3xl font-black text-gold">🏙️ Ride or Die City</p>
          <p className="animate-pulse text-lg font-semibold">Chạm để vào thành phố</p>
          <p className="text-xs text-white/60">Cần gạt bên trái để đi · giữ gạt hết cỡ để chạy</p>
        </button>
      )}

      {mouseKind && started && !busy && (
        <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/40 px-3 py-1 text-[11px] text-white/70">
          {locked ? "Di chuột để nhìn quanh · TAB hiện chuột · M bản đồ" : "Bấm vào màn hình để nhìn quanh bằng chuột · M bản đồ"}
        </p>
      )}
      {/* a member's first visit: what to wear, then the plot draw; later the dressing room from the name */}
      {(stage === "dress" || dressing) && (
        <CharacterCreator
          initial={stage === "dress" ? null : myLook}
          cancel={stage === "dress" ? undefined : () => setDressing(false)}
          done={(l) => {
            setMyLook(l);
            setDressing(false);
          }}
        />
      )}
      {stage === "draw" && !dressing && (
        <PlotDraw
          owners={plotOwners}
          done={(n) => {
            setMyPlot(n ?? 0);
            if (n && name) setPlotOwners((o) => ({ ...o, [n]: name }));
          }}
        />
      )}

      {/* held upright: ask to turn it */}
      <div className="absolute inset-0 hidden flex-col items-center justify-center gap-4 bg-black px-8 text-center portrait:flex">
        <div className="animate-[spin_2.4s_ease-in-out_infinite] text-6xl">📱</div>
        <p className="text-xl font-bold">Xoay ngang điện thoại để chơi</p>
        <p className="text-sm text-white/60">iPhone: tắt khoá xoay dọc trong Trung tâm điều khiển nếu màn hình không xoay.</p>
        <Link href="/game?tab=online" className="mt-2 rounded-full px-4 py-2 text-sm text-white/70 ring-1 ring-white/20">
          ← Quay lại
        </Link>
      </div>
    </div>
  );
}
