"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { holdMusic } from "@/lib/bg-music";
import { Phone } from "./Phone";
import { BK } from "@/lib/moto-shop";
import {
  bikeOf,
  dirtOf,
  DIRTY_KM,
  DIRTY_SLOW,
  FUEL_PER_KM,
  fuelOf,
  isDirty,
  LINE_HALF,
  muddy,
  needsFuel,
  odoOf,
  OIL_KM,
  oilDue,
  oilOf,
  needsOil,
  RENTAL,
  TANK_L,
  fmtLitres,
  type BikeSpec,
} from "@/lib/city/vehicles";
import { questOf } from "@/lib/city/quests";
import type { FaceId } from "@/lib/city/look";
import {
  buyTicket,
  buyRide,
  buyFairPass,
  claimQuest,
  myApples,
  myFaces,
  myProgress,
  trackPlay,
  myGarage,
  pickApple,
  myOrder,
  myQuests,
  refundOrder,
  rentBike,
  saveLap,
  saveRide,
  takeDelivery,
  teleportGo,
} from "@/app/actions/city";
import type { FoodOrder } from "@/lib/db/city";
import { findItem } from "@/lib/city/shops";
import { todayVN } from "@/lib/format";
import { BagPanel, BikesPanel } from "./Pack";
import { rearWheelZ, RideBike, rideSeat } from "./Bikes3D";
import { Apples } from "./Apples";
import { APPLE_REACH, applesOn, gameDay } from "@/lib/city/apples";
import { BASKET_FLOOR, Balloon, Tower, type Perch } from "./Heights";
import {
  HUNGER_RUN_X,
  RUN_SPEED,
  HUNGER_S,
  HUNGRY,
  TELEPORT_FORCE,
  TELEPORT_LIMIT,
  TELEPORT_WAIT_MS,
  TENT_SLEEP_S,
  TIRED,
  balloonAlt,
  BALLOON_PRICE,
  BALLOON_RISE_S,
  BALLOON_S,
  TOWER_PRICE,
  TOWER_S,
  TIRED_LAP_MS,
  WAKE_S,
} from "@/lib/city/rules";
import type { OwnBike } from "@/lib/db/city";
import type { Veh } from "./presence";
import { BuildingPanel } from "./BuildingPanel";
import { STALLS, TIRELESS_MS, type Effect, type StallId } from "@/lib/city/shops";
import { Still } from "./merge";
import { Crowd } from "./crowd";
import { DEBUG, PHONE, Q, setQuality } from "@/lib/city/quality";
import { PerformanceMonitor } from "@react-three/drei";
import { Others } from "./Others";
import { BUBBLE_MS, useCityPresence, type Other } from "./presence";
import { EMOTES, type EmoteAsk, type EmoteId } from "./emotes";
import { COASTER_RIDERS, fairT, newRiderAt, riderAt } from "./rideMath";
import {
  FAIR_IN,
  FAIR_PASS_KEY,
  FAIR_PASS_PRICE,
  fairSeat,
  inFunfair,
  MASCOT_REACH,
  rideAt,
  rideById,
  rideExit,
  type Ride,
  type RideId,
} from "@/lib/city/rides";
import { BuildHome } from "./BuildHome";
import { HOME_STEPS, HOME_WALLS, fenceBoxes, homeBox, homeSteps, stepAt, type Home } from "@/lib/city/home";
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
  TENT_CAP,
  LOG_SEATS,
  ROUTES,
  BALLOON,
  TOWER,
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
  TRACK_START,
  teleportSpot,
  GRANDSTANDS,
  standBox,
  TRACK_W,
  WORLD,
  doorOf,
  nearestTownRoad,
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
  onRoad,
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
  fmtLap,
  Grandstands,
  Podium,
  TRACK_GATE,
  Traffic,
  TrafficLights,
  Trees,
  Walkers,
  Windows,
  CAR_SPOTS,
  CAR_HEADS,
  CAR_SPEEDS,
  CAR_HOLD,
  ME_ON_ROAD,
  KNOCK,
  DELIVERY,
  RIDERS,
  PATROL_IDS,
  riderGoBack,
  riderPath,
  type Errand,
  NIGHT,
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
  // the funfair's stalls: their sellers, at the counter (its front: +z)
  ...FAIR.stalls.map((st, i) => ({
    id: STALLS[i].id,
    x: st.x,
    z: st.z + 2.6,
    npc: STALLS[i].npc,
    place: `${STALLS[i].icon} ${STALLS[i].name}`,
    greet: STALLS[i].greet,
  })),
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
const RUN = RUN_SPEED; // m/s (15% faster, 2026-12-24)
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
/** The nearest the zoom slider brings the camera (m). */
const CAM_MIN = 3.5;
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
/** (on a bike: `wheelie` the space bar held; `wheelieBtn` the phone's button, on till the bike next stops) */
type Input = { x: number; y: number; run: boolean; runBtn: boolean; jump: boolean; wheelie?: boolean; wheelieBtn?: boolean };
/** Running tires: a full tank of breath lasts RUN_FOR s; it comes back in REST_FOR s; out of it, rest till RUN_AGAIN of it is back. */
const RUN_FOR = 15;
const REST_FOR = 5;
const RUN_AGAIN = 0.3;

/** The player: moved by the stick (or keys), bumping into walls and cars; the camera follows from above. */
function Player({
  input,
  name,
  title,
  look,
  bubble,
  height,
  taken,
  teleport,
  ride,
  riding,
  ridingModel,
  vehicle,
  onWheelieEnd,
  race,
  onLap,
  onLeaveTrack,
  onTrackDenied,
  onUpkeep,
  hunger,
  wake,
  sleep,
  perch,
  onPerchEnd,
  carRide,
  onCarOut,
  fair,
  onFairEnd,
  camNear,
  play,
  hold,
  emote,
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
  /** the title worn, over the name */
  title?: string | null;
  look: Look;
  /** what I last said (for a few seconds) */
  bubble?: string;
  /** how high I am now (the ground, a seat, a jump: m), and how far up off it in a jump, for the others to see */
  height?: MutableRefObject<{ y: number; air: number }>;
  /** the others in town (their seats are taken) */
  taken?: MutableRefObject<Map<string, Other>>;
  /** a spot to be moved to at once (set by the map's teleport; cleared once there) */
  teleport?: MutableRefObject<{ x: number; z: number; h: number } | null>;
  /** the bike being ridden (null: on foot), and its paint for drawing it */
  ride?: MutableRefObject<RideState | null>;
  riding?: string | null;
  /** which bike (a showroom model, or "rental"): its 3D model, how high the rider sits */
  ridingModel?: string | null;
  /** the bike I'm on as the others are told of it (a wheelie added to it while it's up) */
  vehicle?: MutableRefObject<Veh | null>;
  /** the phone's wheelie (on till the bike stops): off again */
  onWheelieEnd?: () => void;
  /** the race's timing (a rental on the track), a lap done (ms), the rental taken off the track */
  race?: MutableRefObject<RaceState>;
  onLap?: (ms: number) => void;
  onLeaveTrack?: () => void;
  /** riding one's own bike into the race track (kept out) */
  onTrackDenied?: () => void;
  /** one's own bike, just now: out of petrol, due an oil change, dirty */
  onUpkeep?: (what: "empty" | "oil" | "dirty") => void;
  /** how full (0–1): hungry (under HUNGRY), no running; it goes down HUNGER_RUN_X times as fast running */
  hunger?: MutableRefObject<{ v: number }>;
  /** how awake (0–1): it goes down all the while one's in town */
  wake?: MutableRefObject<{ v: number }>;
  /** asleep in a tent (its middle: the camera looks at it; the player unseen, still): wakefulness comes back */
  sleep?: MutableRefObject<{ x: number; z: number } | null>;
  /** up the tower or in the balloon: held there (as high as it is), the camera drawn far back; the balloon down, its end */
  perch?: MutableRefObject<Perch | null>;
  onPerchEnd?: () => void;
  /** a passenger in an NPC car (its number; when it came to rest after asking to stop): unseen, the camera behind it */
  carRide?: MutableRefObject<{ i: number; out: number; h?: number } | null>;
  onCarOut?: () => void;
  /** on a funfair ride: which, the place on it, when the ticket's up (ms, the clock); its end */
  fair?: MutableRefObject<FairGo | null>;
  onFairEnd?: () => void;
  /** how far in the zoom slider's drawn the camera (0: as far as ever, 1: CAM_MIN m off) */
  camNear?: MutableRefObject<number>;
  /** everything held still (a night at the homestay going by) */
  hold?: MutableRefObject<boolean>;
  /** a move asked for (the 🕺 button): which, and the how-many-th (a new one starts it); cleared when it's done */
  emote?: MutableRefObject<EmoteAsk>;
  /** what's counted for the system quests (the way gone on foot, jumps, knocks) */
  play?: MutableRefObject<{ add: Record<string, number>; once: Set<string> }>;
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
  const zoom = useRef(1);
  // knocked down by a car: when, and where to (the roadside); the person laid flat meanwhile
  const knock = useRef({ seq: KNOCK.seq, t0: -1e9, tx: 0, tz: 0 });
  const lay = useRef<THREE.Group>(null);
  // a wheelie: the bike and its rider tipped back on the rear wheel (how far, eased)
  const wh = useRef<THREE.Group>(null);
  const wheelieA = useRef(0);
  const wheelieMoved = useRef(false);
  // (on a bike: which way it faced last frame, for the camera to turn with it)
  const bikeH = useRef<number | null>(null);
  // (on a funfair ride: turned however the ride turns them, upside down and all)
  const spun = useRef<THREE.Group>(null);
  const rider = useMemo(newRiderAt, []);
  const wasOnRide = useRef(false);
  const aim = useCallback(
    (a: number, up: number) => {
      // (lowered past LOOK_UP_PAST: the camera stops going down and turns its look up by the rest)
      const el = TILT + Math.max(up, -LOOK_UP_PAST);
      const skyward = Math.max(0, -up - LOOK_UP_PAST);
      // (up high: drawn back `zoom` times as far; drawn in close (the zoom slider): looking at the face, not ahead)
      const dist = CAM_DIST * zoom.current;
      const near = THREE.MathUtils.clamp((CAM_DIST - dist) / (CAM_DIST - CAM_MIN), 0, 1);
      const ahead = AHEAD * (1 - near);
      const flat = Math.cos(el) * dist;
      off.set(Math.sin(a) * flat, Math.max(CAM_LOW, Math.sin(el) * dist), Math.cos(a) * flat);
      camera.position.copy(eye).add(off);
      camera.lookAt(eye.x - Math.sin(a) * ahead, eye.y + 1 + near * 0.65 + Math.tan(skyward) * (flat + ahead), eye.z - Math.cos(a) * ahead);
    },
    [camera, eye, off],
  );
  useEffect(() => {
    aim(turn.current, lift.current);
  }, [aim]);
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    // the wheelie's tip (worked out with the bike below): round the rear wheel's foot on the ground
    const tip = wh.current;
    if (tip) {
      if (!ride?.current) {
        wheelieA.current = 0;
        bikeH.current = null;
      }
      const a = -wheelieA.current;
      const rz = riding ? rearWheelZ(ridingModel ?? "rental") : 0;
      tip.rotation.x = a;
      tip.position.set(0, rz * Math.sin(a), rz - rz * Math.cos(a));
    }
    // (what the traffic needs to know of me: not there at all, or on a bike)
    ME_ON_ROAD.ghost = !!(sleep?.current || perch?.current || carRide?.current || fair?.current);
    ME_ON_ROAD.riding = !!ride?.current;
    ME_ON_ROAD.car = carRide?.current?.i ?? -1;
    // a teleport: there at once, standing, facing along the road (the camera too, no long swoop)
    const tp = teleport?.current;
    if (tp) {
      teleport!.current = null;
      if (seat.current) {
        seat.current = null;
        onStand();
      }
      // (not the step off the seat after it, below: that would put them back by it)
      wasSeated.current = null;
      pos.set(tp.x, 0, tp.z);
      eye.copy(pos);
      heading.current = tp.h;
      // (out of a car on the way, where one's not drawn: seen again)
      g.current!.visible = true;
    }
    // up high (the tower's deck, the balloon's basket): held there, the camera far back and the fog pushed out to see the
    // whole town; the balloon down again: out beside it
    const pc = perch?.current;
    const fog = st.scene.fog as THREE.Fog | null;
    if (pc) {
      if (!pc.t0) pc.t0 = performance.now();
      const t = (performance.now() - pc.t0) / 1000;
      const alt = pc.kind === "tower" ? (t < TOWER_S ? TOWER.deck : null) : balloonAlt(t);
      if (alt === null) {
        perch!.current = null;
        onPerchEnd?.();
      } else {
        const yy = pc.kind === "tower" ? alt : alt + BASKET_FLOOR;
        const k = Math.min(1, dt * 3);
        pos.set(pc.x, 0, pc.z);
        g.current!.visible = true;
        g.current!.position.set(pc.x, yy, pc.z);
        eye.x += (pc.x - eye.x) * k;
        eye.z += (pc.z - eye.z) * k;
        eye.y += (yy - eye.y) * k;
        zoom.current += (PERCH_ZOOM - zoom.current) * Math.min(1, dt * 1.5);
        if (fog) {
          fog.near = Q.fog[0] * (1 + (zoom.current - 1) * 0.8);
          fog.far = Q.fog[1] * (1 + (zoom.current - 1) * 0.5);
        }
        const d2 = Math.atan2(Math.sin(yaw.current - turn.current), Math.cos(yaw.current - turn.current));
        turn.current += d2 * Math.min(1, dt * 10);
        lift.current += (tilt.current - lift.current) * Math.min(1, dt * 10);
        aim(turn.current, lift.current);
        input.current.jump = false;
        motion.current.speed = 0;
        motion.current.sit = false;
        motion.current.air = 0;
        if (height) {
          height.current.y = yy;
          height.current.air = 0;
        }
        at.current.set(pos.x, heading.current, pos.z);
        if (wake) wake.current.v = Math.max(0, wake.current.v - dt / WAKE_S);
        return;
      }
    }
    // on a funfair ride: carried by it (wherever the funfair's clock says it is), held in its silly pose, the camera
    // following; the ticket up, off by its gate
    const fg = fair?.current;
    // (off it, however: the ticket up here, or off early or teleported away by the game: stood up straight again)
    const offRide = () => {
      wasOnRide.current = false;
      motion.current.pose = null;
      spun.current?.quaternion.identity();
      g.current!.rotation.set(0, heading.current, 0);
      if (ring.current) ring.current.visible = true;
    };
    if (!fg && wasOnRide.current) offRide();
    // (on the coaster: it goes twice as fast)
    if (fg?.ride === "coaster") COASTER_RIDERS.add("me");
    else COASTER_RIDERS.delete("me");
    if (fg) {
      const r = riderAt(fg.ride, fg.k, fairT(), rider);
      const done = Date.now() > fg.end;
      g.current!.visible = true;
      wasOnRide.current = true;
      if (done) {
        fair!.current = null;
        offRide();
        onFairEnd?.();
      } else {
        g.current!.position.copy(r.p);
        g.current!.rotation.set(0, 0, 0);
        spun.current?.quaternion.copy(r.q);
        if (ring.current) ring.current.visible = false;
        motion.current.pose = r.pose;
        motion.current.speed = 0;
        motion.current.sit = false;
        motion.current.air = 0;
        motion.current.emote = null;
        pos.set(r.p.x, 0, r.p.z);
        const k = Math.min(1, dt * 5);
        eye.x += (r.p.x - eye.x) * k;
        eye.z += (r.p.z - eye.z) * k;
        eye.y += (Math.max(0, r.p.y - 1.2) - eye.y) * k;
        zoom.current += (FAIR_ZOOM - zoom.current) * Math.min(1, dt * 2);
        const d2 = Math.atan2(Math.sin(yaw.current - turn.current), Math.cos(yaw.current - turn.current));
        turn.current += d2 * Math.min(1, dt * 10);
        lift.current += (tilt.current - lift.current) * Math.min(1, dt * 10);
        aim(turn.current, lift.current);
        input.current.jump = false;
        if (height) {
          height.current.y = r.p.y;
          height.current.air = 0;
        }
        at.current.set(pos.x, heading.current, pos.z);
        if (wake) wake.current.v = Math.max(0, wake.current.v - dt / WAKE_S);
        return;
      }
    }
    // a passenger: unseen, carried with the car, the camera swinging round behind it; asked to stop, out beside it (on its
    // kerb side) once it's stood still CAR_OUT_MS
    const cr = carRide?.current;
    if (cr) {
      const c = CAR_SPOTS[cr.i];
      const h = CAR_HEADS[cr.i];
      const rx = -Math.cos(h);
      const rz = Math.sin(h);
      if (CAR_HOLD[cr.i] && CAR_SPEEDS[cr.i] < 0.05) {
        const now = performance.now();
        if (!cr.out) cr.out = now;
        else if (now - cr.out > CAR_OUT_MS) {
          carRide!.current = null;
          CAR_HOLD[cr.i] = false;
          pos.set(c.x + rx * 2.4, 0, c.z + rz * 2.4);
          heading.current = h;
          g.current!.visible = true;
          onCarOut?.();
        }
      }
      if (carRide!.current) {
        pos.set(c.x, 0, c.z);
        heading.current = h;
        g.current!.visible = false;
        const k = Math.min(1, dt * 6);
        eye.x += (c.x - eye.x) * k;
        eye.z += (c.z - eye.z) * k;
        eye.y += (0 - eye.y) * k;
        zoom.current += (CAR_ZOOM - zoom.current) * Math.min(1, dt * 2);
        // (the camera turns with the car as it turns, keeping whatever way round it's been swiped; behind it to start)
        if (cr.h === undefined) {
          yaw.current = h + Math.PI;
          cr.h = h;
        }
        const dh = Math.atan2(Math.sin(h - cr.h), Math.cos(h - cr.h));
        yaw.current += dh;
        turn.current += dh;
        cr.h = h;
        const d2 = Math.atan2(Math.sin(yaw.current - turn.current), Math.cos(yaw.current - turn.current));
        turn.current += d2 * Math.min(1, dt * 10);
        lift.current += (tilt.current - lift.current) * Math.min(1, dt * 10);
        aim(turn.current, lift.current);
        input.current.jump = false;
        motion.current.speed = 0;
        if (height) {
          height.current.y = 0.6;
          height.current.air = 0;
        }
        at.current.set(pos.x, heading.current, pos.z);
        if (wake) wake.current.v = Math.max(0, wake.current.v - dt / WAKE_S);
        return;
      }
    }
    // (down again: the camera back in, the fog as it was; on foot or riding: as near as the zoom slider has it)
    const mine = 1 - (camNear?.current ?? 0) * (1 - CAM_MIN / CAM_DIST);
    if (zoom.current !== mine) {
      zoom.current += (mine - zoom.current) * Math.min(1, dt * 6);
      if (Math.abs(zoom.current - mine) < 0.002) zoom.current = mine;
      eye.y += (0 - eye.y) * Math.min(1, dt * 4);
      if (fog) {
        const k = Math.max(0, zoom.current - 1);
        fog.near = Q.fog[0] * (1 + k * 0.8);
        fog.far = Q.fog[1] * (1 + k * 0.5);
      }
    }
    // asleep in a tent: not seen, not moving; the camera on the tent (still turned by swiping); waking up as time goes
    const zz = sleep?.current;
    if (g.current) g.current.visible = !zz;
    if (zz) {
      const k = Math.min(1, dt * 3);
      eye.x += (zz.x - eye.x) * k;
      eye.z += (zz.z - eye.z) * k;
      eye.y += (0 - eye.y) * k;
      const d2 = Math.atan2(Math.sin(yaw.current - turn.current), Math.cos(yaw.current - turn.current));
      turn.current += d2 * Math.min(1, dt * 10);
      lift.current += (tilt.current - lift.current) * Math.min(1, dt * 10);
      aim(turn.current, lift.current);
      input.current.jump = false;
      motion.current.speed = 0;
      if (wake) wake.current.v = Math.min(1, wake.current.v + dt / TENT_SLEEP_S);
      return;
    }
    // knocked down by a car: flung to the roadside (a quick slide), lying there KNOCK_MS, the stick doing nothing
    if (KNOCK.seq !== knock.current.seq) {
      knock.current = { seq: KNOCK.seq, t0: performance.now(), tx: pos.x + KNOCK.dx * 3, tz: pos.z + KNOCK.dz * 3 };
      if (play) play.current.add.knock = (play.current.add.knock ?? 0) + 1;
      seat.current = null;
    }
    const kn = knock.current;
    const down = performance.now() - kn.t0 < KNOCK_MS;
    if (down) {
      const k = Math.min(1, dt * 12);
      pos.x += (kn.tx - pos.x) * k;
      pos.z += (kn.tz - pos.z) * k;
    }
    if (lay.current) {
      lay.current.rotation.z = down ? Math.PI / 2 : 0;
      lay.current.position.y = down ? 0.22 : 0;
    }
    // (knocked down, or sound asleep at the homestay: the stick does nothing)
    const still = down || !!hold?.current;
    const { x, y } = still ? { x: 0, y: 0 } : input.current;
    if (still) input.current.jump = false;
    const mag = Math.min(1, Math.hypot(x, y));
    // on a bike: throttle (the stick's up) and steering (its sideways); bumps slow it right down
    const rd = ride?.current;
    if (rd) {
      // (one's own bike: out of petrol, or due an oil change, it won't go: it rolls to a stop, the stick doing nothing;
      // dirty, it's slower)
      const up = rd.upkeep;
      const stalled = !!up && ((up.fuel !== undefined && up.fuel <= 0) || (up.oil !== undefined && up.oil >= OIL_KM));
      const top = rd.spec.max * (up && up.dirt >= DIRTY_KM ? DIRTY_SLOW : 1);
      const throttle = stalled ? 0 : -y;
      if (stalled) rd.speed *= 1 - Math.min(1, 1.8 * dt);
      else if (throttle > 0.05) rd.speed += rd.spec.accel * throttle * dt;
      else if (throttle < -0.05) rd.speed += (rd.speed > 0 ? -rd.spec.accel * 1.8 : -rd.spec.accel * 0.5) * -throttle * dt;
      else rd.speed *= 1 - Math.min(1, 0.9 * dt);
      rd.speed = THREE.MathUtils.clamp(rd.speed, -3, top);
      // the way gone (km): on the odometer, towards the next wash and oil change, petrol burnt
      if (up) {
        const km = (Math.abs(rd.speed) * dt) / 1000;
        const was = {
          empty: up.fuel !== undefined && up.fuel <= 0,
          oil: up.oil !== undefined && up.oil >= OIL_KM,
          dirty: up.dirt >= DIRTY_KM,
        };
        up.odo += km;
        up.dirt += km;
        if (up.oil !== undefined) up.oil += km;
        if (up.fuel !== undefined) up.fuel = Math.max(0, up.fuel - km * FUEL_PER_KM);
        if (!was.empty && up.fuel !== undefined && up.fuel <= 0) onUpkeep?.("empty");
        if (!was.oil && up.oil !== undefined && up.oil >= OIL_KM) onUpkeep?.("oil");
        if (!was.dirty && up.dirt >= DIRTY_KM) onUpkeep?.("dirty");
      }
      const grip = THREE.MathUtils.clamp(Math.abs(rd.speed) / 5, 0.25, 1) * Math.sign(rd.speed || 1);
      heading.current -= x * 2.1 * grip * dt;
      const bx = pos.x;
      const bz = pos.z;
      pos.x += Math.sin(heading.current) * rd.speed * dt;
      pos.z += Math.cos(heading.current) * rd.speed * dt;
      // a wheelie (not a wheelchair's): the space bar held, or the phone's button (on till the bike's next stopped)
      const inp = input.current;
      if (inp.wheelieBtn) {
        if (rd.speed > 1) wheelieMoved.current = true;
        else if (wheelieMoved.current && Math.abs(rd.speed) < 0.3) {
          inp.wheelieBtn = false;
          wheelieMoved.current = false;
          onWheelieEnd?.();
        }
      }
      const lifting = ridingModel !== "wheelchair" && (inp.wheelie || inp.wheelieBtn) && rd.speed > 1;
      const target = lifting ? WHEELIE_A + Math.sin(st.clock.elapsedTime * 7) * 0.04 : 0;
      wheelieA.current += (target - wheelieA.current) * Math.min(1, dt * (lifting ? 4 : 6));
      if (vehicle?.current) vehicle.current.w = wheelieA.current > 0.15 ? 1 : 0;
      const fx = pos.x;
      const fz = pos.z;
      for (const w of WORLD.walls) pushOut(pos, w, 0.7);
      for (const w of HOME_WALLS) pushOut(pos, w, 0.7);
      pushFromBarriers(pos, 0.7);
      // (one's own bike stays out of the race track: only the rental races there)
      if (rd.kind === "own") {
        const bx0 = pos.x;
        const bz0 = pos.z;
        pushOut(pos, OWN_BIKE_OUT, 0.7);
        if (pos.x !== bx0 || pos.z !== bz0) onTrackDenied?.();
      }
      keepOutOfLake(pos);
      keepOutOfPond(pos);
      pos.x = THREE.MathUtils.clamp(pos.x, BOUNDS.x0, BOUNDS.x1);
      pos.z = THREE.MathUtils.clamp(pos.z, BOUNDS.z0, BOUNDS.z1);
      if (Math.hypot(pos.x - fx, pos.z - fz) > 0.02) rd.speed *= 0.35;
      // (the camera turns with the bike as it turns, keeping whatever way round it's been looked: the mouse or a swipe
      // isn't pulled back behind it)
      if (bikeH.current !== null) {
        const dh = Math.atan2(Math.sin(heading.current - bikeH.current), Math.cos(heading.current - bikeH.current));
        yaw.current += dh;
        turn.current += dh;
      } else yaw.current = heading.current + Math.PI; // (just on: from behind it, to start)
      bikeH.current = heading.current;
      // the race: crossing the start line forward starts the clock; past halfway, crossing it again ends a lap
      const rc = race?.current;
      if (rc && rd.kind === "rental") {
        const n = TRACK.mid.length;
        const s0 = TRACK.mid[TRACK_START];
        const s1 = TRACK.mid[(TRACK_START + 1) % n];
        const dl = Math.hypot(s1.x - s0.x, s1.z - s0.z) || 1;
        const dx = (s1.x - s0.x) / dl;
        const dz = (s1.z - s0.z) / dl;
        const along = (p: { x: number; z: number }) => (p.x - s0.x) * dx + (p.z - s0.z) * dz;
        const side = Math.abs((pos.x - s0.x) * -dz + (pos.z - s0.z) * dx);
        const was = along({ x: bx, z: bz });
        const now = along(pos);
        const half = TRACK.mid[(TRACK_START + Math.floor(n / 2)) % n];
        if (Math.hypot(pos.x - half.x, pos.z - half.z) < 12) rc.half = true;
        if (was < 0 && now >= 0 && side < LINE_HALF) {
          const t = performance.now();
          if (rc.t0 && rc.half) onLap?.(t - rc.t0);
          rc.t0 = t;
          rc.half = false;
        }
        const T = TRACK_AREA;
        if (pos.x < T.x0 - 3 || pos.x > T.x1 + 3 || pos.z < T.z0 - 3 || pos.z > T.z1 + 3) onLeaveTrack?.();
      }
      motion.current.sit = true;
      motion.current.speed = 0;
      motion.current.air = 0;
      input.current.jump = false;
      const groundR = onPavement(pos.x, pos.z) ? 0.16 : 0.02;
      floor.current += (groundR - floor.current) * Math.min(1, dt * 14);
      g.current!.position.set(pos.x, floor.current, pos.z);
      g.current!.rotation.y = heading.current;
      // (the ground under the bike: the others draw the bike there, the rider on its seat)
      if (height) {
        height.current.y = floor.current;
        height.current.air = 0;
      }
      if (ring.current) ring.current.position.y = 0.08;
      at.current.set(pos.x, heading.current, pos.z);
      focus.current.set(pos.x - Math.sin(turn.current) * AHEAD * 1.6, 0, pos.z - Math.cos(turn.current) * AHEAD * 1.6);
      eye.lerp(pos, Math.min(1, dt * 6));
      const d2 = Math.atan2(Math.sin(yaw.current - turn.current), Math.cos(yaw.current - turn.current));
      turn.current += d2 * Math.min(1, dt * 10);
      lift.current += (tilt.current - lift.current) * Math.min(1, dt * 10);
      aim(turn.current, lift.current);
      // (riding: hungry and sleepy at the walking rate)
      if (wake) wake.current.v = Math.max(0, wake.current.v - dt / WAKE_S);
      return;
    }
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
    // (hungry: no running; the hunger goes down only while running (not walking, standing, riding…); the wakefulness all
    // the while)
    const starving = !!hunger && hunger.current.v < HUNGRY;
    const running = moving && (input.current.run || input.current.runBtn) && !stamina.current.out && !starving;
    if (hunger) hunger.current.v = Math.max(0, hunger.current.v - (running ? (dt / HUNGER_S) * HUNGER_RUN_X : 0));
    if (wake) wake.current.v = Math.max(0, wake.current.v - dt / WAKE_S);
    if (starving && input.current.runBtn) {
      input.current.runBtn = false;
      onRun(false);
    }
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
    // (the way gone on foot, km: walking or running, for the system quests)
    if (play && speed > 0)
      play.current.add[running ? "run" : "walk"] = (play.current.add[running ? "run" : "walk"] ?? 0) + (speed * dt) / 1000;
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
    // (seated: held right on the seat, not bumped off it by a wall near by, e.g. a tent's box round a log)
    if (!bench) {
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
    }
    pos.x = THREE.MathUtils.clamp(pos.x, BOUNDS.x0, BOUNDS.x1);
    pos.z = THREE.MathUtils.clamp(pos.z, BOUNDS.z0, BOUNDS.z1);
    // the jump: up, and gravity brings it down
    const a = air.current;
    if (input.current.jump && a.h <= 0) {
      a.v = JUMP_V;
      if (play) play.current.add.jump = (play.current.add.jump ?? 0) + 1;
    }
    input.current.jump = false;
    if (a.v !== 0 || a.h > 0) {
      a.v -= GRAVITY * dt;
      a.h = Math.max(0, a.h + a.v * dt);
      if (a.h === 0) a.v = 0;
    }
    motion.current.speed = speed;
    motion.current.air = a.h;
    // a move (the 🕺 button): started here; walking off, jumping, sitting down or a bike ends it
    const em = emote?.current;
    if (em) {
      if (em.id && em.started !== em.n) {
        em.started = em.n;
        motion.current.emote = em.id;
        motion.current.emoteT = 0;
      }
      if (motion.current.emote && (speed > 0.3 || a.h > 0 || bench || rd)) motion.current.emote = null;
      if (!motion.current.emote) em.id = null;
    }
    // (on a block, the pavement is 16 cm up; a villa's landing and step higher)
    const step = bench ? null : stepAt(pos.x, pos.z);
    const ground = bench
      ? bench.y
      : step !== null
        ? step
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
      {/* (the bike and its rider: tipped back together in a wheelie) */}
      <group ref={wh}>
        {riding && <RideBike model={ridingModel ?? "rental"} colour={riding} />}
        <group position-y={riding ? rideSeat(ridingModel ?? "rental") : 0}>
          <group ref={lay}>
            <group ref={spun}>
              <Person look={look} motion={motion} />
            </group>
          </group>
        </group>
      </group>
      <group position-y={riding ? rideSeat(ridingModel ?? "rental") : 0}>
        <Label text={name} y={2.45} height={0.42} steady />
        {title && <Label text={`🏅 ${title}`} y={2.85} height={0.34} bg="#78350f" fg="#fde68a" steady />}
      </group>
      {bubble && <Label text={`💬 ${bubble}`} y={3.05} height={0.46} bg="#ffffff" fg="#111827" steady />}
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
  // the campsites' tents: a triangle each, in its colour
  for (const c of CAMPS) {
    const r = 2.2 * c.s * s;
    x.beginPath();
    x.moveTo(mx(c.x), mz(c.z) - r);
    x.lineTo(mx(c.x) + r, mz(c.z) + r * 0.8);
    x.lineTo(mx(c.x) - r, mz(c.z) + r * 0.8);
    x.closePath();
    x.fillStyle = c.colour;
    x.fill();
  }
  // the balloon's pad (a red dot in it: the balloon) and the tower's foot
  x.beginPath();
  x.arc(mx(BALLOON.x), mz(BALLOON.z), BALLOON.r * s, 0, Math.PI * 2);
  x.fillStyle = "#d6c59a";
  x.fill();
  x.beginPath();
  x.arc(mx(BALLOON.x), mz(BALLOON.z), BALLOON.r * 0.55 * s, 0, Math.PI * 2);
  x.fillStyle = "#dc2626";
  x.fill();
  rect({ x0: TOWER.x - TOWER.w / 2, x1: TOWER.x + TOWER.w / 2, z0: TOWER.z - TOWER.w / 2, z1: TOWER.z + TOWER.w / 2 }, "#1e3a8a");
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
/** Where the big map was zoomed to, for the next time it opens. */
const MAP_VIEW_KEY = "rod-city-map-view";

/** The big map's zoom: from the whole map (1) in to this; past LABELS_AT, every building's and ride's name shows. */
const ZOOM_MAX = 6;
const LABELS_AT = 2;
/** The names shown when zoomed in: every building, the rides, a few other places (the plots are named apart, inside each). */
// (a name too long for the map said shorter; any that doesn't fit among the others: just its icon)
const SHORT_NAMES: Partial<Record<string, string>> = { club: "Clubhouse" };
const PLACES: { name: string; short?: string; icon?: string; x: number; z: number }[] = [
  ...WORLD.buildings.map((b) => ({
    name: SHORT_NAMES[b.id] ?? `${BUILDINGS[b.id].icon} ${BUILDINGS[b.id].name}`,
    icon: BUILDINGS[b.id].icon,
    x: b.x,
    z: b.z,
  })),
  ...CAMPS.map((c) => ({ name: "⛺ Lều trại", icon: "⛺", x: c.x, z: c.z })),
  { name: "🎡 Vòng quay", x: FAIR.wheel.x, z: FAIR.wheel.z },
  { name: "🎠 Đu quay ngựa gỗ", x: FAIR.carousel.x, z: FAIR.carousel.z },
  { name: "🎢 Tàu lượn", x: FAIR.coaster.x, z: FAIR.coaster.z },
  { name: "🪂 Đu quay dây văng", x: FAIR.swing.x, z: FAIR.swing.z },
  { name: "🗼 Tháp rơi tự do", x: FAIR.drop.x, z: FAIR.drop.z },
  { name: "🏴‍☠️ Thuyền hải tặc", x: FAIR.ship.x, z: FAIR.ship.z },
  { name: "🚗 Xe điện đụng", x: FAIR.bumper.x, z: FAIR.bumper.z },
  { name: "⛲ Đài phun nước", x: LAKE.x, z: LAKE.z },
  ...GRANDSTANDS.map((g) => ({ name: `🏟️ ${g.name}`, x: g.x, z: g.z })),
  { name: "🏆 Bảng xếp hạng", x: PODIUM.x, z: PODIUM.z },
  { name: "🏁 Trường đua", x: (TRACK_AREA.x0 + TRACK_AREA.x1) / 2, z: (TRACK_AREA.z0 + TRACK_AREA.z1) / 2 },
  { name: "🗿 Quảng trường", x: edgeX(PLAZA[0]) + BLOCK / 2, z: edgeZ(PLAZA[1]) + BLOCK / 2 },
  { name: "🌳 Công viên", x: edgeX(PARK[0]) + BLOCK / 2, z: edgeZ(PARK[1]) + BLOCK / 2 },
  { name: "🎈 Khinh khí cầu", x: BALLOON.x, z: BALLOON.z },
  { name: "🗼 Đài quan sát", x: TOWER.x, z: TOWER.z },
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
  // (how it was zoomed and where, kept for the next time it opens, even after a reload)
  const [firstView] = useState(() => {
    {
      const all = { zoom: 1, cx: (MAP_EXT.x0 + MAP_EXT.x1) / 2, cz: (MAP_EXT.z0 + MAP_EXT.z1) / 2 };
      try {
        const v = JSON.parse(localStorage.getItem(MAP_VIEW_KEY) || "null");
        if (v && [v.zoom, v.cx, v.cz].every(Number.isFinite)) return { zoom: v.zoom as number, cx: v.cx as number, cz: v.cz as number };
      } catch {}
      return all;
    }
  });
  const view = useRef(firstView);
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
    if (big) return;
    // (shut: how it was zoomed is kept)
    try {
      localStorage.setItem(MAP_VIEW_KEY, JSON.stringify(view.current));
    } catch {}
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
          // (a fifth smaller than it was, so more of the buildings' names find room)
          const size = Math.min(9.5, 5 + v.zoom * 0.8) * 0.8;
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
            const hh = size / 2 + 1;
            // (its name; not fitting among those already there, a shorter one, then just its icon)
            for (const text of [pl.name, pl.short, pl.icon]) {
              if (!text) continue;
              const hw = x.measureText(text).width / 2 + 1;
              if (lx + hw < 0 || lx - hw > w || ly + hh < 0 || ly - hh > h) break;
              const box = { x0: lx - hw, x1: lx + hw, y0: ly - hh, y1: ly + hh };
              if (taken.some((b) => b.x0 < box.x1 && box.x0 < b.x1 && b.y0 < box.y1 && box.y0 < b.y1)) continue;
              taken.push(box);
              label(text, lx, ly, size);
              break;
            }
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
        {/* with a pin down: go there (a building's or plot's door lane, a gate, or the nearest road's middle) */}
        {big && pin && (
          <div
            className="pointer-events-auto absolute flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/70 py-1 pl-3 pr-1 text-xs ring-1 ring-white/20"
            style={{ left: MAP_BIG_W / 2, top: MAP_BIG_H - 46 }}
          >
            <span className="whitespace-nowrap text-white/80">
              📍 {pin.spot.plot && owners?.[pin.spot.plot] ? `Nhà ${owners[pin.spot.plot]}` : pin.spot.place}
            </span>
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

/**
 * The clock on screen, ticking on its own (each second: a game minute), so the rest of the game isn't drawn again with
 * it. `short`: the time only. Remount it (a new key) to put it right at once (the time moved).
 */
function LiveClock({ now, short }: { now: () => number; short?: boolean }) {
  const [t, setT] = useState(() => clockText(now()));
  useEffect(() => {
    const i = setInterval(() => setT(clockText(now())), 1000);
    return () => clearInterval(i);
  }, [now]);
  return <>{short ? t.split(" ")[0] : t}</>;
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

/** The camera's zoom, a slider standing up by the right-hand buttons (as a scope's on a phone shooter): 1 at the top. */
function ZoomSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const at = (e: React.PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    onChange(1 - (e.clientY - r.top) / r.height);
  };
  return (
    <div
      data-nolock
      className="pointer-events-auto absolute right-[calc(max(1.5rem,env(safe-area-inset-right))+94px)] top-[4.4rem] flex flex-col items-center gap-1"
    >
      <span className="text-[11px] font-bold text-white/80 drop-shadow">🔍</span>
      <div
        ref={track}
        role="slider"
        aria-label="Zoom camera"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          at(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons || e.pointerType === "touch") if ((e.target as HTMLElement).hasPointerCapture(e.pointerId)) at(e);
        }}
        className="relative h-28 w-7 touch-none"
      >
        {/* (drawn half as wide as it's touched: the bar 14 px, the finger's room 28) */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-3.5 -translate-x-1/2 rounded-full bg-black/40 ring-1 ring-white/30" />
        <div className="pointer-events-none absolute bottom-2 left-1/2 top-2 w-1 -translate-x-1/2 rounded-full bg-white/25" />
        <div
          className="pointer-events-none absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-white shadow ring-2 ring-sky-400"
          style={{ bottom: `calc(${value * 100}% * 0.86 + 7%)` }}
        />
      </div>
      <span className="text-[11px] font-bold text-white/60 drop-shadow">−</span>
    </div>
  );
}

/** While riding one's own bike: its tank (a bar, the litres), red when low; read from the ride each frame. */
function FuelGauge({ ride }: { ride: MutableRefObject<RideState | null> }) {
  const bar = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const f = ride.current?.upkeep?.fuel;
      if (f === undefined) return;
      const k = f / TANK_L;
      if (bar.current) {
        bar.current.style.width = `${Math.round(k * 100)}%`;
        bar.current.style.background = k < 0.15 ? "#ef4444" : k < 0.35 ? "#f59e0b" : "#22c55e";
      }
      if (text.current) text.current.textContent = `${fmtLitres(f)} L`;
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [ride]);
  return (
    <div className="pointer-events-none absolute left-1/2 top-16 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 ring-1 ring-white/20">
      <span className="text-sm">⛽</span>
      <div className="h-2 w-24 overflow-hidden rounded-full bg-white/15">
        <div ref={bar} className="h-full rounded-full" />
      </div>
      <span ref={text} className="min-w-[3.2rem] text-right font-mono text-xs font-bold" />
    </div>
  );
}

/** Over each tent with someone asleep in it: how many, of how many it sleeps (me too, if I'm in it). */
function TentCounts({ people, mine }: { people: { seat: string | null }[]; mine: number | null }) {
  return (
    <>
      {CAMPS.map((c, i) => {
        const n = people.filter((p) => p.seat === `tent:${i}`).length + (mine === i ? 1 : 0);
        if (!n) return null;
        return (
          <group key={i} position={[c.x, 0, c.z]}>
            <Label text={`💤 ${n}/${TENT_CAP}`} y={2 * c.s + 0.7} height={0.55} bg="#4c1d95" fg="#ffffff" />
          </group>
        );
      })}
    </>
  );
}

/**
 * The hunger and wakefulness bars (refs read each frame): full green, emptying to red; hungry (no running), sleepy (no
 * riding one's own bike, a slower lap), a word that says so.
 */
function NeedBars({ hunger, wake }: { hunger: MutableRefObject<{ v: number }>; wake: MutableRefObject<{ v: number }> }) {
  const food = useRef<HTMLDivElement>(null);
  const awake = useRef<HTMLDivElement>(null);
  const [low, setLow] = useState({ hungry: false, tired: false });
  useEffect(() => {
    let raf = 0;
    let was = "";
    const paint = (el: HTMLDivElement | null, v: number, under: number) => {
      if (!el) return;
      el.style.width = `${Math.round(v * 100)}%`;
      el.style.background = v < under ? "#ef4444" : v < 0.5 ? "#f59e0b" : "#22c55e";
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      paint(food.current, hunger.current.v, HUNGRY);
      paint(awake.current, wake.current.v, TIRED);
      const now = { hungry: hunger.current.v < HUNGRY, tired: wake.current.v < TIRED };
      const key = `${now.hungry}${now.tired}`;
      if (key !== was) {
        was = key;
        setLow(now);
      }
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [hunger, wake]);
  const bar = (icon: string, label: string, ref: React.RefObject<HTMLDivElement | null>) => (
    <div className="flex items-center gap-1" aria-label={label}>
      <span className="w-4 text-center text-xs">{icon}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/50 ring-1 ring-white/20">
        <div ref={ref} className="h-full w-full rounded-full" />
      </div>
    </div>
  );
  return (
    <div className="space-y-0.5">
      <div className="w-[70px] space-y-0.5">
        {bar("🍗", "Độ no", food)}
        {bar("💤", "Độ tỉnh táo", awake)}
      </div>
      {low.hungry && <p className="w-44 text-[10px] font-semibold text-red-300 drop-shadow">Đói quá, không chạy nổi: ăn gì đi!</p>}
      {low.tired && (
        <p className="w-44 text-[10px] font-semibold text-red-300 drop-shadow">Buồn ngủ: không lái xe riêng được, đua +5 giây.</p>
      )}
    </div>
  );
}

/** The canvas as the camera sees it now, as a picture (for the photo shop). */
function Snapshot({ out }: { out: MutableRefObject<(() => string) | null> }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    out.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/jpeg", 0.92);
    };
    return () => {
      out.current = null;
    };
  }, [gl, scene, camera, out]);
  return null;
}

/** The karaoke's song: a short bright tune on a little synth (about eight seconds). */
function playSong() {
  try {
    const ctx = new AudioContext();
    const notes = [523, 587, 659, 523, 659, 698, 784, 0, 784, 880, 784, 698, 659, 523, 587, 523];
    notes.forEach((f, i) => {
      if (!f) return;
      const t = ctx.currentTime + i * 0.45;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.45);
    });
    setTimeout(() => ctx.close(), notes.length * 450 + 500);
  } catch {}
}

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

/** A bike being ridden: what it is (its speed and pull), its paint, how fast it goes now (m/s), rented or one's own. */
/** One's own bike's upkeep as it's ridden: petrol left (none: it takes none), km since a wash, an oil change, in all. */
type Upkeep = { model: string; fuel?: number; dirt: number; oil?: number; odo: number };
type RideState = { spec: BikeSpec; colour: string; speed: number; kind: "rental" | "own"; upkeep?: Upkeep };
/** The race's timing: when the lap began (ms, 0: not yet), whether it's been halfway round. */
type RaceState = { t0: number; half: boolean };
/** Knocked down by a car: lying there this long (ms). A passenger asking to stop: out once the car's stood still this long (1 s). */
const KNOCK_MS = 2000;
const CAR_OUT_MS = 1000;
/**
 * Where one's own bike may not go: the race track's ground, kept 4 m in from its edge (its box runs right up to the roads
 * round it, its corners into their bends: a bike on the road mustn't be turned back).
 */
const OWN_BIKE_OUT = { x0: TRACK_AREA.x0 + 4, x1: TRACK_AREA.x1 - 4, z0: TRACK_AREA.z0 + 4, z1: TRACK_AREA.z1 - 4 };
/** An order arrived: how long (ms) the rider waits for the player before giving up (the money back). */
const ORDER_WAIT_MS = 2 * 60_000;
/** Where the camera's zoom is kept on this phone. */
const ZOOM_KEY = "rod-city-zoom";
/** How near (m) a car must be to get in. */
const CAR_NEAR = 3.5;
/** In a car, the camera's this many times as far back. */
const CAR_ZOOM = 1.5;
/** Up high, the camera's this many times as far back. */
const PERCH_ZOOM = 3.2;
/** A wheelie: how far the bike's tipped back (radians, about 26°). */
const WHEELIE_A = 0.45;
/** On a funfair ride: the camera back a bit (to see the ride, and the rider on it). */
const FAIR_ZOOM = 1.9;
/** A go on a funfair ride: which, the place on it, when the ticket's up (ms, the clock). */
type FairGo = { ride: RideId; k: number; end: number };

/** On a funfair ride: which, how it carries you, the time left on the ticket, and off early. */
function FairBar({ go, onOff }: { go: FairGo; onOff: () => void }) {
  const ride = rideById(go.ride)!;
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((go.end - wallClock()) / 1000)));
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((go.end - Date.now()) / 1000))), 500);
    return () => clearInterval(t);
  }, [go.end]);
  return (
    <div className="pointer-events-auto absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-black/75 px-4 py-2.5 ring-1 ring-white/15">
      <p className="text-sm">
        {ride.icon} {ride.name} · còn {left}s<span className="block text-[11px] text-white/60">Kiểu chơi: {ride.how}</span>
      </p>
      <button type="button" onClick={onOff} className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold">
        Xuống
      </button>
    </div>
  );
}
/** The time (ms), for what's kept on this phone between visits. */
const wallClock = () => Date.now();
/** A whole number from 0 up to (not) `n`, by chance. */
const randomBelow = (n: number) => Math.floor(Math.random() * n);
/** Adds to a set kept on this phone (by key), saying how many it holds now (for "every one of them" quests). */
function addSeen(key: string, v: string) {
  try {
    const l = new Set<string>(JSON.parse(localStorage.getItem(key) || "[]"));
    l.add(v);
    localStorage.setItem(key, JSON.stringify([...l]));
    return l.size;
  } catch {
    return 0;
  }
}
/** A night at the homestay: going dark (ms), and light again. */
const SLEEP_DARK_MS = 3000;
const SLEEP_LIGHT_MS = 1500;
/** A wait (ms) as m:ss. */
const fmtWait = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
/** The hunger and wakefulness bars, kept on this phone (each member's own). */
const NEEDS_KEY = (me: string | null | undefined) => `rod-city-needs-${me ?? "guest"}`;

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
  board,
  fixedHour,
  testRide,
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
  /** the race track's leaderboard */
  board: { name: string; ms: number }[];
  /** (tests only: the hour held still) */
  fixedHour?: number;
  /** (tests only: on the race bike from the start, on the grid) */
  testRide?: boolean;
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
    HOME_STEPS.length = 0;
    for (const p of WORLD.plots) if (myHomes[p.n]) HOME_STEPS.push(...homeSteps(p, myHomes[p.n].kind));
  }, [myHomes]);
  // standing on my own plot: the build button shows
  const [onMine, setOnMine] = useState(false);
  /** on a road (where my bikes can be got on) */
  const [onStreet, setOnStreet] = useState(false);
  /** the backpack's or my bikes' panel, open; whether I was sleepy when it opened */
  const [pack, setPack] = useState<"bag" | "bikes" | null>(null);
  const [tiredNow, setTiredNow] = useState(false);
  // the tents: the one I'm near, the one I'm asleep in (its middle, for the camera)
  const [nearTent, setNearTent] = useState<number | null>(null);
  const [sleeping, setSleeping] = useState<number | null>(null);
  const sleepRef = useRef<{ x: number; z: number } | null>(null);
  // up high: near the balloon's pad or the tower's foot, up there now
  const [nearHigh, setNearHigh] = useState<"tower" | "balloon" | null>(null);
  const [perched, setPerched] = useState<"tower" | "balloon" | null>(null);
  // on a funfair ride (its place on it taken through the game server), and the ride whose plot I'm on
  const fairRef = useRef<FairGo | null>(null);
  const [fair, setFair] = useState<FairGo | null>(null);
  const [nearRide, setNearRide] = useState<Ride | null>(null);
  // the funfair's ticket (kept on this phone while it's good: gone once out of the funfair), the teddy bear selling it
  const [pass, setPass] = useState(() => {
    try {
      return localStorage.getItem(FAIR_PASS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const passRef = useRef(pass);
  const passAt = useRef(0);
  const [nearMascot, setNearMascot] = useState(false);
  const [passPanel, setPassPanel] = useState(false);
  const keepPass = useCallback((on: boolean) => {
    passRef.current = on;
    setPass(on);
    try {
      if (on) localStorage.setItem(FAIR_PASS_KEY, "1");
      else localStorage.removeItem(FAIR_PASS_KEY);
    } catch {}
  }, []);
  const perchRef = useRef<Perch | null>(null);
  // the pine forest's apples: the game day's (the same spots for everyone), those I've picked, the one I'm by
  const [apples, setApples] = useState(() => ({ day: gameDay(), got: [] as number[] }));
  const [nearApple, setNearApple] = useState<number | null>(null);
  // a ride in an NPC car: the car near enough to get in, the one I'm in, asked to stop
  const [nearCar, setNearCar] = useState<number | null>(null);
  const [inCar, setInCar] = useState<number | null>(null);
  const [carStopping, setCarStopping] = useState(false);
  const carRideRef = useRef<{ i: number; out: number; h?: number } | null>(null);
  /** not about town on foot just now (asleep, up high, a passenger): the buttons for being about town hidden */
  const away = sleeping !== null || !!perched || inCar !== null;
  const [building, setBuilding] = useState(false);
  // the dressing room: on the first visit (must), or opened from the name (may)
  const [dressing, setDressing] = useState(false);
  // a member's first visit: pick what to wear, then draw a plot (a guest: neither)
  const stage = guest ? null : !myLook ? "dress" : myPlot === null ? "draw" : null;
  const shown = guest ? GUEST_LOOK : lookOf(myLook ?? START_LOOK.f);
  // on a computer: a click on the game (on nothing else: no button, the map, the phone) holds the mouse, which then turns
  // the view; TAB (or Esc) lets it go
  const root = useRef<HTMLDivElement>(null);
  // a button touched by a second finger (a thumb already on the stick): a phone sends it no click, so it's pressed here
  // at once; a click the browser sends after all is let go, not to press it twice
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const pressed = new WeakMap<Element, number>();
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || e.isPrimary) return;
      const b = (e.target as Element | null)?.closest?.("button");
      if (!b || b.disabled) return;
      pressed.set(b, Date.now());
      b.click();
    };
    const click = (e: MouseEvent) => {
      const b = (e.target as Element | null)?.closest?.("button");
      if (!b || !e.isTrusted) return;
      if (Date.now() - (pressed.get(b) ?? 0) < 800) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    el.addEventListener("pointerdown", down, true);
    el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener("click", click, true);
    };
  }, []);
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
  // a move asked for (the 🕺 button), sent to the others while it's going
  const emoteRef = useRef<EmoteAsk>({ id: null, n: 0 });
  const [emotes, setEmotes] = useState(false);
  const teleportTo = useRef<{ x: number; z: number; h: number } | null>(null);
  const vehicleRef = useRef<Veh | null>(null);
  // the phone's wheelie button: on (till the bike next stops)
  const [wheelieOn, setWheelieOn] = useState(false);
  // the title I wear (over my name, for everyone: it goes with my look)
  const [myTitle, setMyTitle] = useState<string | null>(null);
  const shownLook = useMemo(() => (myLook && myTitle ? { ...myLook, title: myTitle } : myLook), [myLook, myTitle]);
  const town = useCityPresence({
    url: gameUrl,
    token: guest ? null : token,
    me,
    look: shownLook,
    at: playerAt,
    sitting: sitRef,
    height: heightRef,
    vehicle: vehicleRef,
    emote: emoteRef,
  });
  // a message on screen for a few seconds (a quest done, a lap, a ring answered…)
  const [toast, setToast] = useState<{ text: string; at: number } | null>(null);
  // when I last read my messages (kept on this phone): newer ones show a red dot on the phone
  const [dmSeen, setDmSeen] = useState(() => {
    try {
      return Number(localStorage.getItem(`rod-city-dmseen-${me}`)) || 0;
    } catch {
      return 0;
    }
  });
  const say = useCallback((text: string) => setToast({ text, at: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  // hunger and wakefulness: kept on this phone (each member's own; they only go down while in town); food fills the one,
  // sleep the other
  const hungerRef = useRef({ v: 1 });
  const wakeRef = useRef({ v: 1 });
  // (a first visit (no character yet: new, or their town data cleared) or a guest: full, whatever this phone kept)
  const freshStart = guest || !look;
  useEffect(() => {
    const key = NEEDS_KEY(me);
    const unit = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1);
    try {
      const v = freshStart ? {} : JSON.parse(localStorage.getItem(key) || "{}");
      hungerRef.current.v = unit(v?.h);
      wakeRef.current.v = unit(v?.w);
    } catch {}
    const save = () => {
      try {
        localStorage.setItem(key, JSON.stringify({ h: +hungerRef.current.v.toFixed(4), w: +wakeRef.current.v.toFixed(4) }));
      } catch {}
    };
    const t = setInterval(save, 5000);
    addEventListener("pagehide", save);
    return () => {
      clearInterval(t);
      removeEventListener("pagehide", save);
      save();
    };
  }, [me, freshStart]);
  // my bike, licence and best lap (a member's); the leaderboard
  const [garage, setGarage] = useState<{ bikes: OwnBike[]; license: boolean; lap: number | null }>({
    bikes: [],
    license: false,
    lap: null,
  });
  const [raceRows, setRaceRows] = useState(board);
  useEffect(() => {
    if (guest) return;
    myGarage()
      .then(setGarage)
      .catch(() => {});
  }, [guest]);
  // riding: the bike (a ref for the frame loop), its paint (state, to draw it), the race's clock
  const rideRef = useRef<RideState | null>(null);
  const [riding, setRiding] = useState<{ colour: string; kind: "rental" | "own"; fuel?: boolean; model?: string } | null>(null);
  const raceRef = useRef<RaceState>({ t0: 0, half: false });
  const lapOut = useRef<HTMLParagraphElement>(null);
  const getOff = useCallback(() => {
    input.current.wheelieBtn = false;
    setWheelieOn(false);
    // (one's own bike: its petrol and km kept, here and on the server)
    const up = rideRef.current?.upkeep;
    if (up) {
      const { model, ...now } = up;
      setGarage((g) => ({ ...g, bikes: g.bikes.map((b) => (b.model === model ? { ...b, ...now } : b)) }));
      saveRide(model, now).catch(() => {});
    }
    rideRef.current = null;
    vehicleRef.current = null;
    raceRef.current = { t0: 0, half: false };
    setRiding(null);
  }, []);
  const getOn = (spec: BikeSpec, colour: string, kind: "rental" | "own", own?: OwnBike) => {
    const upkeep: Upkeep | undefined = own && {
      model: own.model,
      fuel: needsFuel(own.model) ? fuelOf(own) : undefined,
      dirt: dirtOf(own),
      oil: needsOil(own.model) ? oilOf(own) : undefined,
      odo: odoOf(own),
    };
    // (dirty: its paint dulled with mud, for everyone to see)
    const seen = own && isDirty(own) ? muddy(colour) : colour;
    rideRef.current = { spec, colour: seen, speed: 0, kind, upkeep };
    vehicleRef.current = { m: kind === "rental" ? "rental" : spec.id, c: seen };
    setRiding({ colour: seen, kind, fuel: upkeep?.fuel !== undefined, model: kind === "rental" ? "rental" : spec.id });
  };
  const rent = async () => {
    if (guest) return say("🔒 Đăng nhập để thuê Panigale V4S chạy sân");
    const r = await rentBike().catch(() => ({ error: "Không thuê được, thử lại nhé" }));
    if ("error" in r) return say(r.error);
    // on the grid, a little behind the line, facing round the track
    const n = TRACK.mid.length;
    const s0 = TRACK.mid[TRACK_START];
    const s1 = TRACK.mid[(TRACK_START + 1) % n];
    const h = Math.atan2(s1.x - s0.x, s1.z - s0.z);
    teleportTo.current = { x: s0.x - Math.sin(h) * 7, z: s0.z - Math.cos(h) * 7, h };
    getOn(RENTAL, RENTAL.colour, "rental");
    raceRef.current = { t0: 0, half: false };
    say(`🏍️ Đã thuê xe (còn ${r.coins} ${BK}). Qua vạch xuất phát để bắt đầu tính giờ!`);
  };
  // (tests only: straight onto the race bike, on the grid)
  useEffect(() => {
    if (!testRide) return;
    const n = TRACK.mid.length;
    const s0 = TRACK.mid[TRACK_START];
    const s1 = TRACK.mid[(TRACK_START + 1) % n];
    const h = Math.atan2(s1.x - s0.x, s1.z - s0.z);
    teleportTo.current = { x: s0.x - Math.sin(h) * 7, z: s0.z - Math.cos(h) * 7, h };
    rideRef.current = { spec: RENTAL, colour: RENTAL.colour, speed: 0, kind: "rental" };
    vehicleRef.current = { m: "rental", c: RENTAL.colour };
    const t = setTimeout(() => setRiding({ colour: RENTAL.colour, kind: "rental" }), 0);
    return () => clearTimeout(t);
  }, [testRide]);
  // the map's teleport: free while TELEPORT_LIMIT is off; else once each 5 minutes, or sooner for TELEPORT_FORCE bá khí (a
  // guest's cooldown kept on this phone, with no paying)
  const [tpAsk, setTpAsk] = useState<{ spot: { x: number; z: number; h: number }; wait: number } | null>(null);
  // what the game counts for the system quests (walking, jumping, rides, chats…): gathered here, sent every half
  // minute (and on leaving); once-only ones it sees, the same way
  const play = useRef<{ add: Record<string, number>; once: Set<string> }>({ add: {}, once: new Set() });
  const count = useCallback((k: string, n = 1) => {
    play.current.add[k] = (play.current.add[k] ?? 0) + n;
  }, []);
  const once = useCallback((k: string) => {
    play.current.once.add(k);
  }, []);
  useEffect(() => {
    if (guest) return;
    const send = () => {
      const { add, once: flags } = play.current;
      if (!Object.keys(add).length && !flags.size) return;
      play.current = { add: {}, once: new Set() };
      trackPlay(add, [...flags]).catch(() => {});
    };
    // (once a minute: fewer writes to the sheet; what's counted's capped by the time gone by, so nothing's lost)
    const t = setInterval(send, 60_000);
    // (an hour in town, a minute at a time)
    const h = setInterval(() => count("hours", 1 / 60), 60_000);
    addEventListener("pagehide", send);
    return () => {
      clearInterval(t);
      clearInterval(h);
      removeEventListener("pagehide", send);
      send();
    };
  }, [guest, count]);
  /** A teleport, whatever one's doing: woken in a tent, out of a car, down from up high first (their places let go). */
  const jumpTo = (spot: { x: number; z: number; h: number }) => {
    count("tp");
    if (sleepRef.current) wakeUp();
    const c = carRideRef.current;
    if (c) {
      carRideRef.current = null;
      CAR_HOLD[c.i] = false;
      carOut();
    }
    const up = perchRef.current;
    if (up) {
      perchRef.current = null;
      setPerched(null);
      if (up.kind === "balloon") town.release();
    }
    if (fairRef.current) {
      fairRef.current = null;
      setFair(null);
      town.release();
    }
    teleportTo.current = spot;
  };
  const goTeleport = async (spot: { x: number; z: number; h: number }, force = false) => {
    // (on a funfair ride: off it first)
    if (fairRef.current) return say("🎡 Đang chơi trò: bấm Xuống rồi mới teleport được nhé");
    if (!TELEPORT_LIMIT) {
      jumpTo(spot);
      return;
    }
    if (guest) {
      const last = Number(localStorage.getItem("rod-city-tp") || 0);
      const wait = last + TELEPORT_WAIT_MS - wallClock();
      if (wait > 0) return say(`🧭 Teleport đang hồi chiêu: còn ${fmtWait(wait)}`);
      localStorage.setItem("rod-city-tp", String(wallClock()));
      jumpTo(spot);
      return;
    }
    const r = await teleportGo(force).catch(() => ({ error: "Không teleport được, thử lại nhé" }) as { error: string; wait?: number });
    if ("error" in r) {
      if (r.wait && !force) return setTpAsk({ spot, wait: r.wait });
      return say(r.error);
    }
    setTpAsk(null);
    jumpTo(spot);
    if (r.coins !== undefined) say(`🧭 Teleport gấp: −${TELEPORT_FORCE} ${BK} (còn ${r.coins} ${BK})`);
  };
  /** Something eaten or drunk (or a pill): the hunger bar fills by `food`, and it does what it does. */
  const eat = useCallback((e: Effect | null, food: number) => {
    hungerRef.current.v = Math.min(1, hungerRef.current.v + food);
    if (hungerRef.current.v >= 0.999) play.current.once.add("full");
    if (e === "refill") stamina.current = { ...stamina.current, v: 1, out: false };
    if (e === "tireless") stamina.current = { ...stamina.current, v: 1, out: false, free: performance.now() + TIRELESS_MS };
  }, []);
  // to sleep in a tent (a place in it, if there's room: two to a tent), and up again
  const goSleep = async (i: number) => {
    const r = await town.claim(`tent:${i}`);
    if (!r.ok) return say(r.full ? `⛺ Lều đã đủ ${TENT_CAP} người, thử lều khác nhé` : "⛺ Chưa vào lều được, thử lại nhé");
    if (rideRef.current) getOff();
    seat.current = null;
    setSitting(false);
    input.current.runBtn = false;
    setRunning(false);
    sleepRef.current = { x: CAMPS[i].x, z: CAMPS[i].z };
    setSleeping(i);
    // (counted: a sleep in a tent, today's daily, with someone else in it, every camp slept in)
    count("tent");
    tryQuest("tent");
    if (town.people.some((p) => p.seat === `tent:${i}`)) once("tent-full2");
    if (addSeen("rod-city-camps", String(i)) >= CAMPS.length) once("all-camps");
  };
  const wakeUp = (full = false) => {
    if (!sleepRef.current) return;
    sleepRef.current = null;
    town.release();
    setSleeping(null);
    if (full) {
      say("☀️ Ngủ đủ giấc, tỉnh táo hẳn rồi!");
      count("rested");
      once("full-tent");
    }
  };
  const wakeUpRef = useRef(wakeUp);
  useEffect(() => {
    wakeUpRef.current = wakeUp;
  });
  // a night at the homestay: the screen goes dark over a few seconds (nothing to be done meanwhile), then light again,
  // wide awake
  const [night, setNight] = useState<"dark" | "light" | null>(null);
  const holdRef = useRef(false);
  const sleepOver = () => {
    holdRef.current = true;
    input.current.runBtn = false;
    setRunning(false);
    setNight("dark");
    setTimeout(() => {
      wakeRef.current.v = 1;
      setNight("light");
    }, SLEEP_DARK_MS + 700);
    setTimeout(
      () => {
        setNight(null);
        holdRef.current = false;
        say("☀️ Một giấc ngon lành ở Homestay, tỉnh táo 100%!");
      },
      SLEEP_DARK_MS + 700 + SLEEP_LIGHT_MS,
    );
  };
  // up the tower (a ticket, a minute up there), or a balloon flight (one at a time: its place taken first, then the
  // ticket; a minute up there, then down and out)
  const goUp = async (kind: "tower" | "balloon") => {
    if (guest) return say("🔒 Đăng nhập để mua vé");
    if (kind === "balloon") {
      const c = await town.claim("balloon:0");
      if (!c.ok) {
        const left = Math.max(5, Math.round(BALLOON_S + BALLOON_RISE_S - (c.ago ?? 0) / 1000));
        return say(c.full ? `🎈 Đang có người bay, chờ khoảng ${left} giây nữa nhé` : "🎈 Chưa lên được, thử lại nhé");
      }
    }
    const r = await buyTicket(kind).catch(() => ({ error: "Chưa mua được vé, thử lại nhé" }));
    if ("error" in r) {
      if (kind === "balloon") town.release();
      return say(r.error);
    }
    if (rideRef.current) getOff();
    seat.current = null;
    setSitting(false);
    input.current.runBtn = false;
    setRunning(false);
    const at = kind === "tower" ? TOWER : BALLOON;
    perchRef.current = { kind, x: at.x, z: at.z, t0: 0 };
    if (NIGHT.v > 0.5) once(kind === "tower" ? "tower-night" : "balloon-night");
    if (
      kind === "tower" &&
      [...town.others.current.values()].filter((o) => o.y > TOWER.deck - 2 && Math.hypot(o.x - TOWER.x, o.z - TOWER.z) < 4).length >= 3
    )
      once("tower-group");
    setPerched(kind);
    say(kind === "tower" ? `🗼 Lên đài (còn ${r.coins} ${BK}). Vuốt màn hình để ngắm quanh!` : `🎈 Cất cánh! (còn ${r.coins} ${BK})`);
  };
  // a go on a funfair ride: a free place on it taken (one rider to a place), then the ticket; carried round till it's up
  const goRide = async (ride: Ride) => {
    if (guest) return say("🔒 Đăng nhập để chơi");
    if (!passRef.current) return say("🎟️ Cần vé khu vui chơi: mua ở chú gấu bông cạnh cổng nhé");
    if (fairRef.current) return;
    let k = -1;
    const from = randomBelow(ride.seats);
    for (let i = 0; i < ride.seats && k < 0; i++) {
      const c = await town.claim(fairSeat(ride.id, (from + i) % ride.seats));
      if (c.ok) k = (from + i) % ride.seats;
      else if (!c.full) return say(`${ride.icon} Chưa vào được, thử lại nhé`);
    }
    if (k < 0) return say(`${ride.icon} ${ride.name} hết chỗ rồi, chờ chút nhé`);
    const r = await buyRide(ride.id).catch(() => ({ error: "Chưa mua được vé, thử lại nhé" }));
    if ("error" in r) {
      town.release();
      return say(r.error);
    }
    if (rideRef.current) getOff();
    seat.current = null;
    setSitting(false);
    input.current.runBtn = false;
    setRunning(false);
    const go = { ride: ride.id, k, end: wallClock() + ride.secs * 1000 };
    fairRef.current = go;
    setFair(go);
    count("fair");
    say(`${ride.icon} Lên ${ride.name}: ${ride.how}!`);
  };
  // the funfair's ticket, from the teddy bear: paid, then in through the gate
  const [passBusy, setPassBusy] = useState(false);
  const buyPass = async () => {
    if (guest) return say("🔒 Đăng nhập để mua vé");
    setPassBusy(true);
    const r = await buyFairPass().catch(() => ({ error: "Chưa mua được vé, thử lại nhé" }));
    setPassBusy(false);
    if ("error" in r) return say(r.error);
    setPassPanel(false);
    passAt.current = wallClock();
    keepPass(true);
    if (rideRef.current) getOff();
    seat.current = null;
    setSitting(false);
    teleportTo.current = FAIR_IN;
    say(`🎟️ Vé khu vui chơi: chơi thả ga mọi trò! (còn ${r.coins} ${BK})`);
  };
  /** Off the ride (the ticket up, or asked): out by its gate, the place let go. */
  const fairOff = useCallback(() => {
    const go = fairRef.current ?? fairGoRef.current;
    fairRef.current = null;
    setFair(null);
    town.release();
    if (go) {
      const ride = rideById(go.ride)!;
      teleportTo.current = rideExit(ride);
      say(`${ride.icon} Xong một lượt ${ride.name}, chóng mặt quá!`);
    }
  }, [town, say]);
  const fairGoRef = useRef(fair);
  useEffect(() => {
    fairGoRef.current = fair;
  }, [fair]);
  /** Down from up high: out by the tower's foot, or beside the balloon's pad. */
  const comeDown = useCallback(() => {
    const kind = perchRef.current?.kind ?? perchedRef.current;
    perchRef.current = null;
    setPerched(null);
    if (kind === "balloon") {
      town.release();
      teleportTo.current = { x: BALLOON.x + BALLOON.r - 1, z: BALLOON.z + 1.5, h: 0 };
      say("🎈 Hạ cánh an toàn!");
    } else {
      teleportTo.current = { x: TOWER.x, z: TOWER.z + TOWER.w / 2 + 1.5, h: 0 };
      say("🗼 Đã xuống đài");
    }
  }, [town, say]);
  const perchedRef = useRef(perched);
  useEffect(() => {
    perchedRef.current = perched;
  }, [perched]);
  // into an NPC car as a passenger (one to a car: its place taken first), and out again (asked to stop: once it's stood
  // still a moment, out beside it)
  const getInCar = async (i: number) => {
    const r = await town.claim(`car:${i}`);
    if (!r.ok) return say(r.full ? "🚕 Xe này đã có người đi rồi" : "🚕 Chưa lên được xe, thử lại nhé");
    if (rideRef.current) getOff();
    seat.current = null;
    setSitting(false);
    input.current.runBtn = false;
    setRunning(false);
    carRideRef.current = { i, out: 0 };
    setInCar(i);
    setCarStopping(false);
  };
  const askStop = () => {
    const c = carRideRef.current;
    if (!c) return;
    CAR_HOLD[c.i] = true;
    setCarStopping(true);
  };
  const carOut = useCallback(() => {
    town.release();
    // (counted: a ride, in a car or with the police; today's daily; a red light run on the way)
    if (inCarRef.current !== null) {
      count(PATROL_IDS.includes(inCarRef.current) ? "police" : "car");
      tryQuestRef.current?.("lift");
      if (ME_ON_ROAD.ranRed) once("red-light");
    }
    ME_ON_ROAD.ranRed = false;
    setInCar(null);
    setCarStopping(false);
  }, [town, count, once]);
  const inCarRef = useRef(inCar);
  useEffect(() => {
    inCarRef.current = inCar;
  }, [inCar]);
  // the faces I've unlocked (by the system quests), the title I wear (a day in town counted as it's read)
  const [faces, setFaces] = useState<FaceId[]>(["plain"]);
  useEffect(() => {
    if (guest) return;
    myFaces()
      .then(setFaces)
      .catch(() => {});
    myProgress()
      .then((p) => setMyTitle(p.title))
      .catch(() => {});
  }, [guest]);
  // food ordered by phone: a rider (the one nearest the shop) fetches it and brings it to the nearest road; reaching it,
  // it's eaten; not reached in ORDER_WAIT_MS after it's arrived, the money back. One order at a time; still on its way
  // after a reload, sent again.
  const [order, setOrder] = useState<(FoodOrder & { stage: Errand["stage"]; waitAt: number }) | null>(null);
  const orderRef = useRef(order);
  useEffect(() => {
    orderRef.current = order;
  }, [order]);
  const dispatch = useCallback((o: FoodOrder) => {
    const b = WORLD.buildings.find((x) => x.id === o.shop);
    if (!b) return;
    const door = doorOf(b);
    const shop = nearestTownRoad(door.x, door.z);
    // (the rider nearest the shop)
    let bike = RIDERS[0];
    let bd = Infinity;
    for (const r of RIDERS) {
      const d = Math.hypot(CAR_SPOTS[r].x - shop.x, CAR_SPOTS[r].z - shop.z);
      if (d < bd) {
        bd = d;
        bike = r;
      }
    }
    DELIVERY.e = {
      bike,
      stage: "toShop",
      shop: { x: shop.x, z: shop.z },
      path: riderPath(CAR_SPOTS[bike], shop),
      d: 0,
      until: 0,
      rejoin: 0,
      drop: { x: shop.x, z: shop.z },
      door: { x: door.x, z: door.z },
    };
    setOrder({ ...o, stage: "toShop", waitAt: 0 });
  }, []);
  useEffect(() => {
    DELIVERY.onStage = (stage) =>
      setOrder((o) => {
        // (the rider was waiting and has to come after me: that once-only one)
        if (o?.stage === "waiting" && stage === "toYou") once("chase");
        return o ? { ...o, stage, waitAt: stage === "waiting" ? Date.now() : 0 } : o;
      });
    DELIVERY.onHanded = () => {
      const o = orderRef.current;
      if (!o) return;
      setOrder(null);
      takeDelivery(o.id)
        .then((r) => {
          if ("error" in r) return say(`🛵 ${r.error}`);
          eat(r.effect, r.food);
          say(`🛵 Đã nhận hàng! ${r.line}${r.quest ? ` · Nhiệm vụ +${r.quest} ${BK}` : ""}`);
        })
        .catch(() => say("🛵 Chưa nhận được hàng, thử lại nhé"));
    };
    return () => {
      DELIVERY.onStage = undefined;
      DELIVERY.onHanded = undefined;
    };
  }, [eat, say, once]);
  // (dev only: a rider sent out without paying, to try deliveries in a browser)
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    Object.assign(window, { __rodDeliver: dispatch, __rodDelivery: DELIVERY, __rodSpots: CAR_SPOTS, __rodAt: playerAt });
  }, [dispatch]);
  // (back after a reload with an order on its way: sent again)
  useEffect(() => {
    if (guest) return;
    myOrder()
      .then((o) => o && !orderRef.current && dispatch(o))
      .catch(() => {});
  }, [guest, dispatch]);
  // (arrived and waited for ORDER_WAIT_MS: given up on, the money back, the rider off home)
  const [orderNow, setOrderNow] = useState(0);
  useEffect(() => {
    if (order?.stage !== "waiting") return;
    const t = setInterval(() => {
      const left = order.waitAt + ORDER_WAIT_MS - Date.now();
      setOrderNow(Date.now());
      if (left > 0) return;
      clearInterval(t);
      riderGoBack();
      setOrder(null);
      refundOrder(order.id)
        .then((r) => say("error" in r ? `🛵 ${r.error}` : `↩️ Bạn không ra nhận hàng: đã hoàn ${r.back} ${BK}`))
        .catch(() => {});
    }, 1000);
    return () => clearInterval(t);
  }, [order, say]);
  // apples: which I've picked today (a member's, from the server), picking one
  const applesRef = useRef(apples);
  useEffect(() => {
    applesRef.current = apples;
  }, [apples]);
  useEffect(() => {
    if (guest) return;
    myApples()
      .then((a) => setApples(a))
      .catch(() => {});
  }, [guest]);
  const pick = async (n: number) => {
    if (guest) return say("🔒 Đăng nhập để nhặt táo");
    const r = await pickApple(n).catch(() => ({ error: "Chưa nhặt được, thử lại nhé" }));
    if ("error" in r) return say(`🍎 ${r.error}`);
    setApples((a) => ({ ...a, got: r.got }));
    say(`🍎 Nhặt được một quả táo! (balo: ${r.bag} quả)`);
    if (NIGHT.v > 0.5) once("apple-night");
  };
  /** Onto one of my bikes (not while sleepy). */
  const rideOwn = (b: OwnBike) => {
    const spec = bikeOf(b.model);
    if (!spec) return;
    if (wakeRef.current.v < TIRED) return say("😪 Buồn ngủ quá, không lái xe được. Ngủ một giấc đã!");
    if (rideRef.current) getOff();
    getOn(spec, b.colour, "own", b);
    // (due an oil change, or out of petrol: on it, but it won't go)
    if (oilDue(b)) say("🛢️ Xe đã chạy 200 km, đến hạn thay dầu nên không đi được. Mang tới Garage sửa xe nhé!");
    else if (needsFuel(b.model) && fuelOf(b) <= 0) say("⛽ Xe hết xăng nên không đi được. Tới cây xăng đổ đầy nhé!");
  };
  const onLap = useCallback(
    (raw: number) => {
      // (sleepy: the lap counts TIRED_LAP_MS more)
      const slow = wakeRef.current.v < TIRED;
      const ms = raw + (slow ? TIRED_LAP_MS : 0);
      say(`🏁 Một vòng: ${fmtLap(ms)}${slow ? " (buồn ngủ +5 giây)" : ""}, đang lưu…`);
      saveLap(ms)
        .then((r) => {
          if ("error" in r) return say(`🏁 ${fmtLap(ms)} · ${r.error}`);
          setRaceRows(r.board);
          setGarage((g) => ({ ...g, lap: r.lap }));
          // (less the protective gear's due, as the server counts it)
          const off = r.gear ? ` (đồ bảo hộ −${(r.gear / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}s)` : "";
          say(`🏁 ${fmtLap(r.counted)}${off}${r.best ? " · Kỷ lục mới của bạn!" : ""}${r.quest ? ` · Nhiệm vụ +${r.quest} ${BK}` : ""}`);
        })
        .catch(() => say("Không lưu được vòng đua"));
    },
    [say, setGarage],
  );
  // one's own bike as it's ridden: out of petrol, due an oil change (it stops), dirty (muddied, slower); kept on the server
  // every minute too
  const onUpkeep = useCallback(
    (what: "empty" | "oil" | "dirty") => {
      if (what === "empty") say("⛽ Hết xăng! Xuống xe, tới cây xăng đổ đầy nhé.");
      else if (what === "oil") {
        once("oil-due");
        say("🛢️ Xe vừa chạm mốc 200 km, đến hạn thay dầu! Xe dừng lại, mang tới Garage sửa xe nhé.");
      } else {
        const rd = rideRef.current;
        if (rd) {
          rd.colour = muddy(rd.colour);
          if (vehicleRef.current) vehicleRef.current = { ...vehicleRef.current, c: rd.colour };
          setRiding((r) => (r ? { ...r, colour: rd.colour } : r));
        }
        say("🧽 Xe bẩn rồi, chạy chậm đi 20%. Ghé Tiệm rửa xe nhé!");
      }
    },
    [say, once],
  );
  useEffect(() => {
    if (riding?.kind !== "own") return;
    const t = setInterval(() => {
      const up = rideRef.current?.upkeep;
      if (!up) return;
      const { model, ...now } = up;
      saveRide(model, now).catch(() => {});
    }, 60_000);
    return () => clearInterval(t);
  }, [riding?.kind]);
  // (one's own bike turned back at the race track: said once every few seconds)
  const deniedAt = useRef(0);
  const onTrackDenied = useCallback(() => {
    const now = Date.now();
    if (now - deniedAt.current < 4000) return;
    deniedAt.current = now;
    say("🏁 Xe riêng không được vào trường đua. Thuê 1 chiếc Panigale V4S ở cổng để chạy sân nhé!");
  }, [say]);
  const onLeaveTrack = useCallback(() => {
    getOff();
    say("🏍️ Đã trả xe thuê (ra khỏi trường đua)");
  }, [getOff, say]);
  // the race clock on screen
  useEffect(() => {
    if (riding?.kind !== "rental") return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t0 = raceRef.current.t0;
      if (lapOut.current) lapOut.current.textContent = t0 ? `⏱️ ${fmtLap(performance.now() - t0)}` : "⏱️ Qua vạch để bắt đầu";
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [riding]);
  // today's quests: the game sees some done (the funfair, the sea, a visit, a hello) and claims them, once a day each
  const questsDone = useRef(new Set<string>());
  useEffect(() => {
    if (guest) return;
    myQuests()
      .then((q) => q.done.forEach((d) => questsDone.current.add(d)))
      .catch(() => {});
  }, [guest]);
  const tryQuestRef = useRef<((id: string) => void) | null>(null);
  const tryQuest = useCallback(
    (id: string) => {
      if (guest || questsDone.current.has(id)) return;
      questsDone.current.add(id);
      claimQuest(id)
        .then((r) => {
          if ("error" in r) return;
          say(`🎯 Nhiệm vụ "${questOf(id)?.name}" xong · +${r.reward} ${BK}`);
        })
        .catch(() => questsDone.current.delete(id));
    },
    [guest, say],
  );
  useEffect(() => {
    tryQuestRef.current = tryQuest;
  }, [tryQuest]);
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
  // (four times a second: am I on my own plot? on a road? sleepy?)
  useEffect(() => {
    const plot = guest ? undefined : WORLD.plots.find((p) => p.n === myPlot);
    const t = setInterval(() => {
      const p = playerAt.current;
      setOnMine(!!plot && Math.abs(p.x - plot.x) < plot.w / 2 && Math.abs(p.z - plot.z) < plot.d / 2);
      setOnStreet(onRoad(p.x, p.z));
      setTiredNow(wakeRef.current.v < TIRED);
      if (hungerRef.current.v < HUNGRY) play.current.once.add("hungry");
      // (near a tent, any side of it: its corners are 2.7 s m out from its middle, and a couple of steps more)
      const t = CAMPS.findIndex((c) => Math.hypot(p.x - c.x, p.z - c.z) < 2.7 * c.s + 2.5);
      setNearTent(t < 0 ? null : t);
      // (the nearest car, not a delivery bike, within a few steps)
      let car: number | null = null;
      let cd = CAR_NEAR;
      const cars = [...ROUTES.flatMap((rt, i) => (rt.kind === "car" ? [i] : [])), ...PATROL_IDS];
      for (const i of cars) {
        const d = Math.hypot(p.x - CAR_SPOTS[i].x, p.z - CAR_SPOTS[i].z);
        if (d < cd) {
          cd = d;
          car = i;
        }
      }
      setNearCar(car);
      // (a new game day: new apples; the one I'm by)
      const day = gameDay();
      setApples((a) => (a.day === day ? a : { day, got: [] }));
      const spots = applesOn(day);
      const ap = spots.findIndex((q, k) => !applesRef.current.got.includes(k) && Math.hypot(p.x - q.x, p.z - q.z) < APPLE_REACH);
      setNearApple(ap < 0 ? null : ap);
      setNearRide(rideAt(p.x, p.z));
      setNearMascot(Math.hypot(p.x - FAIR.mascot.x, p.z - FAIR.mascot.z) < MASCOT_REACH);
      // (out of the funfair, however (walked, teleported): the ticket's no good any more; just bought, a moment to be put in)
      if (passRef.current && !inFunfair(p.x, p.z) && Date.now() - passAt.current > 2000) {
        keepPass(false);
        say("🎟️ Bạn đã ra khỏi khu vui chơi, vé hết hiệu lực");
      }
      setNearHigh(
        Math.hypot(p.x - BALLOON.x, p.z - BALLOON.z) < BALLOON.r + 2
          ? "balloon"
          : Math.hypot(p.x - TOWER.x, p.z - TOWER.z) < TOWER.w / 2 + 4
            ? "tower"
            : null,
      );
      // (slept enough: up, wide awake)
      if (sleepRef.current && wakeRef.current.v >= 1) wakeUpRef.current?.(true);
    }, 250);
    return () => clearInterval(t);
  }, [myPlot, guest, keepPass, say]);
  const yaw = useRef(0);
  const tilt = useRef(0);
  // the camera's zoom (the slider: 0 as far as ever, 1 as near as CAM_MIN), kept on this phone; a computer's wheel too
  const camNear = useRef(0);
  const [zoomAt, setZoomAt] = useState(0);
  useEffect(() => {
    const v = Number(localStorage.getItem(ZOOM_KEY));
    if (Number.isFinite(v) && v > 0) {
      camNear.current = Math.min(1, v);
      const t = setTimeout(() => setZoomAt(camNear.current), 0);
      return () => clearTimeout(t);
    }
  }, []);
  const setZoom = useCallback((v: number) => {
    camNear.current = THREE.MathUtils.clamp(v, 0, 1);
    setZoomAt(camNear.current);
    try {
      localStorage.setItem(ZOOM_KEY, camNear.current.toFixed(3));
    } catch {}
  }, []);
  useEffect(() => {
    const wheel = (e: WheelEvent) => {
      // (over the game itself, not a panel or the map)
      if (!(e.target instanceof HTMLCanvasElement) || e.target.closest("[data-nolock]")) return;
      if ((e.target as HTMLElement).getAttribute("role") === "img") return;
      setZoom(camNear.current - e.deltaY * 0.0015);
    };
    addEventListener("wheel", wheel, { passive: true });
    return () => removeEventListener("wheel", wheel);
  }, [setZoom]);
  const view = useRef<View>({ faded: new Set(), version: 0 });
  const [near, setNear] = useState<Talk | null>(null);
  const [talk, setTalk] = useState<Talk | null>(null);
  // inside a building (its panel open)
  const [inside, setInside] = useState<BuildingId | StallId | null>(null);
  const shift = useRef(0);
  const now = useCallback(() => fixedHour ?? (hourNow() + shift.current) % 24, [fixedHour]);
  // (the time moved by a chat command: the clocks on screen put right at once)
  const [clockKey, setClockKey] = useState(0);
  const [started, setStarted] = useState(false);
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
      // (sound asleep at the homestay: nothing to be done till morning)
      if (holdRef.current) return e.preventDefault();
      // Enter: say something (in town with the others)
      if (e.key === "Enter" && chatReady.current) {
        e.preventDefault();
        if (document.pointerLockElement) document.exitPointerLock();
        setChatOpen(true);
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        if (document.pointerLockElement) document.exitPointerLock();
        setChatText("/");
        setChatOpen(true);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "e") setTalk((t) => (t ? null : nearRef.current));
      if (k === " ") {
        e.preventDefault();
        input.current.jump = true;
        // (on a bike: a wheelie while it's held)
        input.current.wheelie = true;
      }
      down.add(k);
      sync();
    };
    const ku = (e: KeyboardEvent) => {
      down.delete(e.key.toLowerCase());
      if (e.key === " ") input.current.wheelie = false;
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
  // a move (the 🕺 list): only standing on one's own feet (not on a bike, sat, asleep, up the tower or in a car)
  const doEmote = (id: EmoteId) => {
    setEmotes(false);
    if (riding) return say("🏍️ Xuống xe rồi hẵng làm động tác nhé");
    if (sitting || sleeping !== null || perchRef.current || carRideRef.current || holdRef.current || fairRef.current)
      return say("🧍 Đứng dậy rồi hẵng làm động tác nhé");
    const em = emoteRef.current;
    em.id = id;
    em.n += 1;
  };
  const onNear = useCallback(
    (t: Talk | null) => {
      nearRef.current = t;
      setNear(t);
      if (!t) setTalk(null);
    },
    [setNear, setTalk],
  );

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

  // the quests the game sees done: in the funfair, sitting by the sea, in a neighbour's yard (checked each second)
  useEffect(() => {
    if (guest) return;
    const t = setInterval(() => {
      const p = playerAt.current;
      const F = FUNFAIR;
      const inFair = p.x > F.x0 && p.x < F.x1 && p.z > F.z0 && p.z < F.z1;
      if (inFair) tryQuest("fair");
      // (counted each time one goes in: the funfair, a neighbour's yard)
      if (inFair && !wasIn.current.fair) count("fair");
      wasIn.current.fair = inFair;
      const b = seat.current;
      if (b && b.y < 0.1 && (b.z < RING.z0 || b.x > RING.x1)) tryQuest("sea");
      let yard: number | null = null;
      for (const pl of WORLD.plots)
        if (pl.n !== myPlot && myHomes[pl.n] && Math.abs(p.x - pl.x) < pl.w / 2 && Math.abs(p.z - pl.z) < pl.d / 2) {
          tryQuest("visit");
          yard = pl.n;
        }
      if (yard !== null && yard !== wasIn.current.yard) count("visit");
      wasIn.current.yard = yard;
    }, 1000);
    return () => clearInterval(t);
  }, [guest, myPlot, myHomes, tryQuest, count]);
  const wasIn = useRef<{ fair: boolean; yard: number | null }>({ fair: false, yard: null });
  // the photo shop: a picture of the town as the camera sees it; the karaoke: a song (and a bubble over me)
  const snap = useRef<(() => string) | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const takePhoto = () => {
    setInside(null);
    count("photo");
    tryQuest("photo");
    setTimeout(() => setPhoto(snap.current?.() ?? null), 200);
  };
  const sing = () => {
    setInside(null);
    count("sing");
    tryQuest("sing");
    playSong();
    if (me) {
      setBubbles((bb) => ({ ...bb, [me]: "🎤 ♪ ♫ ♪" }));
      setTimeout(() => setBubbles((bb) => Object.fromEntries(Object.entries(bb).filter(([k]) => k !== me))), 8000);
    }
    if (town.status === "online") town.say("🎤 đang hát karaoke ♪ ♫");
  };
  const busy =
    !started || phone || dressing || building || chatOpen || inside !== null || stage !== null || talk !== null || photo !== null;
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
        <Snapshot out={snap} />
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
          <Podium rows={raceRows} />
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
            <TentCounts people={town.people} mine={sleeping} />
            <Apples spots={applesOn(apples.day)} got={apples.got} />
            <Balloon perch={perchRef} others={town.others} />
            <Tower />
            <Traffic player={playerAt} sky={sky} />
            <Walkers />
            <Keepers player={playerAt} />
          </Crowd>
          <Benches />
          <Player
            input={input}
            title={myTitle}
            name={name ?? "Khách"}
            look={shown}
            bubble={me ? bubbles[me] : undefined}
            height={heightRef}
            taken={town.others}
            teleport={teleportTo}
            ride={rideRef}
            riding={riding?.colour ?? null}
            ridingModel={riding?.model ?? null}
            vehicle={vehicleRef}
            onWheelieEnd={() => setWheelieOn(false)}
            race={raceRef}
            onLap={onLap}
            onLeaveTrack={onLeaveTrack}
            onTrackDenied={onTrackDenied}
            onUpkeep={onUpkeep}
            hunger={hungerRef}
            wake={wakeRef}
            sleep={sleepRef}
            perch={perchRef}
            onPerchEnd={comeDown}
            carRide={carRideRef}
            onCarOut={carOut}
            fair={fairRef}
            onFairEnd={fairOff}
            camNear={camNear}
            play={play}
            hold={holdRef}
            emote={emoteRef}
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
        {/* (not over the "tap to go in" screen: only once in town) */}
        <div className={started ? "" : "invisible"}>
          <MiniMap
            at={playerAt}
            owners={plotOwners}
            mine={guest ? null : myPlot || null}
            onClose={relock}
            onTeleport={(spot) => goTeleport(spot)}
          />
        </div>
        <div className="flex items-center gap-2">
          <p className="whitespace-nowrap rounded-full bg-black/45 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/15">
            <LiveClock key={clockKey} now={now} />
          </p>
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
          {/* the moves: lie down and up, wave, a spinning jump, one leg, a handstand (everyone in town sees them) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setEmotes((v) => !v)}
              aria-label="Động tác"
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-lg ring-1 ring-white/15"
            >
              🕺
            </button>
            {emotes && (
              <div className="pointer-events-auto absolute left-1/2 top-11 z-30 flex -translate-x-1/2 flex-col gap-1 rounded-2xl bg-black/75 p-1.5 ring-1 ring-white/15 backdrop-blur">
                {EMOTES.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => doEmote(e.id)}
                    className="flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-white/10 active:bg-white/15"
                  >
                    <span className="text-lg">{e.icon}</span>
                    {e.name}
                  </button>
                ))}
              </div>
            )}
          </div>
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
      {/* under the map: the hunger and wakefulness bars; under them the chat's last few lines (for 15 s) */}
      <div className="pointer-events-none absolute left-[max(0.75rem,env(safe-area-inset-left))] top-[5.4rem] max-w-[38vw] space-y-1">
        <NeedBars hunger={hungerRef} wake={wakeRef} />
        {/* an order on its way */}
        {order && (
          <p className="w-max max-w-[38vw] rounded-lg bg-emerald-700/85 px-2 py-1 text-[11px] font-semibold">
            🛵 {findItem(order.shop, order.item)?.icon} {findItem(order.shop, order.item)?.name}:{" "}
            {order.stage === "toShop"
              ? "shipper đang tới quán"
              : order.stage === "pickup"
                ? "đang lấy hàng"
                : order.stage === "toYou"
                  ? "đang giao tới bạn"
                  : `đã tới, ra nhận nhé (${fmtWait(Math.max(0, order.waitAt + ORDER_WAIT_MS - (orderNow || order.waitAt)))})`}
          </p>
        )}
        {town.lines
          .filter((l) => logNow - l.at < 15000)
          .slice(-4)
          .map((l) => (
            <p key={`${l.id}${l.at}`} className="truncate rounded-lg bg-black/45 px-2 py-1 text-[11px]">
              <b className="text-gold">{l.name}:</b> {l.text}
            </p>
          ))}
      </div>
      {/* the box to type in */}
      {chatOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cmd = chatText.trim().toLowerCase().replace(/\s+/g, " ");
            if (cmd.startsWith("/")) {
              const h = /^\/timr?e set day$/.test(cmd) ? 6 : /^\/timr?e set night$/.test(cmd) ? 18 : null;
              if (h !== null) {
                shift.current = (((h - hourNow()) % 24) + 24) % 24;
                setClockKey((k) => k + 1);
              }
              setChatText("");
              setChatOpen(false);
              return;
            }
            town.say(chatText);
            if (chatText.trim()) count("chat");
            if (chatText.trim()) tryQuest("chat");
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
      {/* on a bike (not a wheelchair), on a phone: a wheelie, on till the bike next stops (a computer's: the space bar held) */}
      {riding && riding.model !== "wheelchair" && PHONE && (
        <button
          type="button"
          onClick={() => {
            const on = !input.current.wheelieBtn;
            input.current.wheelieBtn = on;
            setWheelieOn(on);
          }}
          className={`absolute bottom-[10.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95 ${
            wheelieOn ? "bg-ember text-white ring-2 ring-white" : "bg-black/60 ring-1 ring-white/20"
          }`}
        >
          🏍️ Bốc đầu{wheelieOn ? " · BẬT" : ""}
        </button>
      )}
      {/* riding: the race clock (a rental), getting off */}
      {/* riding one's own bike that takes petrol: what's left in its tank */}
      {riding?.fuel && <FuelGauge ride={rideRef} />}
      {riding?.kind === "rental" && (
        <p
          ref={lapOut}
          className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-4 py-1.5 font-mono text-lg font-bold text-yellow-300 ring-1 ring-white/20"
        />
      )}
      {riding && (
        <button
          type="button"
          onClick={getOff}
          className="absolute bottom-[7.25rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-zinc-700 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          🛑 Xuống xe
        </button>
      )}
      {/* the camera's zoom: a slider up the right (up: nearer, to see faces; down: as far as ever) */}
      {/* (not on a funfair ride, the balloon or the tower: the camera's set back for those) */}
      {started && !away && !fair && !perched && <ZoomSlider value={zoomAt} onChange={setZoom} />}
      {/* above the run button: the backpack; left of the phone (on a road, on foot): my bikes. Both 15% smaller than run */}
      <button
        type="button"
        aria-label="Balo"
        onClick={() => setPack("bag")}
        className="absolute bottom-[15.6rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+10.5px)] flex h-[51px] w-[51px] touch-none flex-col items-center justify-center rounded-full bg-white/20 text-[10px] font-bold ring-2 ring-white/40 backdrop-blur-sm active:scale-90"
      >
        <span className="text-lg leading-none">🎒</span>
        Balo
      </button>
      {onStreet && !riding && !away && (
        <button
          type="button"
          aria-label="Xe của tôi"
          onClick={() => setPack("bikes")}
          className="absolute bottom-[calc(1.5rem+10.5px)] right-[calc(max(1.5rem,env(safe-area-inset-right))+84px)] flex h-[51px] w-[51px] touch-none flex-col items-center justify-center rounded-full bg-white/20 text-[10px] font-bold ring-2 ring-white/40 backdrop-blur-sm active:scale-90"
        >
          <span className="text-lg leading-none">🏍️</span>
          Xe
        </button>
      )}
      {pack === "bag" && (
        <BagPanel
          guest={guest}
          hungerOf={() => hungerRef.current.v}
          onEffect={(e, food, line, id) => {
            if (id === "apple" && hungerRef.current.v < HUNGRY) once("apple-hungry");
            eat(e, food);
            say(line);
          }}
          close={() => setPack(null)}
        />
      )}
      {pack === "bikes" && (
        <BikesPanel
          guest={guest}
          bikes={garage.bikes}
          tired={tiredNow}
          onRide={(b) => {
            setPack(null);
            rideOwn(b);
          }}
          close={() => setPack(null)}
        />
      )}
      {/* my ring answered */}
      {town.ringBack && (
        <p className="pointer-events-none absolute left-1/2 top-[9rem] z-40 -translate-x-1/2 rounded-2xl bg-black/75 px-4 py-2 text-sm font-semibold ring-1 ring-white/15">
          {town.ringBack.away
            ? "📵 Người đó không ở trong thành phố"
            : town.ringBack.ok
              ? `📞 ${town.ringBack.name} đang tới chỗ bạn!`
              : `📞 ${town.ringBack.name} đang bận`}
        </p>
      )}
      {toast && (
        <p className="pointer-events-none absolute left-1/2 top-[6.5rem] z-40 max-w-[80vw] -translate-x-1/2 rounded-2xl bg-black/75 px-4 py-2 text-center text-sm font-semibold ring-1 ring-white/15">
          {toast.text}
        </p>
      )}
      {/* the teleport cooling down: wait, or pay to go now */}
      {tpAsk && (
        <div className="pointer-events-auto absolute left-1/2 top-1/3 z-40 w-[min(90vw,22rem)] -translate-x-1/2 space-y-3 rounded-2xl bg-zinc-900/95 p-4 text-center ring-1 ring-white/20">
          <p className="text-3xl">🧭</p>
          <p className="text-sm">
            Teleport đang hồi chiêu, còn <b>{fmtWait(tpAsk.wait)}</b>.
          </p>
          <div className="flex justify-center gap-2">
            <button type="button" onClick={() => setTpAsk(null)} className="rounded-full bg-white/10 px-4 py-2 text-sm">
              Đợi
            </button>
            <button
              type="button"
              onClick={() => goTeleport(tpAsk.spot, true)}
              className="rounded-full bg-gold px-4 py-2 text-sm font-bold text-black"
            >
              Đi ngay · {TELEPORT_FORCE} {BK}
            </button>
          </div>
        </div>
      )}
      {/* a night at the homestay: dark, then light again (over everything, nothing to press meanwhile) */}
      {night && (
        <div
          className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black"
          style={{
            opacity: night === "dark" ? 1 : 0,
            transition: `opacity ${night === "dark" ? SLEEP_DARK_MS : SLEEP_LIGHT_MS}ms ease-in-out`,
            animation: night === "dark" ? `rod-fade-in ${SLEEP_DARK_MS}ms ease-in-out` : undefined,
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <p className="text-4xl">💤</p>
          <style>{`@keyframes rod-fade-in{from{opacity:0}to{opacity:1}}`}</style>
        </div>
      )}
      {/* a ring coming in: go over to them, or not */}
      {town.incoming && (
        <div className="pointer-events-auto absolute left-1/2 top-1/3 z-40 w-[min(90vw,22rem)] -translate-x-1/2 space-y-3 rounded-2xl bg-zinc-900/95 p-4 text-center ring-1 ring-white/20">
          <p className="text-3xl">📞</p>
          <p className="text-sm">
            <b className="text-gold">{town.incoming.name}</b> đang gọi bạn tới chỗ họ
          </p>
          <div className="flex justify-center gap-2">
            <button type="button" onClick={() => town.answerRing(false)} className="rounded-full bg-white/10 px-4 py-2 text-sm">
              Từ chối
            </button>
            <button
              type="button"
              onClick={() => {
                const r = town.incoming!;
                if (rideRef.current) getOff();
                jumpTo({ x: r.x + 1.6, z: r.z + 1.6, h: 0 });
                town.answerRing(true);
                count("answer");
              }}
              className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold"
            >
              🧭 Tới ngay
            </button>
          </div>
        </div>
      )}
      {/* the photo just taken */}
      {photo && (
        <div
          className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPhoto(null)}
        >
          <div className="space-y-2 text-center" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="Ảnh chụp thành phố" className="max-h-[70vh] max-w-[86vw] rounded-xl ring-4 ring-white" />
            <div className="flex justify-center gap-2">
              <a href={photo} download="ride-or-die-city.jpg" className="rounded-full bg-ember px-4 py-2 text-sm font-bold">
                💾 Lưu ảnh
              </a>
              <button type="button" onClick={() => setPhoto(null)} className="rounded-full bg-white/10 px-4 py-2 text-sm">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
      {/* the right thumb: the phone */}
      <button
        type="button"
        aria-label="Điện thoại"
        onClick={() => setPhone(true)}
        className="absolute bottom-6 right-[max(1.5rem,env(safe-area-inset-right))] flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full bg-white/20 text-[10px] font-bold ring-2 ring-white/40 backdrop-blur-sm active:scale-90"
      >
        <span className="text-3xl leading-none">📱</span>
        {town.dms.some((m) => !m.mine && m.at > dmSeen) && (
          <span className="absolute right-2 top-2 h-3 w-3 rounded-full bg-red-500 ring-2 ring-white" aria-label="Có tin nhắn mới" />
        )}
      </button>
      {phone && (
        <Phone
          time={<LiveClock key={clockKey} now={now} short />}
          guest={guest}
          close={() => setPhone(false)}
          town={{
            me,
            online: new Set(town.people.map((p) => p.id)),
            dms: town.dms,
            sendDm: (to, name, text) => {
              count("dm");
              town.sendDm(to, name, text);
            },
            ring: (to) => {
              count("ring");
              return town.ring(to);
            },
            seenAt: dmSeen,
            onSeen: () => {
              const t = Date.now();
              setDmSeen(t);
              try {
                localStorage.setItem(`rod-city-dmseen-${me}`, String(t));
              } catch {}
            },
          }}
          hungerOf={() => hungerRef.current.v}
          hasOrder={!!order}
          onOrdered={dispatch}
          onClaimed={(c) => {
            if (c.faces.length) setFaces((l) => [...new Set([...l, ...c.faces])]);
            say(`🏆 Nhận ${c.claimed} mốc nhiệm vụ: +${c.coins} ${BK}${c.apples ? ` · 🍎 ${c.apples}` : ""}`);
          }}
          onTitle={setMyTitle}
        />
      )}
      {/* on my own plot: build (a house, its sign) */}
      {/* (not while riding, nor while away: the get-off button's in its place) */}
      {onMine && !guest && !!myPlot && !building && !riding && !away && (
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
      {/* near a tent: sleep in it; asleep: how it's going, getting up */}
      {/* by one of the forest's apples: pick it up */}
      {nearApple !== null && !away && !riding && (
        <button
          type="button"
          onClick={() => pick(nearApple)}
          className="absolute bottom-[13.75rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-red-600 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          🍎 Nhặt táo
        </button>
      )}
      {/* by a car: get in (a passenger); in one: where it's going, asking to stop */}
      {nearCar !== null && !away && !riding && !nearHigh && nearTent === null && (
        <button
          type="button"
          onClick={() => getInCar(nearCar)}
          className="absolute bottom-[10.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-yellow-500 px-4 py-2.5 text-sm font-bold text-black shadow-lg shadow-black/40 active:scale-95"
        >
          🚕 Lên xe
        </button>
      )}
      {inCar !== null && (
        <div className="pointer-events-auto absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-black/75 px-4 py-2.5 ring-1 ring-white/15">
          <p className="text-sm">
            {carStopping ? "🚕 Xe đang dừng lại…" : "🚕 Đang đi nhờ xe"}
            <span className="block text-[11px] text-white/60">Vuốt màn hình để ngắm quanh</span>
          </p>
          {!carStopping && (
            <button type="button" onClick={askStop} className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold">
              🛑 Xuống xe
            </button>
          )}
        </div>
      )}
      {/* by the balloon's pad, the tower's foot: a ticket up; up there: what's going on, and down (the tower's) */}
      {nearHigh && !away && !riding && (
        <button
          type="button"
          onClick={() => goUp(nearHigh)}
          className="absolute bottom-[10.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-sky-700 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          {nearHigh === "balloon" ? `🎈 Bay khinh khí cầu · ${BALLOON_PRICE} ${BK}` : `🗼 Lên đài quan sát · ${TOWER_PRICE} ${BK}`}
        </button>
      )}
      {/* on a ride's plot: a ticket; on it: how long's left, and off */}
      {nearRide && !fair && !nearHigh && !away && !riding && (
        <button
          type="button"
          onClick={() => goRide(nearRide)}
          className="absolute bottom-[10.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-fuchsia-700 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          {pass ? `${nearRide.icon} Chơi ${nearRide.name}` : `🎟️ Cần vé khu vui chơi để chơi`}
        </button>
      )}
      {/* by the teddy bear at the gate: the funfair's ticket (what it's good for, and when it stops being) */}
      {nearMascot && !pass && !fair && !away && !riding && (
        <button
          type="button"
          onClick={() => setPassPanel(true)}
          className="absolute bottom-[10.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-fuchsia-700 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          🧸 Mua vé khu vui chơi · {FAIR_PASS_PRICE} {BK}
        </button>
      )}
      {passPanel && (
        <div
          className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPassPanel(false)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 p-5 ring-1 ring-white/15" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-bold">🧸 Vé khu vui chơi</p>
            <p className="mt-1 text-sm text-white/70">Chú gấu bông: “Mua vé là chơi thả ga tất cả các trò nhé!”</p>
            <ul className="mt-3 space-y-1.5 text-sm">
              <li>🎡 Chơi tất cả các trò trong khu</li>
              <li>♾️ Không giới hạn số lần, không giới hạn thời gian</li>
            </ul>
            <p className="mt-3 rounded-xl bg-amber-500/15 px-3 py-2 text-sm text-amber-200 ring-1 ring-amber-400/30">
              ⚠️ Lưu ý: ra khỏi khu vui chơi (kể cả teleport) là vé hết hiệu lực. Vào lại phải mua vé mới.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setPassPanel(false)}
                className="flex-1 rounded-full bg-white/10 py-2.5 text-sm font-semibold"
              >
                Để sau
              </button>
              <button
                type="button"
                disabled={passBusy}
                onClick={buyPass}
                className="flex-1 rounded-full bg-fuchsia-600 py-2.5 text-sm font-bold disabled:opacity-60"
              >
                {passBusy ? "…" : `Mua vé · ${FAIR_PASS_PRICE} ${BK}`}
              </button>
            </div>
          </div>
        </div>
      )}
      {fair && <FairBar go={fair} onOff={fairOff} />}
      {perched && (
        <div className="pointer-events-auto absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-black/75 px-4 py-2.5 ring-1 ring-white/15">
          <p className="text-sm">
            {perched === "balloon" ? "🎈 Đang bay trên khinh khí cầu…" : "🗼 Trên đài quan sát"}
            <span className="block text-[11px] text-white/60">
              {perched === "balloon"
                ? "Vuốt màn hình để ngắm thành phố · 1 phút rồi hạ cánh"
                : "Vuốt màn hình để ngắm thành phố · 1 phút rồi xuống"}
            </span>
          </p>
          {perched === "tower" && (
            <button type="button" onClick={comeDown} className="rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-black">
              ⬇️ Xuống
            </button>
          )}
        </div>
      )}
      {nearTent !== null && !away && !riding && (
        <button
          type="button"
          onClick={() => goSleep(nearTent)}
          className="absolute bottom-[10.5rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-violet-700 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          😴 Ngủ trong lều
        </button>
      )}
      {sleeping !== null && (
        <div className="pointer-events-auto absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-black/75 px-4 py-2.5 ring-1 ring-white/15">
          <p className="text-sm">
            💤 Đang ngủ trong lều…
            <span className="block text-[11px] text-white/60">Nằm đủ 5 phút là tỉnh táo hoàn toàn</span>
          </p>
          <button type="button" onClick={() => wakeUp()} className="rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-black">
            ☀️ Dậy
          </button>
        </div>
      )}
      {/* left of the run button: sit on the bench nearby, or stand up */}
      {(sitting || bench) && !away && (
        <button
          type="button"
          onClick={() => {
            if (sitting) {
              seat.current = null;
              setSitting(false);
            } else if (bench) {
              seat.current = bench;
              setSitting(true);
              // (counted: a sit; on a log by a campfire, and at night; by the sea)
              if (LOG_SEATS.includes(bench)) {
                count("logs");
                if (NIGHT.v > 0.5) once("logs-night");
              } else count("sit");
              if (bench.y < 0.1 && (bench.z < RING.z0 || bench.x > RING.x1)) count("sea");
            }
          }}
          className="absolute bottom-[7.25rem] right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)] rounded-full bg-sky-600 px-4 py-2.5 text-sm font-bold shadow-lg shadow-black/40 active:scale-95"
        >
          {sitting ? "🧍 Đứng dậy" : "🪑 Ngồi"}
        </button>
      )}
      {near && !talk && !away && (
        <div
          className={`absolute bottom-9 flex gap-2 ${
            onStreet && !riding
              ? "right-[calc(max(1.5rem,env(safe-area-inset-right))+146px)]"
              : "right-[calc(max(1.5rem,env(safe-area-inset-right))+88px)]"
          }`}
        >
          {/* at a building's door: go in (its own panel) */}
          {near.id === "race" && !riding && (
            <button
              type="button"
              onClick={rent}
              className="rounded-full bg-red-600 px-5 py-3 text-base font-bold shadow-lg shadow-black/40 active:scale-95"
            >
              🏍️ Thuê 1 chiếc Panigale V4S để chạy sân · {RENTAL.price} {BK}
            </button>
          )}
          {/* at a funfair stall: buy something (into the backpack) */}
          {near.id.startsWith("stall-") && (
            <button
              type="button"
              onClick={() => setInside(near.id as StallId)}
              className="rounded-full bg-pink-600 px-5 py-3 text-base font-bold shadow-lg shadow-black/40 active:scale-95"
            >
              🛒 Mua
            </button>
          )}
          {near.id in BUILDINGS && (
            <button
              type="button"
              onClick={() => {
                // (off one's own bike first: its petrol and km kept, for the pump, the wash, the garage to see)
                if (rideRef.current?.kind === "own") getOff();
                setInside(near.id as BuildingId);
                // (counted: the post office, the clubhouse, the arcade; every building with something inside)
                if (near.id === "post" || near.id === "club" || near.id === "arcade") count(near.id);
                if (near.id === "club" && town.people.length + 1 >= 5) once("club-full");
                if (addSeen("rod-city-inside", near.id) >= Object.keys(BUILDINGS).length - 1) once("all-buildings");
              }}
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
          online={new Set([...town.people.map((p) => p.id), ...(me ? [me] : [])])}
          close={() => setInside(null)}
          hungerOf={() => hungerRef.current.v}
          onEffect={eat}
          onQuest={(n, name) => say(`🎯 Nhiệm vụ "${name}" xong · +${n} ${BK}`)}
          garage={garage}
          setGarage={setGarage}
          onBag={(shop, item) => {
            say("🎒 Đã cất vào balo");
            // (the funfair's stalls: every snack bought, every stall in a day)
            if (shop.startsWith("stall-")) {
              if (addSeen("rod-city-stall-items", item) >= 8) once("stall-all");
              if (addSeen(`rod-city-stalls-${todayVN()}`, shop) >= 4) once("stall-day");
            }
          }}
          wakeOf={() => wakeRef.current.v}
          onSlept={() => {
            setInside(null);
            sleepOver();
          }}
          onRide={(b) => {
            setInside(null);
            rideOwn(b);
          }}
          onPhoto={takePhoto}
          onSing={sing}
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
          faces={faces}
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
