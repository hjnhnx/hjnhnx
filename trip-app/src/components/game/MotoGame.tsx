"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitSoloScore, type SoloResult } from "@/app/actions/games";
import { motoBank, motoBuy, motoCheckIn, motoRefuel, motoRevive, motoStartRun, motoUnlock, type WalletResult } from "@/app/actions/moto";
import { Button } from "@/components/ui";
import { holdMusic } from "@/lib/bg-music";
import { todayVN } from "@/lib/format";
import { drawBike, drawKimAnh, drawRider, drawVinh, headOf, wheelsOf } from "@/lib/moto-draw";
import { MOTO_SKILLS } from "@/lib/moto-skills";
import {
  BK,
  COIN,
  DAILY_GIFT,
  DOG_BIG,
  DOG_SMALL,
  emptyWallet,
  isLockedRide,
  LOCKED,
  FLIP_BK,
  HELD_JUMP,
  HELD_JUMP_BK,
  INSURE_COOLDOWN,
  MICHELIN_FLIP_BK,
  MICHELIN_FLIP_POINTS,
  BAD_FROM,
  BAD_TIME,
  DOUBLE_CHANCE,
  DRUNK_LAG,
  IC_MOTUL_TIME,
  ITEM_CHANCE,
  SOFT_JUMP,
  FLY_CHANCE,
  LENS_CHANCE,
  MAGNET_CHANCE,
  ORB_CHANCE,
  ORBS,
  parseWallet,
  FUEL_COST,
  FUEL_GAP,
  FUEL_TANK,
  PICKUP_TIME,
  RAIN_BK,
  RAIN_CHANCE,
  SHIELD_CHANCE,
  SHORT_PICKUP_TIME,
  PACT_BK,
  PACT_POINTS,
  reviveCost,
  unlockRide,
  REVIVE_SAFE,
  SHOP,
  SHOP_ITEMS,
  SLING_BK,
  SLING_MAX,
  SLING_MIN,
  type MotoWallet,
  type ShopItem,
} from "@/lib/moto-shop";
import { convoyReach, PLACE_EVERY, PROVINCES, XUYEN_VIET } from "@/lib/provinces";
import { MOTO_BIKES, MOTO_MODES, rankingUrl, SOLO_GAMES, type MotoBike } from "@/lib/solo-games";
import GuestNote from "./GuestNote";
import InviteButton from "./InviteButton";
import MotoShop from "./MotoShop";

/* --------------------------------- the world --------------------------------- */

// The world follows the screen (the game fills it): narrower on a phone held upright, so the
// ride looks bigger; the road low down, with the hint written on it.
let W = 480;
let H = 360;
let GROUND = 290; // the road's surface
const ROAD = 80; // the road's depth (lane marks, and the hint written on it)
/** `aspect`: the screen's height / width. */
function setWorld(aspect: number) {
  W = aspect > 1.2 ? 380 : 480;
  H = Math.max(260, Math.min(1000, W * aspect));
  // the road sits 50 px higher than it could: room under it for the thumbs, which then hide nothing
  // (less on a short, sideways screen, which needs the sky for jumps)
  const thumbs = Math.min(50, H * 0.1);
  GROUND = Math.round(Math.min(H - ROAD - 10, H * 0.78) - thumbs);
}
const BX_SOLO = 96;
/** Where obstacles come on: past the edge of the road in view, however far out it is zoomed. */
function spawnEdge(st: { zoomTo: number }) {
  return Math.max(W + AHEAD, W / st.zoomTo + 40);
}
let BX = BX_SOLO; // the ride's x (centre of its wheelbase): further along when leading a convoy
const SCALE = 0.95; // bike drawing scale
const RIDER_H = 68; // the ride's height with its rider, in drawing units
// up in the sky, from SKY_FROM points: a flock of birds or a little plane every so often, out of reach of a plain jump
// (a jump held high, a jump off a truck, the propeller can meet them: a crash like any other)
const SKY_FROM = 300;
const SKY_EVERY: [number, number] = [6.25, 10.4]; // s between them
const SKY_WARN = 1; // s of the (!) at the screen's edge before they fly in
const PLANE_SHARE = 0.3;
const BIRD_ALT: [number, number] = [215, 265];
const PLANE_ALT: [number, number] = [230, 280];
const BIRD_VX = 60; // their own speed towards the ride
const PLANE_VX = 150;
const DUCK_H = 40; // … lying flat on the tank (R15)
const CHIPS_ABOVE = 95; // the countdowns sit this far above the road: over the ride's head
const AHEAD = 260; // obstacles appear this far past the screen's edge (the GS's lamp, a magnifier, a Monster see them coming)

const GRAVITY = 2500; // px/s²
const JUMP = 800; // px/s
/** No tank on foot; pedalled or wheeled, the tank is the rider's strength, filled up with chicken drumsticks. */
const NO_FUEL = new Set<MotoBike>(["dibo"]);
const LEGS = new Set<MotoBike>(["bicycle", "wheelchair"]);
/** What keeps a ride going: petrol, or (by its own strength) chicken. */
const tankOf = (b: MotoBike) =>
  LEGS.has(b)
    ? {
        icon: "🍗",
        label: "Thể lực",
        out: "Hết thể lực! 🥵",
        full: "🍗 NO CĂNG!",
        buy: "🍗 Ăn đùi gà",
        need: "ăn đùi gà",
        color: "#f59e0b",
      }
    : {
        icon: "⛽",
        label: "Nhiên liệu",
        out: "Hết xăng! ⛽",
        full: "⛽ ĐẦY BÌNH!",
        buy: "⛽ Đổ đầy bình",
        need: "đổ xăng",
        color: "#22c55e",
      };
const OUT_OF = new Set([tankOf("bicycle").out, tankOf("r15").out]);
const FUEL_Y = 34; // a can's height over the road: caught riding along (or flying low)
// the slingshot: pulled back (only along the road), then the ride flies forward, fast, slowing to the road's speed at the end
const SLING_PULL = 0.9; // s pulling back
const SLING_BACK = 70; // px the ride is drawn back
const SLING_V = 2600; // px/s at full fling…
const SLING_EASE = 2500; // … slowing down over the last px
const SUN_SPIN = 10; // s for the sun to turn once round
const SUN_RAYS = [24, 13, 19, 11, 27, 15, 20, 12]; // the rays round it: how far each reaches past its edge
const HOLD_GRAVITY = 0.55; // while the finger stays down on the way up: a higher jump
const FLIP_TIME = 0.5; // s for a full backflip
const FLIP_LIFT = 300; // px/s up, starting the first flip of a jump
const SPEED_MIN = 320;
const SPEED_MAX = 680;
const SPEED_GAIN = 1.3; // px/s faster every second of day, once past FAST_FROM points: top speed ~277 s of day later
const FAST_FROM = 1000; // until then the speed stays as it starts
const PX_PER_POINT = 40; // distance points
// day and night go by the clock of the run (not the points: a flip or Kim Anh's punch doesn't jolt the sun)
const DAY_LENGTH = 80; // s of day…
const NIGHT_LENGTH = 40; // … then of night (no speeding up), and day again…
const NIGHT_SIGHT = 2 / 3; // … and at night only this much of the road ahead shows clearly
const NIGHT_DARK = 0.85; // how dark the night gets (1: pitch black past NIGHT_SIGHT)
// the cheap lamp (the shop's): on by itself as night falls and as fog comes down
const CHEAP_LAMP_NIGHT = 10; // s…
const CHEAP_LAMP_FOG = 5;
const CHEAP_LAMP_DARK = 0.25; // … the night only a quarter as dark (the GS's lamp: none), the fog gone
const FLIP_POINTS = 10;
const ROAR_BK = 10; // the Z1000's roar: each obstacle on screen, shattered
const STOMP_BK = 30; // the TFX coming down from its double jump onto one
const H48_HITS = 2; // crashes the Harley's steel frame takes
const TRACTOR_BK = 10;
const GS_NIGHT = 0.25; // the R 1250 GS, its lamp on at night: points for the road +25%
const BICYCLE_CARRY = 0.8; // carrying the bicycle through it all: 20% slower
const CL500_SPLASH_BK = 5; // each splash on the CL500's skill // each one the tractor ploughs through
const EXCITER_DOGS = 0.4; // of the Exciter's skill-made dogs, this many are big ones
const ROCK_FALL = 800; // half the falling rock's gravity: height = ROCK_FALL × (time left)²
const MUD_SLOW = 0.65; // speed in water or mud…
const MUD_JUMP = 0.72; // … and how high you can jump out of it
const STEP = 8; // how far below a top the wheels can still be and get up onto it (a truck, the bridge)
const CHASM_FROM = 1500; // points: cracks in the road from here
const BRIDGE_H = 66; // the rope bridge's deck over the road (a plain jump, even out of mud, gets up there)
const BRIDGE_IN = 220; // deck before the crack
const BRIDGE_OUT = 160; // … and after it
const CHASM_W = 2.3; // the crack, in s of road: too wide for any jump
const FLAT_SLOW = 0.6; // speed with a nail in the tyre
const QUIZ_EVERY = 1000; // Kim Anh shows up at every thousand points…
const QUIZ_TIME = 7; // … gives this long to answer (10 s with a Red Bull)…
const REDBULL_QUIZ_TIME = 10;
const QUIZ_PENALTY = 300; // … and knocks this much off a wrong answer (with the rider)
const KIM_IN = 0.45; // s for her to walk up
const KIM_OUT = 0.5; // s for her to walk off
const KIM_LUNGE = 0.15; // s for her to reach the ride
const FLY = 1.3; // s the rider spends in the air after the punch

// "Dẫn đoàn": the chosen ride leads; riders picked up on the way (like bá khí, rarer) join with a ride at random,
// each crash loses the last one, and the leader goes last
const RIDER_CHANCE = 0.12; // a rider over an obstacle (bá khí over ~21% in a convoy)
const RIDERS_2 = 0.2; // … sometimes two together…
const RIDERS_3 = 0.05; // … or three
const CONVOY_MAX = 8; // rides in a convoy, the leader too
const DROP_SAFE = 1.5; // s untouchable after losing one
const CONVOY_POINTS = 1.2; // points +20%…
const CONVOY_GS = 1.15; // … and 15% more again led by the R 1250 GS (built for the long road)
const CONVOY_BK = 0.4; // … bá khí 60% rarer…
// … and a province crossed every PLACE_EVERY (500) points, no Kim Anh: +50 bá khí each
const PLACE_BK = 50;
const CONVOY_ZOOM = 0.86;
const FOLLOW_FIRST = 32; // road between the leader and the pack behind…
const FOLLOW_STEP = 11; // … whose rides overlap, a little further back each
const FOLLOW_SCALE = 0.72; // … drawn a little smaller
type Track = { d: number; y: number; rot: number };
/** Where the leader was at road distance d (the last sample up to it), for those riding behind. */
function trackAt(trail: Track[], d: number): Track {
  for (let i = trail.length - 1; i >= 0; i--) if (trail[i].d <= d) return trail[i];
  return { d, y: 0, rot: 0 };
}
const BX_CONVOY = 128; // the leader further along, so the pack shows behind it
/** A convoy: its rides (the leader first), and those a rider picked up may bring. */
type Convoy = { bikes: MotoBike[]; pool: MotoBike[] };
/** A province's road sign going by. */
type Sign = { x: number; name: string; n: number };

const LENS_ZOOM = 0.8; // a magnifier shows 25% more road…
const MONSTER_FOG = 0.5; // … and the fog half as thick
const MONSTER_ZOOM = 0.85; // … a Monster 18% more, both together ~47%

type Phase = "pick" | "ready" | "playing" | "dead";
/** On the road, above an obstacle: bá khí, or a magnet / magnifier. `y`: height above the road. */
/** `v`: what a bá khí is worth (15, or 5 from the rain). */
type Pickup = { kind: "orb" | ItemKind | "rider" | "fuel"; x: number; y: number; t: number; got?: boolean; v?: number };
/** A dog by the roadside (Exciter): caught on the way past. */
type RoadDog = { x: number; big: boolean; t: number; got?: boolean };
type Gear = Record<ShopItem, boolean>;
const noGear = (): Gear => ({
  motul: false,
  insure: false,
  michelin: false,
  redbull: false,
  monster: false,
  lamp: false,
  sling: false,
  pact: false,
});
/** The items on the road (not bá khí): what they show, what they're called, how long they last, how often they come. */
const ITEMS = {
  magnet: { icon: "🧲", name: "NAM CHÂM", time: PICKUP_TIME, chance: MAGNET_CHANCE },
  lens: { icon: "🔍", name: "KÍNH LÚP", time: PICKUP_TIME, chance: LENS_CHANCE },
  guard: { icon: "🛡️", name: "KHIÊN", time: SHORT_PICKUP_TIME, chance: SHIELD_CHANCE },
  fly: { icon: "🚁", name: "CHONG CHÓNG TRE", time: PICKUP_TIME, chance: FLY_CHANCE },
  rain: { icon: "🌧️", name: "MƯA BÁ KHÍ", time: SHORT_PICKUP_TIME, chance: RAIN_CHANCE },
  double: { icon: "x2", name: "NHÂN ĐÔI", time: SHORT_PICKUP_TIME, chance: DOUBLE_CHANCE },
  // the bad ones (`bad`): avoided by jumping round them, knocked away by a shield, each one undone by one of the shop's items
  drunk: { icon: "🍺", name: "SAY XỈN", time: BAD_TIME, chance: ITEM_CHANCE, bad: true },
  ic: { icon: "🔧", name: "HỎNG IC", time: BAD_TIME, chance: ITEM_CHANCE, bad: true },
  soft: { icon: "🎈", name: "LỐP NON", time: BAD_TIME, chance: ITEM_CHANCE, bad: true },
  fine: { icon: "🚓", name: "PHẠT NGUỘI", time: BAD_TIME, chance: ITEM_CHANCE, bad: true },
} as const;
type ItemKind = keyof typeof ITEMS;
const isBad = (k: ItemKind) => "bad" in ITEMS[k];
const PICK_TIME = 6; // s to choose Kim Anh's present
const GIFT_BK = 100; // … bá khí instead of an item
const RESUME_TIME = 3; // s of countdown before a paused run goes on
const ITEM_KINDS = Object.keys(ITEMS) as ItemKind[];
/** The good ones only: Kim Anh's present, Vinh's amends, the CL500's refresh. */
const GOOD_KINDS = ITEM_KINDS.filter((k) => !isBad(k));
const BAD_KINDS = ITEM_KINDS.filter(isBad);
type Buffs = { earn: number; insure: number; safe: number; place: number; glow: number } & Record<ItemKind, number>;
const NO_BUFFS: Buffs = {
  glow: 0,
  earn: 0,
  insure: -1,
  safe: 0,
  place: 0,
  ...(Object.fromEntries(ITEM_KINDS.map((k) => [k, 0])) as Record<ItemKind, number>),
};
// the bamboo propeller: up high, and lower while the finger is down (for the bá khí over the obstacles)
/** An item caught (or given by Kim Anh): on at once, for its full time. */
function grant(st: Record<ItemKind, number> & { flipping: boolean }, k: ItemKind) {
  st[k] = ITEMS[k].time; // (another one starts it afresh: it doesn't add up)
  if (k === "fly") st.flipping = false;
}
const FLY_HIGH = 170;
const FLY_LOW = 45;
const FLY_SPEED = 380; // px/s up or down
type ObstacleKind =
  | "cone"
  | "cones"
  | "barrier"
  | "tyres"
  | "pothole"
  | "nails"
  | "water"
  | "gate"
  | "truck"
  | "dog"
  | "buffalo"
  | "rock"
  | "chasm"
  | "bird"
  | "plane";
type Obstacle = {
  kind: ObstacleKind;
  x: number;
  w: number;
  h: number;
  /** gate: the bar's underside, above the road; chasm: the bridge's deck */
  top?: number;
  /** chasm: where the crack starts and ends, from x (the bridge spans the whole w) */
  gap?: [number, number];
  /** birds, planes: how high above the road (their underside) */
  alt?: number;
  /** animals: their own speed towards the ride */
  vx?: number;
  /** rock: seconds before it hits the road */
  fall?: number;
  /** water: mud instead */
  mud?: boolean;
  /** animation clock */
  t?: number;
  /** nails / water already met */
  hit?: boolean;
  /** no longer dangerous (a shield took it) */
  safe?: boolean;
  /** smashed or cleared away */
  gone?: boolean;
  /** an animal running off */
  flee?: boolean;
};
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string };
type Popup = { text: string; x: number; y: number; life: number; color?: string };
type Wave = { x: number; y: number; r: number; life: number; color: string };
/**
 * Kim Anh's question (one right answer): a quick sum, the colour of a word's ink, or which cup the key is under after she
 * shuffles them; or Vinh's question (no right answer: every one ends in a punch).
 */
type Quiz = {
  who: "kim" | "vinh";
  kind?: "math" | "color" | "cups";
  text: string;
  answer?: number | string;
  choices: (number | string)[];
  /** color: the ink */
  color?: string;
  /** cups: the swaps, slot with slot, in order… */
  swaps?: [number, number][];
  /** … each this long (s) */
  swap?: number;
  /** what was right, when it wasn't picked */
  reveal?: string;
};
const VINH_ASKS: Quiz = { who: "vinh", text: "Sao lại gặp Kim Anh?", choices: ["Vô tình", "Rủ đi chơi"] };
/** Vinh's comeback to each answer (and to none). */
const VINH_REPLY: Record<string, string> = { "Vô tình": "VÔ TÌNH À? 😤", "Rủ đi chơi": "RỦ ĐI CHƠI?! 😡", "": "IM LẶNG À? 😤" };
/** Kim Anh's visit: walking up, asking, punching, walking off. The world waits for her. */
type Kim = {
  /** Kim Anh asks a sum; Vinh (for a walker) asks why, knocks every point away, then hands over a random ride. */
  who: "kim" | "vinh";
  stage: "in" | "ask" | "pick" | "gift" | "punch" | "out";
  t: number;
  x: number;
  quiz?: Quiz;
  left: number;
  hit: boolean;
  /** Vinh's present */
  prize?: MotoBike;
};
const WALK_PACE = 1.8; // on foot, ×the world's speed (which stays put until Kim Anh)
const WALK_SPRINT = 3.7; // … while sprinting (its points ×1.5 too)
const GIFT_TIME = 1.2; // s showing off the new ride before Vinh walks off
/** Any ride but walking, at random. */
const randomRide = (): MotoBike => {
  const rides = (Object.keys(MOTO_BIKES) as MotoBike[]).filter((b) => b !== "dibo");
  return rides[Math.floor(Math.random() * rides.length)];
};

/** Kim Anh's question: a sum, a colour or the cups, at random (easier on a Red Bull: 3 colours, the cups slower). */
function makeQuiz(redbull = false): Quiz {
  const r = Math.random();
  return r < 1 / 3 ? makeSum() : r < 2 / 3 ? makeColor(redbull ? 3 : 4) : makeCups(redbull ? CUP_SWAP / REDBULL_CUPS : CUP_SWAP);
}

const COLORS = [
  { name: "ĐỎ", hex: "#ef4444" },
  { name: "XANH LÁ", hex: "#22c55e" },
  { name: "XANH DƯƠNG", hex: "#3b82f6" },
  { name: "VÀNG", hex: "#eab308" },
  { name: "TÍM", hex: "#a855f7" },
  { name: "CAM", hex: "#f97316" },
  { name: "HỒNG", hex: "#ec4899" },
];
const shuffled = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

/** A colour's name, written in another colour's ink: which ink? (as in Chuyền lốp) */
function makeColor(n = 4): Quiz {
  const [word, ink, ...rest] = shuffled(COLORS);
  const choices = shuffled([ink, word, ...rest.slice(0, n - 2)]).map((c) => c.name);
  return { who: "kim", kind: "color", text: word.name, color: ink.hex, answer: ink.name, choices, reveal: `màu ${ink.name}` };
}

/** Kim Anh's key under one of the cups, the cups shuffled: which one? */
const CUPS = 5;
const CUP_LIFT = 1.4; // s the key shows under its cup…
const CUP_DROP = 0.4; // … the cup coming down over it…
const CUP_SWAP = 0.45; // … each swap (not too fast)…
const CUP_SWAPS = 7; // … this many
const REDBULL_CUPS = 0.7; // (70% as fast on a Red Bull)
/** When the cups stop, and the time to answer starts. */
const cupShow = (q: Quiz) => CUP_LIFT + CUP_DROP + (q.swap ?? CUP_SWAP) * CUP_SWAPS;
function makeCups(swap = CUP_SWAP): Quiz {
  const key = Math.floor(Math.random() * CUPS);
  const swaps: [number, number][] = [];
  for (let i = 0; i < CUP_SWAPS; i++) {
    const a = Math.floor(Math.random() * CUPS);
    const b = (a + 1 + Math.floor(Math.random() * (CUPS - 1))) % CUPS;
    swaps.push([a, b]);
  }
  // which cup ends where (slot → cup), for keys 1–5 and the answer's place
  const slots = Array.from({ length: CUPS }, (_, i) => i);
  for (const [a, b] of swaps) [slots[a], slots[b]] = [slots[b], slots[a]];
  return {
    who: "kim",
    kind: "cups",
    text: "Chìa khoá ở cốc nào?",
    answer: key,
    choices: slots,
    swaps,
    swap,
    reveal: `ở cốc số ${slots.indexOf(key) + 1}`,
  };
}

/** A quick sum with two-digit numbers, and four answers to pick from. */
function makeSum(): Quiz {
  const a = 10 + Math.floor(Math.random() * 90);
  const b = 10 + Math.floor(Math.random() * 90);
  const plus = Math.random() < 0.5;
  const [x, y] = plus ? [a, b] : [Math.max(a, b), Math.min(a, b)];
  const answer = plus ? x + y : x - y;
  const wrong = new Set<number>();
  for (const d of [10, -10, 1, -1, 2, -2, 11, -9, 9, -11]) {
    if (wrong.size === 3) break;
    if (Math.random() < 0.6 && answer + d >= 0) wrong.add(answer + d);
  }
  for (let d = 3; wrong.size < 3; d++) wrong.add(answer + d);
  const choices = [answer, ...wrong].sort(() => Math.random() - 0.5);
  return { who: "kim", kind: "math", text: `${x} ${plus ? "+" : "−"} ${y}`, answer, choices, reveal: `= ${answer}` };
}

/** What a tractor can smash, or a shield break. */
const SMASHABLE = new Set<ObstacleKind>(["cone", "cones", "barrier", "tyres", "rock", "dog", "buffalo"]);
const CRASH: Partial<Record<ObstacleKind, string>> = {
  truck: "Đâm xe tải! 🚛",
  dog: "Tông phải chó! 🐕",
  buffalo: "Húc phải trâu! 🐃",
  rock: "Đá rơi trúng! 🪨",
  gate: "Đập barie! 🚧",
  pothole: "Sập ổ gà! 🕳️",
  chasm: "Rơi xuống vực nứt! 🕳️",
  bird: "Đâm phải chim! 🐦",
  plane: "Đâm máy bay! ✈️",
};
const DEBRIS: Record<ObstacleKind, string[]> = {
  cone: ["#f97316", "#f8fafc"],
  cones: ["#f97316", "#f8fafc"],
  barrier: ["#dc2626", "#e5e7eb"],
  tyres: ["#27272a", "#facc15", "#f8fafc"],
  pothole: ["#57534e", "#a8a29e"],
  nails: ["#a1a1aa", "#e4e4e7"],
  water: ["#38bdf8", "#e0f2fe"],
  gate: ["#dc2626", "#f8fafc"],
  truck: ["#f1f5f9", "#2563eb", "#f97316"],
  dog: ["#d97706"],
  buffalo: ["#52525b"],
  rock: ["#a8a29e", "#e7e5e4", "#78716c"],
  chasm: ["#a16207", "#78716c"],
  bird: ["#1f2937", "#f8fafc"],
  plane: ["#f8fafc", "#ef4444", "#94a3b8"],
};

/** Whole days (rounded up) until then. */
const daysLeft = (until: number) => Math.max(1, Math.ceil((until - Date.now()) / 86_400_000));

/** My best on a bike, on this phone. */
const localBestKey = (b: string) => `moto-best-${b}`;
const BOARDS = Object.keys(SOLO_GAMES.moto.variants!); // every bike, and "doan"
const LOCAL_BIKE = "moto-bike";
const LOCAL_WALLET = "moto-wallet"; // a guest's bá khí and items
/**
 * Everything was wiped once (2026-12-11: records set through holes found while testing, bá khí, unlocked rides): this phone's
 * own records and a guest's wallet go too, once. Bump it to wipe them again.
 */
const LOCAL_RESET = "moto-reset";
const RESET_VERSION = "2026-12-11";
function wipeOldLocal() {
  if (localStorage.getItem(LOCAL_RESET) === RESET_VERSION) return;
  for (const k of Object.keys(localStorage)) if (k.startsWith("moto-best-")) localStorage.removeItem(k);
  localStorage.removeItem(LOCAL_WALLET);
  localStorage.setItem(LOCAL_RESET, RESET_VERSION);
}
const LOCAL_GEAR = "moto-gear"; // the items chosen for the next runs

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/* ------------------------------ Song đấu (a duel) ------------------------------ */
// Two phones ride the same road: every obstacle (and the sky's birds) is drawn from its own random stream, made from
// the duel's seed and its number, and placed by distance (not time), with the speed a function of distance: whatever
// one rider does (a jump, mud, a flip) the other's road stays the same.

/** What the duel room gives the game (Song đấu Bốc Đầu). */
export type Duel = {
  seed: number;
  bike: MotoBike;
  /** Date.now() of the go (the countdown before it is the room's). */
  startAt: number;
  oppName: string;
  giftEvery: number;
  send: (type: "pos" | "down" | "gift", data?: unknown) => Promise<{ ok?: boolean; error?: string; effect?: string }>;
  on: <T>(ev: string, fn: (data: T) => void) => () => void;
};
type Ghost = { d: number; y: number; rot: number; pts: number; at: number };
type DuelRun = { seed: number; nextWorld: number; lastEnd: number; n: number; skyAt: number; skyN: number };
/** A small seeded random (mulberry32): the same numbers on both phones. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The road's random: Math.random alone, or (a duel) the stream of the obstacle being made. */
let wr: () => number = Math.random;
const wrand = (a: number, b: number) => a + wr() * (b - a);
const GHOST_W = 140; // the other rider's picture (drawing units)…
const GHOST_H = 130;
const GHOST_ALPHA = 0.12; // … laid on this faint
/** A duel's speed at a distance (px): as fast as alone at about the same distance, the same for both. */
const duelSpeed = (d: number) => Math.min(SPEED_MAX, SPEED_MIN + Math.max(0, d / PX_PER_POINT - FAST_FROM) * 0.09);
const GIFT_NAMES: Record<string, string> = {
  drunk: "🍺 SAY XỈN",
  ic: "🔧 HỎNG IC",
  soft: "🎈 LỐP NON",
  fog: "🌫️ SƯƠNG MÙ",
};
const buzz = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* not supported */
  }
};
/** `mult`: Motul's +10%. */
const pointsOf = (st: { dist: number; bonus: number; mult?: number }) =>
  Math.max(0, Math.floor((st.dist / PX_PER_POINT + st.bonus) * (st.mult ?? 1)));
/** How high a falling rock still is. */
const rockAlt = (o: Obstacle) => o.alt ?? (o.fall ? ROCK_FALL * o.fall * o.fall : 0);

type World = { particles: Particle[]; popups: Popup[] };
function burst(st: World, x: number, y: number, colors: string[], n = 14, power = 1) {
  for (let i = 0; i < n; i++) {
    st.particles.push({
      x,
      y,
      vx: rand(-200, 260) * power,
      vy: rand(-340, -60) * power,
      life: 0.7,
      max: 0.7,
      size: rand(2, 5),
      color: colors[i % colors.length],
    });
  }
}
/** Out of the way: animals run off, the rest is smashed to bits. */
function scatter(st: World, o: Obstacle) {
  if (o.kind === "dog" || o.kind === "buffalo") {
    o.flee = true;
    return;
  }
  o.gone = true;
  burst(st, o.x + o.w / 2, GROUND - rockAlt(o) - Math.max(o.h, 8) / 2, DEBRIS[o.kind]);
}

/** Gone in pieces, and bá khí for it. */
function breakFor(st: World & { earn: number }, o: Obstacle, bk: number) {
  o.gone = true;
  burst(st, o.x + o.w / 2, GROUND - rockAlt(o) - Math.max(o.h, 8) / 2, DEBRIS[o.kind]);
  st.earn += bk;
  st.popups.push({ text: `+${bk} 💠`, x: o.x + o.w / 2, y: GROUND - Math.max(o.h, 20) - 30, life: 0.9, color: "#c4b5fd" });
}

/** The tops under the ride's wheels it can stand on: a truck's box and cab, a bridge's deck (x from, x to, height). */
function tops(o: Obstacle): [number, number, number][] {
  if (o.gone) return [];
  if (o.kind === "truck")
    return [
      [o.x, o.x + o.w - 34, o.h],
      [o.x + o.w - 34, o.x + o.w, 80],
    ];
  if (o.kind === "chasm") return [[o.x, o.x + o.w, o.top ?? BRIDGE_H]];
  return [];
}
const UNDER = 24; // the ride's wheels, either side of BX

/** What the ride stands on: the road, or a top it's on or above (one it's coming up through doesn't count yet). */
function floorOf(st: { obstacles: Obstacle[]; y: number; vy: number }): number {
  let f = 0;
  for (const o of st.obstacles)
    for (const [a, b, h] of tops(o))
      if (a < BX + UNDER && b > BX - UNDER && st.y >= h - STEP && (st.vy <= 0 || st.y >= h)) f = Math.max(f, h);
  return f;
}

/** A crack in the road right under the ride. */
const overCrack = (st: { obstacles: Obstacle[] }) =>
  st.obstacles.some((o) => o.kind === "chasm" && o.gap && !o.gone && BX > o.x + o.gap[0] + 10 && BX < o.x + o.gap[1] - 10);

/** The land behind the road, in turn, each for SCENE px of road. */
const SCENES = ["mountains", "forest", "city", "sea"] as const;
const SCENE = 9000;
/** Who shouts what from the city, the sea and the forest (nobody up in the mountains). */
const SHOUTS: Partial<Record<(typeof SCENES)[number], { name: string; text: string; color: string }>> = {
  city: { name: "Hùng Bùi", text: "Đi tour thôiiiii!", color: "#fbbf24" },
  sea: { name: "Tuấn Nguyễn", text: "Biển ơiiiiii!", color: "#38bdf8" },
  forest: { name: "hjnhnx", text: "Ở nhà ăn vịt quay thì không chịu!", color: "#86efac" },
};
/** The same number in, the same "random" 0…1 out: the scenery is drawn from it frame after frame. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------------------------------- sounds ---------------------------------- */

function useSfx() {
  const ctx = useRef<AudioContext | null>(null);
  const engine = useRef<{ osc: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null>(null);
  const audio = useCallback(() => {
    ctx.current ??= new AudioContext();
    if (ctx.current.state === "suspended") ctx.current.resume();
    return ctx.current;
  }, []);
  const tone = useCallback(
    (from: number, to: number, ms: number, vol: number, type: OscillatorType = "sine", delay = 0) => {
      try {
        const c = audio();
        const t = c.currentTime + delay;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + ms / 1000);
      } catch {
        /* no audio */
      }
    },
    [audio],
  );
  return useMemo(
    () => ({
      /** The engine's hum, its pitch following the speed (0…1). */
      engine(level: number | null) {
        try {
          const c = audio();
          if (level == null) {
            engine.current?.gain.gain.setTargetAtTime(0, c.currentTime, 0.05);
            const e = engine.current;
            engine.current = null;
            if (e) setTimeout(() => (e.osc.stop(), e.osc2.stop()), 300);
            return;
          }
          if (!engine.current) {
            const osc = c.createOscillator();
            const osc2 = c.createOscillator();
            const filter = c.createBiquadFilter();
            const gain = c.createGain();
            osc.type = "sawtooth";
            osc2.type = "square";
            filter.type = "lowpass";
            filter.frequency.value = 500;
            gain.gain.value = 0;
            osc.connect(filter);
            osc2.connect(filter);
            filter.connect(gain).connect(c.destination);
            osc.start();
            osc2.start();
            engine.current = { osc, osc2, gain };
          }
          const f = 55 + level * 70;
          engine.current.osc.frequency.setTargetAtTime(f, c.currentTime, 0.08);
          engine.current.osc2.frequency.setTargetAtTime(f * 0.5, c.currentTime, 0.08);
          engine.current.gain.gain.setTargetAtTime(0.035, c.currentTime, 0.1);
        } catch {
          /* no audio */
        }
      },
      jump: () => tone(140, 320, 180, 0.12, "sawtooth"),
      flip: () => tone(500, 900, 120, 0.05, "triangle"),
      trick: () => {
        tone(880, 880, 80, 0.07);
        tone(1175, 1175, 80, 0.07, "sine", 0.08);
        tone(1568, 1568, 160, 0.07, "sine", 0.16);
      },
      crash: () => {
        tone(180, 40, 450, 0.45);
        tone(1200, 80, 300, 0.1, "square");
      },
      /** Each ride's skill has its own sound. */
      skill(bike: MotoBike) {
        switch (bike) {
          case "r15":
            tone(300, 1400, 280, 0.08, "sawtooth");
            break;
          case "mt15":
            tone(110, 300, 450, 0.12, "sawtooth");
            tone(220, 600, 450, 0.04, "square");
            break;
          case "tfx":
            tone(400, 900, 110, 0.08, "triangle");
            tone(500, 1100, 110, 0.08, "triangle", 0.1);
            break;
          case "z1000":
            tone(140, 50, 800, 0.3, "sawtooth");
            tone(90, 40, 800, 0.15, "square");
            break;
          case "xr190l":
            tone(150, 900, 300, 0.12);
            tone(900, 1500, 120, 0.05, "triangle", 0.25);
            break;
          case "cl500":
            tone(1800, 200, 220, 0.05, "square");
            tone(400, 120, 300, 0.1);
            break;
          case "rebel300":
            tone(700, 120, 900, 0.1);
            break;
          case "h48":
            tone(900, 880, 250, 0.07, "square");
            tone(1350, 1300, 400, 0.05, "triangle", 0.05);
            break;
          case "gs1250":
            tone(1200, 1200, 150, 0.06);
            tone(1800, 1800, 300, 0.06, "sine", 0.12);
            break;
          case "bicycle":
            tone(2100, 2050, 120, 0.07);
            tone(2100, 2050, 160, 0.07, "sine", 0.18);
            break;
          case "tractor":
            tone(196, 190, 350, 0.12, "square");
            tone(247, 240, 350, 0.08, "square");
            break;
          case "exciter":
            tone(260, 520, 300, 0.1, "sawtooth");
            tone(1400, 1100, 160, 0.04, "square", 0.2);
            break;
          case "wheelchair":
            [660, 880, 1100, 1320].forEach((f, i) => tone(f, f, 140, 0.06, "sine", i * 0.08));
            break;
        }
      },
      ready: () => tone(1000, 1500, 90, 0.05, "triangle"),
      clang: () => {
        tone(1100, 1000, 300, 0.12, "square");
        tone(700, 650, 400, 0.08, "triangle");
      },
      smash: () => tone(320, 60, 200, 0.16, "square"),
      hiss: () => tone(3000, 2500, 400, 0.03, "sawtooth"),
      splash: () => tone(1500, 300, 160, 0.03, "square"),
      thud: () => tone(120, 40, 220, 0.25),
      coin: () => {
        tone(1320, 1320, 70, 0.06, "triangle");
        tone(1760, 1760, 140, 0.06, "triangle", 0.07);
      },
      item: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 110, 0.06, "triangle", i * 0.06)),
      yelp: () => tone(900, 1500, 130, 0.05, "square"),
    }),
    [audio, tone],
  );
}

/* ------------------------------- bike previews ------------------------------- */

/**
 * Kim Anh's cups: the key shows under one, the cup comes down, the cups swap places (by the game's clock, so a pause stops
 * them too), then one is picked.
 */
function CupShuffle({ quiz, clock, onPick }: { quiz: Quiz; clock: () => number; onPick: (cup: number) => void }) {
  const cups = useRef<(HTMLButtonElement | null)[]>([]);
  const key = useRef<HTMLSpanElement | null>(null);
  const hint = useRef<HTMLParagraphElement | null>(null);
  const STEP = 54; // px between places
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const t = clock();
      const swaps = quiz.swaps ?? [];
      const slot = Array.from({ length: CUPS }, (_, i) => i); // cup → its place
      const lift = Array<number>(CUPS).fill(0);
      const x = Array<number>(CUPS).fill(0);
      const keyCup = Number(quiz.answer);
      const SWAP = quiz.swap ?? CUP_SWAP;
      if (t < CUP_LIFT) lift[keyCup] = 1;
      else if (t < CUP_LIFT + CUP_DROP) lift[keyCup] = 1 - (t - CUP_LIFT) / CUP_DROP;
      const into = Math.max(0, t - CUP_LIFT - CUP_DROP);
      const done = Math.min(swaps.length, Math.floor(into / SWAP));
      const at = (place: number) => slot.indexOf(place);
      for (let i = 0; i < done; i++) {
        const [a, b] = swaps[i];
        const ca = at(a);
        const cb = at(b);
        slot[ca] = b;
        slot[cb] = a;
      }
      for (let c = 0; c < CUPS; c++) x[c] = slot[c] * STEP;
      const arc = Array<number>(CUPS).fill(0);
      if (done < swaps.length && into > 0) {
        const f = (into - done * SWAP) / SWAP;
        const e = f * f * (3 - 2 * f); // eased
        const [a, b] = swaps[done];
        const ca = at(a);
        const cb = at(b);
        x[ca] = (a + (b - a) * e) * STEP;
        x[cb] = (b + (a - b) * e) * STEP;
        arc[ca] = -Math.sin(Math.PI * f) * 14;
        arc[cb] = Math.sin(Math.PI * f) * 6;
      }
      cups.current.forEach((el, c) => {
        if (el) el.style.transform = `translate(${x[c]}px, ${arc[c] - lift[c] * 34}px)`;
      });
      if (key.current) {
        key.current.style.transform = `translateX(${keyCup * STEP}px)`;
        key.current.style.opacity = t < CUP_LIFT + CUP_DROP ? "1" : "0";
      }
      if (hint.current) hint.current.textContent = t < CUP_LIFT ? "Nhìn kỹ chìa khoá…" : t < cupShow(quiz) ? "Đang trộn…" : "Chọn một cốc!";
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [quiz, clock]);
  return (
    <div className="space-y-2">
      <p ref={hint} className="text-sm font-semibold text-ink/85" />
      <div className="relative mx-auto h-24" style={{ width: STEP * (CUPS - 1) + 44 }}>
        <span ref={key} className="absolute bottom-1 left-[6px] text-2xl transition-opacity">
          🔑
        </span>
        {Array.from({ length: CUPS }, (_, c) => (
          <button
            key={c}
            ref={(el) => {
              cups.current[c] = el;
            }}
            type="button"
            aria-label={`Cốc ${c + 1}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              if (clock() >= cupShow(quiz)) onPick(c);
            }}
            className="absolute bottom-0 left-0 h-14 w-11 bg-gradient-to-b from-rose-400 to-rose-700 shadow-lg active:brightness-125"
            style={{ clipPath: "polygon(18% 0, 82% 0, 100% 100%, 0 100%)", borderRadius: "6px 6px 2px 2px" }}
          />
        ))}
      </div>
    </div>
  );
}

function BikePreview({ bike }: { bike: MotoBike }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    // room for the tallest rider (≈ 77 units up) and the longest ride (≈ 80 wide)
    c.width = 96 * dpr;
    c.height = 84 * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 96, 84);
    ctx.translate(49, 80);
    ctx.scale(0.92, 0.92);
    drawBike(ctx, bike, 0.3);
  }, [bike]);
  return <canvas ref={ref} className="h-[84px] w-24 max-w-full" />;
}

/* ---------------------------------- wallet ---------------------------------- */

/**
 * Bá khí and shop items: on the phone for a guest, in the account otherwise. Every change shows at
 * once; for an account the server then confirms (one call at a time, in order) and has the last word.
 */
function useWallet(guest: boolean, initial: MotoWallet | null) {
  const [wallet, setWallet] = useState<MotoWallet>(initial ?? emptyWallet());
  const [note, setNote] = useState("");
  const ref = useRef(wallet);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const pacted = useRef(true); // the last run was under the pact (as far as the server may know): the next one tells it
  const put = useCallback(
    (w: MotoWallet) => {
      ref.current = w;
      setWallet(w);
      if (guest) localStorage.setItem(LOCAL_WALLET, JSON.stringify(w));
    },
    [guest],
  );
  useEffect(() => {
    if (!guest) return;
    wipeOldLocal();
    // a guest can't own the Exciter (it needs an account)
    const w = { ...parseWallet(localStorage.getItem(LOCAL_WALLET)), exciter: false };
    setTimeout(() => put(w), 0);
  }, [guest, put]);

  /** `local` gives the new wallet (or null: not allowed); `remote` makes the same change on the server. */
  const change = useCallback(
    (local: (w: MotoWallet) => MotoWallet | null, remote: () => Promise<WalletResult>) => {
      const next = local(ref.current);
      if (!next) return false;
      put(next);
      if (!guest) {
        pending.current++;
        chain.current = chain.current
          .then(remote)
          .then((r) => {
            if ("error" in r) setNote(r.error);
            // the server's word, once nothing newer is on its way
            if (pending.current === 1 && !("error" in r)) put(r);
          })
          .catch(() => setNote("Mất mạng: bá khí chưa lưu được"))
          .finally(() => pending.current--);
      }
      return true;
    },
    [guest, put],
  );
  const add = (w: MotoWallet, coins: number, items?: Partial<Record<ShopItem, number>>): MotoWallet => ({
    ...w,
    coins: w.coins + coins,
    items: Object.fromEntries(SHOP_ITEMS.map((it) => [it, w.items[it] + (items?.[it] ?? 0)])) as MotoWallet["items"],
  });
  return {
    wallet,
    ref,
    note,
    bank: (earned: number, ms: number) =>
      earned > 0 &&
      change(
        (w) => add(w, earned),
        () => motoBank(earned, ms),
      ),
    buy: (it: ShopItem) =>
      change(
        (w) => (w.coins >= SHOP[it].price ? add(w, -SHOP[it].price, { [it]: 1 }) : null),
        () => motoBuy(it),
      ),
    /** A new run: items used up, and (after a run with revives) their price back to the first one. */
    start: (its: ShopItem[], revived: boolean) => {
      const was = pacted.current;
      pacted.current = its.includes("pact");
      return (
        (its.length > 0 || revived || was) &&
        change(
          (w) => add(w, 0, Object.fromEntries(its.map((it) => [it, -1]))),
          () => motoStartRun(its),
        )
      );
    },
    checkIn: () => change((w) => (w.day === todayVN() ? null : { ...add(w, DAILY_GIFT), day: todayVN() }), motoCheckIn),
    /** `n`: revives already bought in this run. */
    revive: (n: number, pact: boolean) => change((w) => (w.coins >= reviveCost(n, pact) ? add(w, -reviveCost(n, pact)) : null), motoRevive),
    /** Out of fuel: the tank bought full. */
    refuel: () => change((w) => (w.coins >= FUEL_COST ? add(w, -FUEL_COST) : null), motoRefuel),
    /** A ride bought with bá khí (the Exciter needs an account). */
    unlock: (ride: MotoBike) =>
      isLockedRide(ride) &&
      !(guest && LOCKED[ride].login) &&
      change(
        (w) => (w.coins >= LOCKED[ride].cost && !w[ride] ? unlockRide(w, ride) : null),
        () => motoUnlock(ride),
      ),
  };
}

/* ----------------------------------- game ----------------------------------- */

/**
 * "Bốc Đầu": an endless ride. Tap to jump (hold for higher), tap again in the air for a backflip
 * (+10 if you land it straight, a crash if you don't). Each ride has its own skill on a cooldown;
 * the road gets harder the further you go (nails, water, a toll gate, animals, trucks, rocks, fog).
 */
/** `guest`: not logged in: records and bá khí stay on this phone, nothing is sent. */
export default function MotoGame({
  initialBests,
  guest = false,
  initialWallet = null,
  duel,
}: {
  initialBests: Record<string, number>;
  guest?: boolean;
  initialWallet?: MotoWallet | null;
  /** Song đấu: the road, the ride and the other rider come from the room (no bá khí, revives, shop or pause). */
  duel?: Duel;
}) {
  const duelRef = useRef(duel);
  useEffect(() => {
    duelRef.current = duel;
  });
  const ghostRef = useRef<Ghost | null>(null);
  const giftReady = useRef(0); // Date.now() the gift button is back
  const [giftLeft, setGiftLeft] = useState(0);
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skillRef = useRef<HTMLButtonElement | null>(null);
  const quizBar = useRef<HTMLDivElement | null>(null);
  const chipsRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<Phase>("pick");
  const [bike, setBike] = useState<MotoBike>("r15"); // picked: the board the run counts for
  const [riding, setRiding] = useState<MotoBike>("r15"); // ridden now (a walker gets a ride on the way)
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<SoloResult | null>(null);
  const [picking, setPicking] = useState(false); // choosing Kim Anh's present
  const [pauseUi, setPauseUi] = useState<"off" | "paused" | number>("off"); // paused, or the seconds before it goes on
  const [saving, setSaving] = useState(false);
  const [bests, setBests] = useState<Record<string, number>>(initialBests); // my record per bike
  const bestsRef = useRef(bests);
  useEffect(() => {
    bestsRef.current = bests;
  });
  const [tricks, setTricks] = useState(0);
  const [cdLeft, setCdLeft] = useState(0); // whole seconds before the skill is back
  const [skillOn, setSkillOn] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null); // Kim Anh's question on screen
  const [buffs, setBuffs] = useState<Buffs>(NO_BUFFS);
  const [gearOn, setGearOn] = useState<ShopItem[]>([]); // the items chosen for the next runs
  const [runGear, setRunGear] = useState<ShopItem[]>([]); // … used in this one
  const pactRun = runGear.includes("pact"); // under the devil's pact: revives dearer
  const [team, setTeam] = useState<MotoBike[] | null>(null); // leading a convoy: its rides
  const [dry, setDry] = useState(false); // the run ended out of fuel: the tank, not a revive, is what's for sale
  const fuelBar = useRef<HTMLDivElement | null>(null);
  const [revives, setRevives] = useState(0); // bought in this run: each next one costs 20% more
  // revived since the last run started: the server's count then needs resetting (true at first: a past visit may have left one)
  const revivedRef = useRef(true);
  const gearRef = useRef(gearOn);
  const sfx = useSfx();
  const purse = useWallet(guest, initialWallet);
  const { wallet } = purse;
  const purseRef = useRef(purse);
  useEffect(() => {
    purseRef.current = purse;
    gearRef.current = gearOn;
  });

  const s = useRef({
    phase: "pick" as Phase,
    bike: "r15" as MotoBike, // ridden now
    pick: "r15" as MotoBike, // picked
    board: "r15" as string, // the records and ranking the run counts for: the bike, or "doan"
    convoy: null as Convoy | null, // leading a convoy
    place: 0, // provinces crossed
    nextPlace: PLACE_EVERY,
    signs: [] as Sign[],
    firstRider: true, // a convoy's first obstacle always has a rider over it
    duel: null as DuelRun | null, // Song đấu: where the road's next obstacle and birds go
    paused: false, // the world stands still…
    resume: 0, // … or s left of the countdown back into the run
    trail: [] as Track[], // where the leader was (its road, height, tilt): the convoy behind rides the same line
    y: 0, // height above the road
    vy: 0,
    rot: 0, // nose up = positive
    flipping: false,
    flips: 0, // done in this jump
    holding: false,
    wheelie: 0, // s left of the landing wheelie
    spin: 0,
    speed: SPEED_MIN,
    dist: 0,
    bonus: 0,
    tricks: 0,
    obstacles: [] as Obstacle[],
    nextAt: 600,
    particles: [] as Particle[],
    popups: [] as Popup[],
    waves: [] as Wave[],
    scroll: 0,
    startedAt: 0,
    deadAt: 0,
    shake: 0,
    crashRot: 0,
    cd: 0, // s before the skill is back
    active: 0, // s left of the skill's effect
    shield: 0, // Harley's: crashes it still takes
    fog: 0, // s left of the fog
    fogCd: 0,
    fogVis: 0, // how thick it looks (fades in and out)
    isNight: false,
    dayT: 0, // s of the run so far, for the sun, the moon and the night
    stomp: 0, // the TFX's double jump: s left of landing on things safely
    floor: 0, // what the ride stands on: the road (0), or a truck's top, a bridge
    cheapLamp: 0, // s left of the cheap lamp
    nightVis: 0, // how dark it is (0 day, 1 night)
    mud: 0, // s left of the slow, low jumps after water or mud
    flat: 0, // s left of the slow after nails
    kim: null as Kim | null,
    nextQuiz: QUIZ_EVERY,
    pickups: [] as Pickup[],
    dogs: [] as RoadDog[],
    nextDog: 0,
    nextSky: 5, // s until the next birds or plane (counted from SKY_FROM points)
    fuel: 1, // the tank (1 full)
    sling: 0, // s left pulling the slingshot back…
    slingLeft: 0, // … then px of road left to fly
    slingX: -999, // where the slingshot stands (it stays behind on the road)
    nextFuel: FUEL_TANK * FUEL_GAP, // the road's points where the next can comes on
    magnet: 0, // s left of each pickup's effect
    lens: 0,
    guard: 0, // the shield: knocks every obstacle away
    fly: 0, // the bamboo propeller
    rain: 0, // every obstacle turns into bá khí
    double: 0, // points and bá khí x2
    drunk: 0, // the bad ones: s left of each
    ic: 0,
    soft: 0,
    fine: 0,
    lateJump: -1, // drunk: s until the jump pressed comes (-1: none)
    flipNext: false, // pressed again mid-flip
    zoom: 1, // the view: < 1 shows more road…
    zoomTo: 1, // … going towards this
    gear: noGear(), // the shop's items in use this run
    mult: 1, // Motul
    insureCd: 0,
    immortal: 0, // s left untouchable after a revive
    earn: 0, // bá khí picked up this run…
    banked: 0, // … of which already in the wallet
    bankedAt: 0,
    holdT: 0, // s the finger stayed down on the way up, this jump
  });

  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_BIKE);
    let gear: ShopItem[] = [];
    try {
      gear = (JSON.parse(localStorage.getItem(LOCAL_GEAR) || "[]") as ShopItem[]).filter((it) => SHOP_ITEMS.includes(it));
    } catch {
      /* none */
    }
    wipeOldLocal();
    const local = Object.fromEntries(BOARDS.map((b) => [b, Number(localStorage.getItem(localBestKey(b))) || 0]));
    setTimeout(() => {
      if (saved && saved in MOTO_BIKES && !duelRef.current) setBike(saved as MotoBike); // (a duel rides the room's ride)
      setGearOn(gear);
      setBests((cur) => Object.fromEntries(BOARDS.map((b) => [b, Math.max(cur[b] ?? 0, local[b] ?? 0)])));
    }, 0);
  }, [initialBests]);

  useEffect(() => {
    holdMusic(true);
    return () => {
      holdMusic(false);
      sfx.engine(null);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [sfx]);

  const choose = (b: MotoBike) => {
    setBike(b);
    localStorage.setItem(LOCAL_BIKE, b);
  };
  const toggleGear = (it: ShopItem) => {
    const next = gearOn.includes(it) ? gearOn.filter((g) => g !== it) : [...gearOn, it];
    setGearOn(next);
    localStorage.setItem(LOCAL_GEAR, JSON.stringify(next));
  };
  /** Buy one; a bought item is taken along by default. */
  const buy = (it: ShopItem) => {
    if (purse.buy(it) && !gearOn.includes(it)) toggleGear(it);
  };
  const locked = isLockedRide(bike) && !wallet[bike];
  const [today, setToday] = useState("");
  useEffect(() => void setTimeout(() => setToday(todayVN()), 0), []); // after hydration: the phone's clock
  const checkedIn = !today || wallet.day === today;
  /** Bá khí picked up since the last bank, into the wallet. */
  const bank = useCallback(() => {
    const st = s.current;
    if (st.duel) return; // (no bá khí in a duel)
    const earned = Math.floor(st.earn - st.banked); // (bá khí x1.5 leaves halves: they wait for the next bank)
    if (earned <= 0) return;
    st.banked += earned;
    const now = Date.now();
    purseRef.current.bank(earned, now - st.bankedAt);
    st.bankedAt = now;
  }, []);
  const toReady = useCallback(() => {
    Object.assign(s.current, {
      phase: "ready",
      y: 0,
      vy: 0,
      rot: 0,
      flipping: false,
      flips: 0,
      holding: false,
      wheelie: 0,
      speed: SPEED_MIN,
      dist: 0,
      bonus: 0,
      tricks: 0,
      obstacles: [],
      nextAt: 600,
      particles: [],
      popups: [],
      waves: [],
      shake: 0,
      cd: 0,
      active: 0,
      shield: 0,
      fog: 0,
      fogCd: 0,
      fogVis: 0,
      nightVis: 0,
      isNight: false,
      dayT: 0,
      stomp: 0,
      floor: 0,
      cheapLamp: 0,
      mud: 0,
      flat: 0,
      kim: null,
      nextQuiz: QUIZ_EVERY,
      pickups: [],
      dogs: [],
      nextDog: 0,
      nextSky: 5,
      fuel: 1,
      nextFuel: FUEL_TANK * FUEL_GAP,
      sling: 0,
      slingLeft: 0,
      slingX: -999,
      magnet: 0,
      lens: 0,
      guard: 0,
      fly: 0,
      rain: 0,
      double: 0,
      drunk: 0,
      ic: 0,
      soft: 0,
      fine: 0,
      lateJump: -1,
      flipNext: false,
      gear: noGear(),
      zoom: 1,
      zoomTo: 1,
      mult: 1,
      insureCd: 0,
      immortal: 0,
      earn: 0,
      banked: 0,
      place: 0,
      nextPlace: PLACE_EVERY,
      signs: [],
      paused: false,
      resume: 0,
      trail: [],
      firstRider: true,
      duel: null,
    });
    const st = s.current;
    if (st.convoy) st.convoy.bikes = [st.pick]; // each run sets out alone
    // a convoy: a little more road in view, the leader further along, so all three show
    BX = st.convoy ? BX_CONVOY : BX_SOLO;
    st.zoom = st.zoomTo = st.convoy ? CONVOY_ZOOM : 1;
    st.bike = st.pick;
    setRiding(st.bike);
    setTeam(st.convoy ? [...st.convoy.bikes] : null);
    setQuiz(null);
    setScore(0);
    setTricks(0);
    setCdLeft(0);
    setSkillOn(false);
    setResult(null);
    setRunGear([]);
    setPauseUi("off");
    setBuffs(NO_BUFFS);
    setPhase("ready");
  }, []);
  // full screen while riding (where the browser allows it; the page covers the screen anyway)
  /** `convoy`: lead one, picking up riders on the way (with rides at random, that I can ride). */
  const ride = (lead = false) => {
    const st = s.current;
    const convoy = lead && bike !== "dibo"; // no convoy on foot
    st.pick = bike;
    st.board = convoy ? "doan" : bike;
    st.convoy = null;
    if (convoy) {
      const pool = (Object.keys(MOTO_BIKES) as MotoBike[]).filter((b) => b !== "dibo" && (!isLockedRide(b) || wallet[b]));
      st.convoy = { bikes: [bike], pool };
    }
    toReady();
    document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const backToPick = () => {
    if (s.current.phase === "playing") bank();
    s.current.phase = "pick";
    sfx.engine(null);
    setPhase("pick");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  const die = useCallback(
    (why: string) => {
      const st = s.current;
      if (st.phase !== "playing") return;
      st.phase = "dead";
      st.deadAt = performance.now();
      st.shake = 0.4;
      st.crashRot = st.rot;
      sfx.engine(null);
      sfx.crash();
      buzz([150, 60, 150]);
      for (let i = 0; i < 26; i++) {
        st.particles.push({
          x: BX,
          y: GROUND - st.y - 20,
          vx: rand(-220, 220),
          vy: rand(-320, -40),
          life: 0.8,
          max: 0.8,
          size: rand(2, 5),
          color: i % 3 ? "#f97316" : "#fde68a",
        });
      }
      st.popups.push({ text: why, x: BX + 40, y: GROUND - st.y - 70, life: 1.4 });
      setDry(OUT_OF.has(why));
      const final = pointsOf(st);
      if (st.duel) {
        // a duel: down is the end (no revive); the room judges, nothing saved here
        duelRef.current?.send("down", { d: st.dist, pts: final });
        setScore(final);
        setPhase("dead");
        return;
      }
      const ms = Date.now() - st.startedAt;
      setScore(final);
      setPhase("dead");
      bank();
      const key = localBestKey(st.board);
      if (final > (Number(localStorage.getItem(key)) || 0)) localStorage.setItem(key, String(final));
      setBests((b) => ({ ...b, [st.board]: Math.max(b[st.board] ?? 0, final) }));
      if (final > 0 && !guest) {
        setSaving(true);
        // a dropped request is tried once more before giving up
        const save = () => submitSoloScore("moto", final, ms, st.board);
        save()
          .catch(() => new Promise((ok) => setTimeout(ok, 1500)).then(save))
          .then((r) => {
            setResult(r);
            if ("record" in r && r.weekBest === final) router.refresh();
          })
          .catch((e: unknown) => setResult({ error: `Không lưu được điểm (${e instanceof Error ? e.message : "mất mạng?"})` }))
          .finally(() => setSaving(false));
      }
    },
    [sfx, router, guest, bank],
  );

  /** Out of fuel: the tank bought full (FUEL_COST), and on the same run goes, untouchable for a moment. */
  const refuel = () => {
    const st = s.current;
    if (st.phase !== "dead" || !dry || !purse.refuel()) return;
    Object.assign(st, { phase: "playing", vy: 0, rot: 0, flipping: false, holding: false, shake: 0, lateJump: -1, flipNext: false });
    st.fuel = 1;
    st.nextFuel = st.dist / PX_PER_POINT + FUEL_TANK * FUEL_GAP;
    st.immortal = REVIVE_SAFE;
    st.popups.push({ text: tankOf(st.bike).full, x: BX + 40, y: GROUND - 110, life: 1.4, color: "#fca5a5" });
    sfx.item();
    setDry(false);
    setResult(null);
    setPhase("playing");
  };

  /** Back on the road (150 bá khí, each next time in the run 20% more), untouchable for a moment: the same run goes on. */
  const revive = () => {
    const st = s.current;
    if (st.phase !== "dead" || !purse.revive(revives, st.gear.pact)) return;
    revivedRef.current = true;
    setRevives(revives + 1);
    Object.assign(st, {
      phase: "playing",
      y: 0,
      vy: 0,
      rot: 0,
      flipping: false,
      flips: 0,
      holding: false,
      wheelie: 0,
      shake: 0,
      lateJump: -1,
      flipNext: false,
    });
    if (overCrack(st)) st.y = BRIDGE_H; // back up on the bridge, not down in the crack
    st.immortal = REVIVE_SAFE;
    st.popups.push({ text: "HỒI SINH! ✨", x: BX + 40, y: GROUND - 110, life: 1.4, color: "#c4b5fd" });
    st.waves.push({ x: BX, y: GROUND - 34, r: 20, life: 0.7, color: "#a78bfa" });
    burst(st, BX, GROUND - 40, ["#a78bfa", "#fde68a", "#f8fafc"], 24);
    sfx.item();
    setResult(null);
    setPhase("playing");
  };

  const jump = useCallback(
    (power: number) => {
      const st = s.current;
      st.vy = JUMP * power * (st.soft > 0 ? SOFT_JUMP : 1); // (a soft tyre: lower)
      st.flips = 0;
      st.flipNext = false;
      st.holdT = 0;
      st.wheelie = 0;
      sfx.jump();
    },
    [sfx],
  );

  /** The run starts (a tap, or a duel's go). */
  const go = useCallback(() => {
    const st = s.current;
    if (st.phase !== "ready") return;
    {
      st.phase = "playing";
      st.startedAt = st.bankedAt = Date.now();
      // one of each item chosen (and owned) goes into this run
      const p = purseRef.current;
      // (no insurance when leading a convoy: it isn't used up either)
      // (nor the cheap lamp on the R 1250 GS, which has its own)
      const use = gearRef.current.filter(
        (it) =>
          !st.duel && // (no shop in a duel)
          p.ref.current.items[it] > 0 &&
          !(st.convoy && it === "insure") &&
          !(st.bike === "gs1250" && it === "lamp") &&
          !(st.bike === "dibo" && it === "sling"), // (and no slingshot on foot)
      );
      st.gear = Object.fromEntries(SHOP_ITEMS.map((it) => [it, use.includes(it)])) as Gear;
      st.mult =
        (st.gear.motul ? 1.1 : 1) *
        (st.convoy ? CONVOY_POINTS * (st.bike === "gs1250" ? CONVOY_GS : 1) : 1) *
        (st.gear.pact ? PACT_POINTS : 1);
      if (!st.duel) p.start(use, revivedRef.current);
      revivedRef.current = false;
      setRevives(0);
      setRunGear(use);
      setPhase("playing");
      if (st.gear.sling) {
        // into the slingshot, pulled back: the start's tap doesn't jump
        st.sling = SLING_PULL;
        st.slingLeft = rand(SLING_MIN, SLING_MAX) * PX_PER_POINT;
        st.slingX = Math.max(BX + 60, (W * 2) / 3); // (two thirds across the screen: the pull well in view)
        st.popups.push({ text: `${SHOP.sling.icon} KÉO CĂNG…`, x: BX + 40, y: GROUND - 120, life: SLING_PULL, color: "#fde68a" });
      }
    }
  }, []);

  /** A duel: "gửi hiệu ứng" (a bad effect at random for the other; the room picks it, and keeps the time). */
  const sendGift = async () => {
    const d = duelRef.current;
    const st = s.current;
    if (!d || st.phase !== "playing" || Date.now() < giftReady.current) return;
    giftReady.current = Date.now() + d.giftEvery;
    setGiftLeft(Math.ceil(d.giftEvery / 1000));
    const r = await d.send("gift");
    const text = r.error
      ? r.error
      : r.effect === "immune"
        ? `🛡️ ${d.oppName} vừa trúng hiệu ứng, đang miễn nhiễm`
        : r.effect
          ? `🎁 Gửi ${d.oppName}: ${GIFT_NAMES[r.effect] ?? r.effect}!`
          : "🎁 Đã gửi hiệu ứng!";
    st.popups.push({ text, x: W / 2, y: GROUND * 0.28, life: 1.8, color: r.error ? "#fca5a5" : "#fde68a" });
  };
  useEffect(() => {
    if (!duel) return;
    const t = setInterval(() => setGiftLeft(Math.max(0, Math.ceil((giftReady.current - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [duel]);

  /** Finger (or key) down: start, jump, or flip in the air. */
  const press = useCallback(() => {
    const st = s.current;
    if (st.phase === "ready") {
      if (st.duel) return; // (a duel goes by itself, at the room's go)
      go();
      if (st.sling > 0) return; // (into the slingshot: the start's tap doesn't jump)
    }
    if (st.phase !== "playing" || st.kim || st.paused || st.resume > 0) return;
    if (st.sling > 0 || st.slingLeft > 0) return; // (flung: no jumping)
    st.holding = true;
    if (st.fly > 0) return; // flying: the finger down only takes the ride lower
    if (st.y <= st.floor + 0.5 && st.vy <= 0) {
      if (st.drunk <= 0) jump(st.mud > 0 ? MUD_JUMP : 1);
      else if (st.lateJump < 0) st.lateJump = DRUNK_LAG; // drunk: it comes a moment late
    } else if (st.flipping) {
      st.flipNext = true; // pressed again mid-flip: another one straight after
    } else if (st.y > st.floor + 12 && st.guard <= 0 && st.soft <= 0) {
      // (no flips behind a shield, nor on a soft tyre)
      st.flipping = true;
      // the first flip of a jump lifts the ride a little (not a flip on the spot)
      if (st.flips === 0) st.vy = Math.min(JUMP, Math.max(st.vy, 0) + FLIP_LIFT);
      sfx.flip();
    }
  }, [sfx, jump, go]);
  const release = useCallback(() => {
    s.current.holding = false;
  }, []);

  /** Pause at once; going on again after a 3 s countdown. */
  const pause = useCallback(() => {
    const st = s.current;
    if (st.phase !== "playing" || st.paused || st.duel) return; // (no pause in a duel)
    st.paused = true;
    st.resume = 0;
    st.holding = false;
    sfx.engine(null);
    setPauseUi("paused");
  }, [sfx]);
  const unpause = useCallback(() => {
    const st = s.current;
    if (!st.paused) return;
    st.paused = false;
    st.resume = RESUME_TIME;
    setPauseUi(RESUME_TIME);
  }, []);

  // leaving the app (another tab, the phone locked) pauses the run
  useEffect(() => {
    const away = () => document.hidden && pause();
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, [pause]);

  /** The ride's own skill (the round button, or Shift). */
  const fire = useCallback(() => {
    const st = s.current;
    if (st.phase !== "playing" || st.cd > 0 || st.kim || st.paused || st.resume > 0) return;
    if (st.sling > 0 || st.slingLeft > 0) return; // (flung: no skill)
    if (st.ic > 0) {
      st.popups.push({ text: "🔧 HỎNG IC!", x: BX + 60, y: GROUND - st.y - 100, life: 0.8, color: "#fca5a5" });
      return;
    }
    const sk = MOTO_SKILLS[st.bike];
    if (sk.auto) return; // (it comes on by itself)
    const grounded = st.y <= st.floor + 0.5 && st.vy <= 0;
    // the TFX's second jump needs a first one: on the road it's a plain jump, the skill kept
    if (st.bike === "tfx" && grounded) {
      jump(st.mud > 0 ? MUD_JUMP : 1);
      return;
    }
    st.cd = sk.cooldown;
    st.active = sk.duration;
    sfx.skill(st.bike);
    buzz(30);
    st.popups.push({ text: `${sk.icon} ${sk.name.toUpperCase()}!`, x: BX + 60, y: GROUND - st.y - 100, life: 1.2, color: sk.color });
    const onScreen = st.obstacles.filter((o) => o.x < W + 10 && !o.gone && !o.flee);
    switch (st.bike) {
      case "tfx":
        st.vy = JUMP * 0.95;
        st.stomp = 99; // until it lands (and a moment after)
        burst(st, BX, GROUND - st.y, [sk.color, "#f8fafc"], 10, 0.6);
        break;
      case "xr190l":
        if (grounded) jump(1.5);
        else st.vy = Math.max(st.vy, JUMP * 1.15);
        break;
      case "mt15":
        st.wheelie = 0;
        break;
      case "h48":
        st.shield = H48_HITS;
        break;
      case "z1000":
        st.waves.push({ x: BX, y: GROUND - st.y - 30, r: 20, life: 0.6, color: sk.color });
        // everything on the road shatters into bá khí (not the crack)
        for (const o of onScreen) if (o.kind !== "chasm") breakFor(st, o, ROAR_BK);
        break;
      case "wheelchair":
        st.waves.push({ x: BX, y: GROUND - st.y - 30, r: 20, life: 0.8, color: sk.color });
        for (const o of onScreen) scatter(st, o);
        if (onScreen.length) st.popups.push({ text: "NHƯỜNG ĐƯỜNG! ♿", x: W / 2, y: GROUND - 140, life: 1.3, color: sk.color });
        break;
    }
  }, [sfx, jump]);

  /** Kim Anh's present, chosen: an item at random (also when time runs out), or bá khí. */
  const takeGift = useCallback(
    (k: "item" | "bk" | null) => {
      const st = s.current;
      const kim = st.kim;
      if (kim?.stage !== "pick") return;
      if (k === "bk") {
        st.earn += GIFT_BK;
        st.popups.push({ text: `🎁 +${GIFT_BK} ${BK}`, x: W / 2, y: GROUND - 160, life: 1.8, color: "#c4b5fd" });
      } else {
        const item = GOOD_KINDS[Math.floor(Math.random() * GOOD_KINDS.length)];
        grant(st, item);
        const it = ITEMS[item];
        st.popups.push({ text: `🎁 ${it.icon} ${it.name} +${it.time}s`, x: W / 2, y: GROUND - 160, life: 1.8, color: "#fde68a" });
      }
      sfx.item();
      setPicking(false);
      kim.stage = "out";
      kim.t = 0;
    },
    [sfx],
  );

  /** Kim Anh's clock (s into her question; it stops while paused), for the cups. */
  const kimClock = useCallback(() => s.current.kim?.t ?? 0, []);

  /** An answer to Kim Anh (or none, when time runs out). */
  const answer = useCallback(
    (n: number | string | null) => {
      const st = s.current;
      const kim = st.kim;
      if (!kim?.quiz || kim.stage !== "ask") return;
      setQuiz(null);
      kim.t = 0;
      if (kim.who === "vinh") {
        // whatever the answer, Vinh punches
        kim.stage = "punch";
        st.popups.push({ text: VINH_REPLY[n ?? ""] ?? VINH_REPLY[""], x: kim.x, y: GROUND - 125, life: 1.4, color: "#7dd3fc" });
      } else if (n === kim.quiz.answer) {
        // and a present: an item of my choice (on at once, or on for longer); none under the devil's pact
        if (st.gear.pact) kim.stage = "out";
        else {
          kim.stage = "pick";
          kim.left = PICK_TIME;
          setPicking(true);
        }
        st.popups.push({ text: "ĐÚNG RỒI! 👍", x: kim.x, y: GROUND - 120, life: 1.2, color: "#4ade80" });
        sfx.trick();
      } else {
        kim.stage = "punch";
        st.popups.push({
          text: `${n == null ? "HẾT GIỜ! ⏰" : "SAI!"} ${kim.quiz.reveal ?? ""}`,
          x: kim.x,
          y: GROUND - 120,
          life: 1.2,
          color: "#f87171",
        });
      }
    },
    [sfx],
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // keys 1–4 answer Kim Anh
      const kim = s.current.kim;
      if (kim?.stage === "pick" && /^Digit[1-2]$/.test(e.code)) {
        takeGift(e.code === "Digit1" ? "item" : "bk");
        return;
      }
      if (kim?.quiz && kim.stage === "ask" && /^Digit[1-5]$/.test(e.code)) {
        if (kim.quiz.kind === "cups" && kim.t < cupShow(kim.quiz)) return; // (still shuffling)
        const c = kim.quiz.choices[Number(e.code.slice(5)) - 1];
        if (c !== undefined) answer(c);
        return;
      }
      if (e.code === "KeyP" || e.code === "Escape") {
        if (s.current.paused) unpause();
        else pause();
        return;
      }
      if (e.key === "Shift") {
        if (!e.repeat) fire();
        return;
      }
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
      e.preventDefault();
      if (e.repeat) return;
      const st = s.current;
      if (st.phase === "dead") {
        if (performance.now() - st.deadAt > 700) toReady();
      } else if (st.phase !== "pick") press();
    };
    const up = (e: KeyboardEvent) => (e.code === "Space" || e.code === "ArrowUp") && release();
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  }, [press, release, toReady, fire, answer, takeGift, pause, unpause]);

  // a duel: straight to the start line on the room's ride, then off at the go
  const duelSeed = duel?.seed;
  useEffect(() => {
    const d = duelRef.current;
    if (!d || duelSeed === undefined) return;
    const ready = setTimeout(() => {
      const st = s.current;
      st.pick = d.bike;
      st.board = d.bike;
      st.convoy = null;
      setBike(d.bike);
      toReady();
      st.duel = { seed: d.seed, nextWorld: 1200, lastEnd: -Infinity, n: 0, skyAt: 0, skyN: 0 };
      st.nextQuiz = Infinity; // (no Kim Anh: she'd stop one road and not the other)
      ghostRef.current = null;
      giftReady.current = 0;
    }, 0);
    const start = setTimeout(go, Math.max(50, d.startAt - Date.now()));
    return () => {
      clearTimeout(ready);
      clearTimeout(start);
    };
  }, [duelSeed, toReady, go]);

  // the loop
  useEffect(() => {
    if (phase === "pick") return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    let lastPos = 0; // (a duel: when my place was last sent)
    let ghostCanvas: HTMLCanvasElement | null = null; // (the other rider, drawn here first)
    let shownScore = -1;
    const hud = { cd: -1, on: false, buffs: "" };
    // Kim Anh's photo (public/game/kim-anh.jpg); she has a drawn face until it's there
    const face = new Image();
    face.src = "/game/kim-anh.jpg";
    const vinhFace = new Image();
    vinhFace.src = "/game/vinh.jpg";
    const sunFace = new Image();
    sunFace.src = "/game/hjnhnx.jpg";

    const clouds = Array.from({ length: 6 }, () => ({ x: rand(0, W), y: rand(0.1, 0.6), w: rand(40, 90) }));
    const stars = Array.from({ length: 45 }, () => ({ x: rand(0, 1), y: rand(0, 0.75), r: rand(0.6, 1.7), tw: rand(0, TAU) }));

    const fit = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 3);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      setWorld(h / w);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    /**
     * One layer of the land behind the road, scrolling at its own speed: mountains, then a forest, a city, the sea, and round
     * again, each a stretch of SCENE px of road (the far layer's stretches look shorter: they're further off). Everything is
     * drawn from the layer's own x, so the same city comes back the same; it shrinks into the ground at a stretch's ends.
     */
    const scenery = (speed: number, near: boolean, color: string, night: number, now: number) => {
      const zone = SCENE * speed;
      const x0 = s.current.scroll * speed; // the layer's x at the screen's left edge
      const fade = zone * 0.12;
      for (let z = Math.floor(x0 / zone); z * zone < x0 + W; z++) {
        const a = z * zone;
        const b = a + zone;
        const edge = (L: number) => Math.max(0, Math.min(1, Math.min(L - a, b - L) / fade));
        const from = Math.max(a, x0);
        const to = Math.min(b, x0 + W);
        const sx = (L: number) => L - x0;
        const seed = (near ? 7919 : 0) + z * 131;
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx(a), -GROUND, zone, GROUND * 2);
        ctx.clip();
        ctx.fillStyle = color;
        const scene = SCENES[((z % SCENES.length) + SCENES.length) % SCENES.length];
        switch (scene) {
          case "mountains": {
            const sp = near ? 48 : 56;
            const [lo, hi] = near ? [25, 70] : [50, 105];
            ctx.beginPath();
            ctx.moveTo(sx(from) - sp, GROUND);
            for (let i = Math.floor(from / sp) - 1; i * sp <= to + sp; i++)
              ctx.lineTo(sx(i * sp), GROUND - (lo + hash(seed + i) * (hi - lo)) * edge(i * sp));
            ctx.lineTo(sx(to) + sp, GROUND);
            ctx.fill();
            break;
          }
          case "forest": {
            if (!near) {
              // far off: a long hump of tree tops
              const sp = 16;
              ctx.beginPath();
              ctx.moveTo(sx(from), GROUND);
              for (let L = from; L <= to + 8; L += 8) ctx.lineTo(sx(L), GROUND - 22 * edge(L));
              ctx.lineTo(sx(to), GROUND);
              ctx.fill();
              for (let i = Math.floor(from / sp) - 2; i * sp <= to + sp * 2; i++) {
                const e = edge(i * sp);
                if (e <= 0) continue;
                const r = (14 + hash(seed + i) * 12) * e;
                ctx.beginPath();
                ctx.arc(sx(i * sp), GROUND - 22 * e - hash(seed + i * 3) * 26 * e, r, 0, TAU);
                ctx.fill();
              }
            } else {
              // close by: pines
              const sp = 22;
              for (let i = Math.floor(from / sp) - 1; i * sp <= to + sp; i++) {
                const h = (38 + hash(seed + i) * 46) * edge(i * sp);
                if (h < 4) continue;
                const cx = sx(i * sp) + hash(seed + i * 7) * 8;
                ctx.fillRect(cx - 2, GROUND - h * 0.25, 4, h * 0.25);
                for (let t = 0; t < 3; t++) {
                  const y = GROUND - h * (0.2 + t * 0.27);
                  const w = h * (0.34 - t * 0.08);
                  ctx.beginPath();
                  ctx.moveTo(cx - w, y);
                  ctx.lineTo(cx, y - h * 0.42);
                  ctx.lineTo(cx + w, y);
                  ctx.fill();
                }
              }
            }
            break;
          }
          case "city": {
            // tower blocks, their windows lighting up at night
            const sp = near ? 44 : 30;
            const [lo, hi] = near ? [30, 85] : [45, 125];
            const win = near ? 5 : 3;
            for (let i = Math.floor(from / sp) - 1; i * sp <= to + sp; i++) {
              const h = (lo + hash(seed + i) * (hi - lo)) * edge(i * sp);
              if (h < 6) continue;
              const w = sp * (0.72 + hash(seed + i * 5) * 0.28);
              const x = sx(i * sp);
              ctx.fillStyle = color;
              ctx.fillRect(x, GROUND - h, w, h);
              if (hash(seed + i * 11) < 0.3) ctx.fillRect(x + w / 2 - 1, GROUND - h - 10, 2, 10); // an aerial
              for (let wy = GROUND - h + win * 1.5; wy < GROUND - win * 2; wy += win * 2.2)
                for (let wx = x + win; wx < x + w - win; wx += win * 2) {
                  const lit = hash(seed + i * 97 + Math.round(wx * 3 + wy * 7)) < 0.45;
                  if (!lit) continue;
                  ctx.fillStyle = `rgba(253,230,138,${0.08 + 0.75 * night})`;
                  ctx.fillRect(wx, wy, win, win * 1.2);
                }
            }
            break;
          }
          case "sea": {
            // open water to the horizon, the sun (or the moon) glinting on it
            const top = GROUND - (near ? 20 : 34);
            ctx.fillStyle = near ? "#1e1b3a" : "#2e2a55";
            ctx.beginPath();
            ctx.moveTo(sx(from), GROUND);
            for (let L = from; L <= to; L += 8) ctx.lineTo(sx(L), GROUND - (GROUND - top) * edge(L));
            ctx.lineTo(sx(to), GROUND);
            ctx.fill();
            ctx.fillStyle = night > 0.5 ? "rgba(254,249,195,0.35)" : "rgba(253,186,116,0.45)";
            for (let i = Math.floor(from / 26); i * 26 <= to; i++) {
              const L = i * 26 + hash(seed + i) * 14;
              const e = edge(L);
              if (e < 0.9) continue;
              const y = top + 4 + hash(seed + i * 3) * (GROUND - top - 8);
              const w = 6 + 6 * Math.abs(Math.sin(now / 600 + i));
              ctx.fillRect(sx(L), y, w, 1.5);
            }
            break;
          }
        }
        // somebody we know, a little way in, shouting (not in the mountains)
        const who = SHOUTS[scene];
        const at = a + zone * 0.4;
        if (near && who && at > x0 - 200 && at < x0 + W + 200) {
          let foot = GROUND;
          if (scene === "city") {
            // up on a roof (the block at that spot, the same as drawn above)
            const i = Math.floor(at / 44);
            foot = GROUND - (30 + hash(seed + i) * 55) * edge(i * 44);
            shout(sx(i * 44) + 44 * (0.72 + hash(seed + i * 5) * 0.28) * 0.5, foot, who, now);
          } else shout(sx(at), foot, who, now);
        }
        ctx.restore();
      }
    };

    /** A little figure waving both arms, and what they're shouting in a bubble over them. */
    const shout = (x: number, foot: number, who: { name: string; text: string; color: string }, now: number) => {
      const wave = Math.sin(now / 160) * 0.35;
      // fading in as it comes in from the right, rather than popping up
      const fade = Math.max(0, Math.min(1, (W - x) / (W * 0.4)));
      if (fade <= 0) return;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = who.color;
      ctx.fillStyle = who.color;
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - 4, foot);
      ctx.lineTo(x, foot - 10);
      ctx.lineTo(x + 4, foot);
      ctx.moveTo(x, foot - 10);
      ctx.lineTo(x, foot - 20);
      for (const side of [-1, 1]) {
        ctx.moveTo(x, foot - 18);
        ctx.lineTo(x + side * (7 + wave * 4), foot - 27 - wave * side * 3);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, foot - 24, 3.6, 0, TAU);
      ctx.fill();
      // the bubble, one line: "name: what they shout"
      const label = `${who.name}: `;
      ctx.font = "900 12px system-ui, sans-serif";
      const labelW = ctx.measureText(label).width;
      const bw = labelW + ctx.measureText(who.text).width + 16;
      const bh = 22;
      const bx = Math.max(4, x - bw / 2);
      // high in the sky, out of the way of the jumps and what's to pick up, a dotted line down to whoever it is
      const by = Math.max(GROUND * 0.12, GROUND - 280) - Math.abs(Math.sin(now / 300)) * 3;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(x, by + bh + 7);
      ctx.lineTo(x, foot - 32);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.moveTo(x - 5, by + bh);
      ctx.lineTo(x, by + bh + 7);
      ctx.lineTo(x + 5, by + bh);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = who.color === "#fbbf24" ? "#d97706" : who.color === "#86efac" ? "#16a34a" : "#0284c7"; // darker, to read on white
      ctx.fillText(label, bx + 8, by + 15);
      ctx.fillStyle = "#111827";
      ctx.fillText(who.text, bx + 8 + labelW, by + 15);
      ctx.restore();
    };

    const drawAnimal = (o: Obstacle) => {
      const t = o.t ?? 0;
      const big = o.kind === "buffalo";
      ctx.translate(o.x + o.w / 2, GROUND);
      if (o.flee) ctx.scale(-1, 1); // turned tail
      const legs = big ? [-14, -7, 8, 15] : [-8, -4, 5, 9];
      const by = big ? -24 : -13;
      ctx.strokeStyle = big ? "#3f3f46" : "#b45309";
      ctx.lineWidth = big ? 5 : 3;
      ctx.lineCap = "round";
      legs.forEach((lx, i) => {
        ctx.beginPath();
        ctx.moveTo(lx, by + 4);
        ctx.lineTo(lx + Math.sin(t * (big ? 8 : 22) + i * 1.7) * (big ? 4 : 5), 0);
        ctx.stroke();
      });
      ctx.fillStyle = big ? "#52525b" : "#d97706";
      ctx.strokeStyle = "#f5f5f4";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, by, big ? 24 : 13, big ? 13 : 6.5, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // head, facing the ride
      ctx.beginPath();
      ctx.arc(big ? -24 : -14, by - (big ? 2 : 5), big ? 9 : 6, 0, TAU);
      ctx.fill();
      ctx.stroke();
      if (big) {
        // horns
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-24, by - 12, 9, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#92400e";
        ctx.beginPath();
        ctx.moveTo(-12, by - 10);
        ctx.lineTo(-8, by - 16);
        ctx.lineTo(-8, by - 8);
        ctx.fill();
        // tail, wagging
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(12, by - 2);
        ctx.lineTo(19, by - 9 + Math.sin(t * 25) * 3);
        ctx.stroke();
      }
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(big ? -28 : -17, by - (big ? 4 : 6), 1.6, 0, TAU);
      ctx.fill();
    };

    // obstacles stand out from the dark road and hills: light edges and a soft glow
    const drawObstacle = (o: Obstacle, lamp: boolean) => {
      const x = o.x;
      ctx.save();
      ctx.shadowColor = "rgba(253, 224, 71, 0.55)";
      ctx.shadowBlur = 10;
      switch (o.kind) {
        case "pothole": {
          // the hole, ringed in hazard yellow, and a warning sign just before it
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.ellipse(x + o.w / 2, GROUND + 5, o.w / 2, 8, 0, 0, TAU);
          ctx.fill();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "#d4d4d8";
          ctx.fillRect(x - 14, GROUND - 30, 2.5, 30);
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.moveTo(x - 13, GROUND - 48);
          ctx.lineTo(x - 2, GROUND - 29);
          ctx.lineTo(x - 24, GROUND - 29);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#111";
          ctx.font = "900 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("!", x - 13, GROUND - 32);
          break;
        }
        case "cone":
        case "cones": {
          const n = o.kind === "cones" ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const cx = x + 8 + i * 20;
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(cx - 8, GROUND);
            ctx.lineTo(cx, GROUND - o.h);
            ctx.lineTo(cx + 8, GROUND);
            ctx.fill();
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(cx - 4.5, GROUND - o.h * 0.6, 9, 4);
            ctx.fillStyle = "#1f2937";
            ctx.fillRect(cx - 10, GROUND - 3, 20, 3);
          }
          break;
        }
        case "barrier":
          ctx.fillStyle = "#e5e7eb";
          ctx.fillRect(x, GROUND - o.h, o.w, 12);
          ctx.fillStyle = "#dc2626";
          for (let i = 0; i < o.w; i += 10) ctx.fillRect(x + i, GROUND - o.h, 5, 12);
          ctx.fillStyle = "#52525b";
          ctx.fillRect(x + 3, GROUND - o.h + 12, 4, o.h - 12);
          ctx.fillRect(x + o.w - 7, GROUND - o.h + 12, 4, o.h - 12);
          break;
        case "tyres": {
          // a stack of tyres: light sidewalls and a yellow band so they show on the dark road
          const n = Math.round(o.h / 12);
          for (let i = 0; i < n; i++) {
            const cy = GROUND - 6 - i * 12;
            ctx.fillStyle = "#27272a";
            ctx.beginPath();
            ctx.ellipse(x + o.w / 2, cy, o.w / 2, 6.5, 0, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = "#e5e7eb";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = i % 2 ? "#facc15" : "#f8fafc";
            ctx.fillRect(x + 3, cy - 1.5, o.w - 6, 3);
          }
          break;
        }
        case "nails": {
          // meant to be hard to see… unless the GS's lamp is on
          ctx.shadowBlur = lamp ? 12 : 0;
          ctx.fillStyle = lamp ? "#fde047" : "#71717a";
          for (let i = 2; i < o.w; i += 6) {
            ctx.beginPath();
            ctx.moveTo(x + i - 2.5, GROUND);
            ctx.lineTo(x + i, GROUND - o.h);
            ctx.lineTo(x + i + 2.5, GROUND);
            ctx.fill();
          }
          if (!lamp && Math.floor((o.t ?? 0) * 4) % 3 === 0) {
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(x + o.w * 0.6, GROUND - o.h, 1.5, 1.5);
          }
          break;
        }
        case "water": {
          ctx.shadowBlur = 0;
          ctx.fillStyle = o.mud ? "#92400e" : "#0284c7";
          ctx.beginPath();
          ctx.ellipse(x + o.w / 2, GROUND + 6, o.w / 2, 9, 0, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = o.mud ? "#d6a35c" : "#7dd3fc";
          ctx.lineWidth = 2;
          ctx.stroke();
          // ripples
          ctx.fillStyle = o.mud ? "rgba(253,230,138,0.5)" : "rgba(224,242,254,0.7)";
          const ph = ((o.t ?? 0) * 30) % 24;
          for (let i = ph; i < o.w - 16; i += 24) ctx.fillRect(x + 8 + i, GROUND + 3 + ((i / 24) % 2) * 5, 10, 2);
          break;
        }
        case "gate": {
          const bar = GROUND - (o.top ?? 84);
          // the post, on the far side of the road
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#71717a";
          ctx.fillRect(x + o.w - 4, bar - 4, 4, GROUND - bar + 4);
          ctx.shadowBlur = 10;
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(x, bar - 10, o.w, 10);
          ctx.fillStyle = "#dc2626";
          for (let i = 0; i < o.w; i += 14) ctx.fillRect(x + i, bar - 10, 7, 10);
          ctx.fillStyle = "#facc15";
          ctx.fillRect(x + o.w / 2 - 24, bar - 28, 48, 16);
          ctx.fillStyle = "#111";
          ctx.font = "900 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("CHUI ⬇", x + o.w / 2, bar - 16);
          break;
        }
        case "chasm": {
          const [g0, g1] = o.gap ?? [0, o.w];
          const deck = GROUND - (o.top ?? BRIDGE_H);
          ctx.shadowBlur = 0;
          // the crack: a dark jagged hole right through the road
          ctx.fillStyle = "#0c0a09";
          ctx.strokeStyle = "#57534e";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + g0, GROUND);
          for (let i = 1; i <= 6; i++) ctx.lineTo(x + g0 + (i % 2 ? 14 : 4), GROUND + ((H - GROUND) * i) / 6);
          ctx.lineTo(x + g1 - 6, H);
          for (let i = 5; i >= 0; i--) ctx.lineTo(x + g1 - (i % 2 ? 16 : 2), GROUND + ((H - GROUND) * i) / 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // the deck: planks on two ropes, the whole way
          ctx.fillStyle = "#713f12";
          ctx.fillRect(x, deck, o.w, 7);
          ctx.fillStyle = "#a16207";
          for (let i = 0; i < o.w; i += 16) ctx.fillRect(x + i + 1, deck, 13, 5);
          // posts at the ends and at the edges of the crack, the hand ropes sagging between them
          const posts = [x + 4, x + g0 - 6, x + g1 + 6, x + o.w - 4];
          ctx.fillStyle = "#57340f";
          for (const px of posts) ctx.fillRect(px - 3, deck - 34, 6, GROUND - deck + 34);
          ctx.strokeStyle = "#d6b98a";
          ctx.lineWidth = 2;
          for (let i = 0; i < posts.length - 1; i++) {
            const [a, b] = [posts[i], posts[i + 1]];
            ctx.beginPath();
            ctx.moveTo(a, deck - 32);
            ctx.quadraticCurveTo((a + b) / 2, deck - 32 + Math.min(26, (b - a) / 12), b, deck - 32);
            ctx.stroke();
          }
          // the hangers down to the deck over the crack
          ctx.lineWidth = 1;
          for (let hx = posts[1] + 30; hx < posts[2]; hx += 30) {
            const u = (hx - posts[1]) / (posts[2] - posts[1]);
            ctx.beginPath();
            ctx.moveTo(hx, deck - 32 + 4 * u * (1 - u) * Math.min(26, (posts[2] - posts[1]) / 12) * 0.5);
            ctx.lineTo(hx, deck);
            ctx.stroke();
          }
          // a sign at the start: up onto the bridge
          ctx.fillStyle = "#d4d4d8";
          ctx.fillRect(x - 22, GROUND - 40, 2.5, 40);
          ctx.fillStyle = "#facc15";
          ctx.fillRect(x - 46, GROUND - 58, 50, 18);
          ctx.fillStyle = "#111";
          ctx.font = "900 9px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("VỰC ⬆ CẦU", x - 21, GROUND - 45);
          break;
        }
        case "truck": {
          const box = o.w - 34;
          ctx.fillStyle = "#f1f5f9";
          ctx.fillRect(x, GROUND - o.h, box, o.h - 30);
          ctx.fillStyle = "#f97316";
          ctx.fillRect(x, GROUND - o.h + 26, box, 8);
          ctx.fillStyle = "#0f172a";
          ctx.font = "900 12px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("CHỞ HÀNG", x + box / 2, GROUND - o.h + 56);
          ctx.fillStyle = "#2563eb";
          ctx.fillRect(x + box, GROUND - 80, 34, 66);
          ctx.fillStyle = "#bae6fd";
          ctx.fillRect(x + box + 12, GROUND - 74, 18, 18);
          ctx.fillStyle = "#3f3f46";
          ctx.fillRect(x, GROUND - 30, o.w, 12);
          // reflective tape
          for (let i = 0; i < box; i += 12) {
            ctx.fillStyle = (i / 12) % 2 ? "#dc2626" : "#facc15";
            ctx.fillRect(x + i, GROUND - 36, 12, 5);
          }
          for (const wx of [x + 20, x + box - 18, x + o.w - 15]) {
            ctx.fillStyle = "#18181b";
            ctx.beginPath();
            ctx.arc(wx, GROUND - 12, 12, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = "#e5e7eb";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = "#d4d4d8";
            ctx.beginPath();
            ctx.arc(wx, GROUND - 12, 4, 0, TAU);
            ctx.fill();
          }
          break;
        }
        case "dog":
        case "buffalo":
          drawAnimal(o);
          break;
        case "bird": {
          // dark, outlined in white (seen at night too), wings flapping
          const cx = x + o.w / 2;
          const cy = GROUND - (o.alt ?? 0) - o.h / 2;
          const flap = Math.sin((o.t ?? 0) * 14) * 7;
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          const wings = () => {
            ctx.beginPath();
            ctx.moveTo(cx - 13, cy - flap);
            ctx.quadraticCurveTo(cx - 6, cy - 2 - flap / 2, cx, cy + 2);
            ctx.quadraticCurveTo(cx + 6, cy - 2 - flap / 2, cx + 13, cy - flap);
            ctx.stroke();
          };
          wings();
          ctx.strokeStyle = "#1f2937";
          ctx.lineWidth = 2.2;
          wings();
          ctx.fillStyle = "#1f2937";
          ctx.beginPath();
          ctx.ellipse(cx - 2, cy + 2, 5, 3, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.moveTo(cx - 7, cy + 1);
          ctx.lineTo(cx - 11, cy + 2.5);
          ctx.lineTo(cx - 7, cy + 3.5);
          ctx.fill();
          ctx.lineCap = "butt";
          ctx.lineJoin = "miter";
          break;
        }
        case "plane": {
          // a little propeller plane flying at the ride, nose first (to the left)
          const top = GROUND - (o.alt ?? 0) - o.h;
          const mid = top + o.h / 2;
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#94a3b8";
          ctx.beginPath(); // the tail fin
          ctx.moveTo(x + o.w - 18, mid);
          ctx.lineTo(x + o.w - 4, top - 6);
          ctx.lineTo(x + o.w, top - 6);
          ctx.lineTo(x + o.w - 2, mid);
          ctx.fill();
          ctx.fillStyle = "#f8fafc";
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 1.5;
          ctx.beginPath(); // the body
          ctx.moveTo(x + 4, mid);
          ctx.quadraticCurveTo(x + 6, top + 2, x + 24, top + 4);
          ctx.lineTo(x + o.w - 2, mid - 3);
          ctx.lineTo(x + o.w - 2, mid + 3);
          ctx.lineTo(x + 24, top + o.h - 4);
          ctx.quadraticCurveTo(x + 6, top + o.h - 2, x + 4, mid);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ef4444"; // a red stripe, and the wing across it
          ctx.fillRect(x + 22, mid - 1.5, o.w - 30, 3);
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.moveTo(x + 34, mid);
          ctx.lineTo(x + 50, mid + 16);
          ctx.lineTo(x + 58, mid + 16);
          ctx.lineTo(x + 50, mid);
          ctx.fill();
          ctx.fillStyle = "#38bdf8"; // the cockpit window
          ctx.beginPath();
          ctx.ellipse(x + 16, top + 8, 6, 3.5, 0, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = "#1f2937"; // the propeller, spinning
          ctx.lineWidth = 2;
          const blade = Math.abs(Math.sin((o.t ?? 0) * 40)) * 11 + 2;
          ctx.beginPath();
          ctx.moveTo(x + 2, mid - blade);
          ctx.lineTo(x + 2, mid + blade);
          ctx.stroke();
          // the light blinking at the tail
          if (Math.sin((o.t ?? 0) * 8) > 0) {
            ctx.fillStyle = "#f87171";
            ctx.shadowColor = "#f87171";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(x + o.w - 2, top - 6, 2.5, 0, TAU);
            ctx.fill();
          }
          break;
        }
        case "rock": {
          const alt = rockAlt(o);
          const cx = x + o.w / 2;
          if (alt > 0) {
            // its shadow on the road: the warning, darker as it comes down
            const k = Math.max(0, 1 - Math.min(1, o.fall ?? 0));
            ctx.shadowBlur = 0;
            ctx.fillStyle = `rgba(0,0,0,${0.3 + k * 0.4})`;
            ctx.beginPath();
            ctx.ellipse(cx, GROUND + 3, (o.w / 2) * (0.5 + k * 0.6), 5, 0, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = "#ef4444";
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur = 10;
          }
          const cy = GROUND - alt - o.h / 2;
          ctx.fillStyle = "#a8a29e";
          ctx.strokeStyle = "#f5f5f4";
          ctx.lineWidth = 2;
          ctx.beginPath();
          const pts = [0, 0.9, 1.7, 2.6, 3.5, 4.4, 5.4];
          pts.forEach((a, i) => {
            const r = (o.w / 2) * (i % 2 ? 0.85 : 1);
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * (o.h / 2) * (i % 2 ? 0.9 : 1);
            if (i) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#e7e5e4";
          ctx.fillRect(cx - 6, cy - 6, 6, 3);
          break;
        }
      }
      ctx.restore();
    };

    /** Birds (2 or 3) or a plane, coming on high up. */
    const spawnSky = (st: typeof s.current) => {
      const speed = st.speed;
      // (a little further out: room for the warning at the edge first)
      const x0 = spawnEdge(st) + Math.min(550, (speed + BIRD_VX) * SKY_WARN);
      if (wr() < PLANE_SHARE) {
        st.obstacles.push({ kind: "plane", x: x0, w: 90, h: 26, alt: wrand(...PLANE_ALT), vx: PLANE_VX, t: 0 });
        return;
      }
      const n = wr() < 0.5 ? 2 : 3;
      for (let i = 0, x = x0; i < n; i++, x += wrand(50, 90))
        st.obstacles.push({ kind: "bird", x, w: 26, h: 16, alt: wrand(...BIRD_ALT), vx: BIRD_VX, t: wrand(0, 1) });
    };

    const spawn = (st: typeof s.current) => {
      const du = st.duel;
      // a duel: this obstacle's own stream, placed by distance at the duel's speed there (the same on both phones)
      wr = du ? seeded(du.seed ^ Math.imul(++du.n, 2654435761)) : Math.random;
      const speed = du ? duelSpeed(du.nextWorld) : st.speed;
      const p = du ? Math.floor(du.nextWorld / PX_PER_POINT) : pointsOf(st);
      // fog now and then, late in the ride
      if (p >= 1000 && st.fog <= 0 && st.fogCd <= 0 && wr() < 0.12) {
        st.fog = 6;
        st.fogCd = 22;
        st.popups.push({ text: "SƯƠNG MÙ! 🌫️", x: W / 2, y: GROUND * 0.4, life: 1.6, color: "#e5e7eb" });
        if (st.gear.lamp && st.bike !== "gs1250") {
          st.cheapLamp = Math.max(st.cheapLamp, CHEAP_LAMP_FOG);
          st.popups.push({ text: "🔦 BẬT ĐÈN!", x: BX + 40, y: GROUND - 120, life: 1.2, color: "#fde047" });
        }
      }
      const pool: Exclude<ObstacleKind, "bird" | "plane">[] =
        (du ? du.nextWorld : st.dist) < 3000 ? ["cone", "cone", "tyres", "pothole"] : ["cone", "cones", "barrier", "tyres", "pothole"];
      if (p >= 200 && !st.gear.redbull) pool.push("nails"); // wide awake on Red Bull: no nails
      if (p >= 300) pool.push("water");
      if (p >= 400) pool.push("gate");
      if (p >= 500) pool.push(wr() < 0.6 ? "dog" : "buffalo");
      if (p >= 600) pool.push("truck");
      if (p >= 800) pool.push("rock");
      if (p >= CHASM_FROM && st.bike !== "dibo" && st.slingLeft <= 0 && wr() < 0.5) pool.push("chasm"); // rarer than the rest
      const kind = pool[Math.floor(wr() * pool.length)];
      const base = du ? du.nextWorld - st.dist + BX : spawnEdge(st);
      // a gate or a truck needs a clear run up: no jump still in the air, no quick pair
      const lastEnd = du ? du.lastEnd - st.dist + BX : Math.max(-Infinity, ...st.obstacles.map((o) => o.x + o.w));
      // (a crack more still: time to land and get up on the bridge)
      const x =
        kind === "chasm"
          ? Math.max(base, lastEnd + speed * 1.2 + 160)
          : kind === "gate" || kind === "truck"
            ? Math.max(base, lastEnd + speed * 0.8 + 60)
            : base;
      let extra = x - base;
      const make = (): Obstacle => {
        switch (kind) {
          case "cone":
            return { kind, x, w: 16, h: 24 };
          case "cones":
            return { kind, x, w: 36, h: 24 };
          case "barrier":
            return { kind, x, w: 34, h: 34 };
          case "tyres":
            return { kind, x, w: 26, h: wr() < 0.5 ? 24 : 36 };
          case "pothole":
            return { kind, x, w: 44, h: 0 };
          case "nails":
            return { kind, x, w: 40, h: 5, t: 0 };
          case "water":
            return { kind, x, w: Math.round(wrand(150, 240)), h: 0, mud: wr() < 0.4, t: 0 };
          case "gate":
            return { kind, x, w: 60, h: 0, top: 84 };
          case "truck":
            return { kind, x, w: 150, h: 110 };
          case "dog":
            return { kind, x, w: 30, h: 22, vx: 130, t: 0 };
          case "buffalo":
            return { kind, x, w: 56, h: 40, vx: 35, t: 0 };
          case "chasm": {
            // a crack too wide to jump, and a rope bridge over it to jump up onto
            const gap = Math.round(Math.max(700, speed * CHASM_W));
            return { kind, x, w: BRIDGE_IN + gap + BRIDGE_OUT, h: 0, top: BRIDGE_H, gap: [BRIDGE_IN, BRIDGE_IN + gap], t: 0 };
          }
          case "rock":
            // lands about 40% of the way across the screen
            return { kind, x, w: 34, h: 28, fall: Math.max(0.5, (x - (BX + 0.45 * W)) / speed) };
        }
      };
      const o = make();
      // sometimes a cone just before the gate: jump the cone, land before the bar
      if (kind === "gate" && wr() < 0.35) {
        st.obstacles.push({ kind: "cone", x, w: 16, h: 24 });
        o.x = x + speed * 0.75 + 110;
        extra += o.x - x;
      }
      st.obstacles.push(o);
      // over the crack, a few bá khí along the bridge
      if (o.kind === "chasm" && o.gap && !du)
        for (let i = 0; i < 3; i++)
          st.pickups.push({ kind: "orb", x: o.x + (o.gap[0] + o.gap[1]) / 2 + (i - 1) * 40, y: BRIDGE_H + 30, t: i * 0.3 });
      // now and then something to pick up above it, just in reach of a jump: bá khí, rarer a magnet or a magnifier
      // (none on foot: bá khí only shows up once Vinh has handed over a ride)
      if (o.kind !== "gate" && o.kind !== "rock" && o.kind !== "chasm" && st.bike !== "dibo") {
        const r = wr();
        const orb = du ? 0 : ORB_CHANCE * (st.convoy ? CONVOY_BK : 1); // a convoy finds less… (a duel: no bá khí)
        const rider = st.convoy && st.convoy.bikes.length < CONVOY_MAX ? RIDER_CHANCE : 0; // … and riders to pick up
        const first = rider > 0 && st.firstRider;
        st.firstRider = false;
        // the items, each with its own chance, after bá khí and riders
        let item: ItemKind | null = null;
        for (let k = 0, at = orb + rider; k < ITEM_KINDS.length && !item; k++) {
          at += ITEMS[ITEM_KINDS[k]].chance;
          if (r < at) item = ITEM_KINDS[k];
        }
        // the bad ones only from BAD_FROM points on; under the pact only the bad ones (no good ones)
        if (item && isBad(item) ? p < BAD_FROM : st.gear.pact) item = null;
        if (du && item === "fine") item = null; // (no bá khí to be fined in a duel)
        const kind = first ? "rider" : r < orb ? "orb" : r < orb + rider ? "rider" : item;
        const x0 = o.x + o.w / 2;
        const y0 = o.h + wrand(70, 100);
        // bá khí in a pair over the obstacle (a little arc if there were more), the rest alone
        if (kind === "orb")
          for (let i = 0; i < ORBS; i++) {
            const off = i - (ORBS - 1) / 2;
            st.pickups.push({ kind, x: x0 + off * 26, y: y0 + 12 - Math.abs(off) * 12, t: i * 0.3 });
          }
        else if (kind === "rider" && !first) {
          // after the first one riders come in twos (20%) or threes (5%) too, in a little arc like bá khí
          const q = wr();
          const n = q < RIDERS_3 ? 3 : q < RIDERS_3 + RIDERS_2 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const off = i - (n - 1) / 2;
            st.pickups.push({ kind, x: x0 + off * 30, y: y0 + 12 - Math.abs(off) * 12, t: i * 0.3 });
          }
        } else if (kind) st.pickups.push({ kind, x: x0, y: y0, t: 0 });
      }
      // room to land and jump again, more at speed; sometimes a quick pair
      // (nothing at all on or round the bridge)
      const after =
        kind === "chasm"
          ? speed * wrand(1.3, 1.7)
          : kind === "truck" || kind === "gate"
            ? speed * wrand(1.1, 1.6)
            : speed * wrand(0.75, 1.5) + (wr() < 0.15 ? -speed * 0.25 : 120);
      st.nextAt = after + extra + Math.max(0, o.w - 30);
      if (du) {
        du.nextWorld += st.nextAt;
        du.lastEnd = o.x + o.w - BX + st.dist;
      }
    };

    /** A bad one caught: knocked away by a shield, undone by the shop's item against it, or on for its time. */
    const catchBad = (st: typeof s.current, k: ItemKind, at: { x: number; y: number }) => {
      const it = ITEMS[k];
      const off = (why: string) => st.popups.push({ text: `${it.icon} ${why}`, ...at, life: 1.2, color: "#86efac" });
      if (st.guard > 0) return off("KHIÊN CHẶN!");
      if (k === "drunk" && st.gear.redbull) return off(`${SHOP.redbull.icon} TỈNH TÁO!`);
      if (k === "soft" && st.gear.michelin) return off(`${SHOP.michelin.icon} LỐP XỊN!`);
      if (k === "fine" && st.gear.insure && st.insureCd <= 0 && !st.convoy) {
        st.insureCd = INSURE_COOLDOWN; // (a claim: the insurance pays the fine)
        return off(`${SHOP.insure.icon} BẢO HIỂM NỘP PHẠT!`);
      }
      const time = k === "ic" && st.gear.motul ? IC_MOTUL_TIME : it.time;
      st[k] = Math.max(st[k], time);
      if (k === "soft") st.flipping = false;
      st.popups.push({ text: `${it.icon} ${it.name} ${time}s`, ...at, life: 1.3, color: "#fca5a5" });
      st.shake = Math.max(st.shake, 0.15);
      sfx.hiss();
      buzz(50);
    };

    const frame = (now: number) => {
      const real = Math.max(0, Math.min((now - last) / 1000, 1 / 30));
      last = now;
      const st = s.current;
      // paused, or counting down back into the run: the world stands still (and is still drawn)
      if (st.resume > 0) {
        const before = Math.ceil(st.resume);
        st.resume = Math.max(0, st.resume - real);
        const left = Math.ceil(st.resume);
        if (left !== before) {
          setPauseUi(left > 0 ? left : "off");
          if (left > 0) sfx.ready();
        }
      }
      const dt = st.paused || st.resume > 0 ? 0 : real;
      const sk = MOTO_SKILLS[st.bike];
      const on = st.active > 0;
      const lamp = st.bike === "gs1250" && on;
      const quizTime = st.gear.redbull ? REDBULL_QUIZ_TIME : QUIZ_TIME;

      /* ---- update ---- */
      const kim = st.kim;
      if (st.phase === "playing" && kim) {
        // Kim Anh's visit: the world stands still for her
        kim.t += dt;
        const home = BX + 130;
        if (kim.stage === "in") {
          kim.x = W + 40 + (home - W - 40) * Math.min(1, kim.t / KIM_IN);
          if (kim.t >= KIM_IN) {
            kim.stage = "ask";
            kim.t = 0;
            kim.left = quizTime + (kim.quiz?.kind === "cups" ? cupShow(kim.quiz) : 0); // (the clock starts once the cups stop)
            setQuiz(kim.quiz ?? null);
            sfx.ready();
            buzz(40);
          }
        } else if (kim.stage === "gift") {
          if (kim.t >= GIFT_TIME) {
            kim.stage = "out";
            kim.t = 0;
          }
        } else if (kim.stage === "pick") {
          kim.left -= dt;
          quizBar.current?.style.setProperty("width", `${Math.max(0, kim.left / PICK_TIME) * 100}%`);
          if (kim.left <= 0) takeGift(null);
        } else if (kim.stage === "ask") {
          kim.left -= dt;
          quizBar.current?.style.setProperty("width", `${Math.min(1, Math.max(0, kim.left / quizTime)) * 100}%`);
          if (kim.left <= 0) answer(null);
        } else if (kim.stage === "punch") {
          kim.x = home + (BX + 50 - home) * Math.min(1, kim.t / KIM_LUNGE);
          if (!kim.hit && kim.t >= KIM_LUNGE) {
            kim.hit = true;
            st.shake = 0.35;
            st.popups.push({ text: "BỐP! 👊", x: BX + 30, y: GROUND - 110, life: 1.2, color: kim.who === "vinh" ? "#7dd3fc" : "#f472b6" });
            if (kim.who === "vinh") {
              // every point gone: the run starts again from nothing (on the ride that comes next)
              Object.assign(st, { dist: 0, bonus: 0, tricks: 0, speed: SPEED_MIN, nextQuiz: QUIZ_EVERY, nextAt: 600 });
              setTricks(0);
              st.popups.push({ text: "BAY HẾT ĐIỂM! 💸", x: BX + 40, y: GROUND - 140, life: 1.8, color: "#f87171" });
            } else {
              st.bonus -= QUIZ_PENALTY;
              st.popups.push({ text: `−${QUIZ_PENALTY}`, x: BX + 10, y: GROUND - 140, life: 1.6, color: "#f87171" });
            }
            burst(st, BX + 20, GROUND - 60, ["#fde047", "#f472b6", "#f8fafc"], 18);
            sfx.crash();
            buzz([80, 40, 120]);
          }
          if (kim.t >= KIM_LUNGE + FLY + 0.15 && kim.who === "vinh") {
            // down from the sky… onto a ride: Vinh's present, at random (the skill fresh)
            const prize = kim.prize ?? randomRide();
            kim.stage = "gift";
            kim.t = 0;
            st.bike = prize;
            st.cd = 0;
            st.active = 0;
            st.shield = 0;
            setRiding(prize);
            st.popups.push({
              text: `🎁 NHẬN XE ${MOTO_BIKES[prize].toUpperCase()}!`,
              x: W / 2,
              y: GROUND - 150,
              life: 1.6,
              color: "#7dd3fc",
            });
            // … and, to make up for the punch, two different items at random (none under the devil's pact)
            if (!st.gear.pact) {
              const two = [...GOOD_KINDS].sort(() => Math.random() - 0.5).slice(0, 2);
              for (const k of two) grant(st, k);
              st.popups.push({
                text: `BỒI THƯỜNG: ${two.map((k) => `${ITEMS[k].icon} ${ITEMS[k].name}`).join(" + ")}`,
                x: W / 2,
                y: GROUND - 120,
                life: 2.2,
                color: "#fde68a",
              });
            }
            burst(st, BX, GROUND - 40, ["#7dd3fc", "#fde047", "#f8fafc"], 24);
            sfx.trick();
          } else if (kim.t >= KIM_LUNGE + FLY + 0.15) {
            kim.stage = "out";
            kim.t = 0;
          }
        } else {
          kim.x += (W + 80 - kim.x) * Math.min(1, dt * 6);
          if (kim.t >= KIM_OUT) {
            // a walker meets Vinh next
            st.kim =
              kim.who === "kim" && st.bike === "dibo"
                ? { who: "vinh", stage: "in", t: 0, x: W + 40, quiz: VINH_ASKS, left: 0, hit: false, prize: randomRide() }
                : null;
          }
        }
        sfx.engine(0);
        const p = pointsOf(st);
        if (p !== shownScore) {
          shownScore = p;
          setScore(p);
        }
      } else if (st.phase === "playing") {
        const bonus0 = st.bonus; // (for the x2)
        const earn0 = st.earn;
        // the rain of bá khí: every obstacle on the road turns into 5 of them, low enough to ride through
        if (st.rain > 0) {
          for (const o of st.obstacles) {
            if (o.gone) continue;
            o.gone = true;
            const cx = o.x + o.w / 2;
            if (o.x < W / st.zoom) burst(st, cx, GROUND - Math.max(o.h, 10) / 2, ["#c4b5fd", "#fde68a"], 8, 0.5);
            for (let i = 0; i < 5; i++)
              st.pickups.push({ kind: "orb", x: cx + (i - 2) * 22, y: 26 + (2 - Math.abs(i - 2)) * 10, t: i * 0.2, v: RAIN_BK });
          }
          if (Math.random() < 0.7)
            st.particles.push({
              x: rand(0, W / st.zoom),
              y: rand(0, GROUND * 0.5),
              vx: -60,
              vy: 360,
              life: 0.7,
              max: 0.7,
              size: 2,
              color: "#c4b5fd",
            });
        }
        // the skill's clocks run in real time, whatever the speed of the world
        if (st.cd > 0 && st.ic <= 0) {
          // (the IC broken: it stands still)
          st.cd = Math.max(0, st.cd - dt);
          if (st.cd === 0) {
            sfx.ready();
            buzz(25);
          }
        }
        if (st.active > 0) {
          st.active = Math.max(0, st.active - dt);
          if (st.active === 0) st.shield = 0;
        }
        st.fog = Math.max(0, st.fog - dt);
        st.fogCd = Math.max(0, st.fogCd - dt);
        for (const k of ITEM_KINDS) st[k] = Math.max(0, st[k] - dt);
        // drunk: the jump pressed a moment ago (if still on something to jump from)
        if (st.lateJump >= 0) {
          st.lateJump -= dt;
          if (st.lateJump < 0 && st.y <= st.floor + 0.5 && st.vy <= 0) jump(st.mud > 0 ? MUD_JUMP : 1);
        }
        st.cheapLamp = Math.max(0, st.cheapLamp - dt);
        st.insureCd = Math.max(0, st.insureCd - dt);
        st.immortal = Math.max(0, st.immortal - dt);
        st.stomp = Math.max(0, st.stomp - dt);

        const gdt = dt * (st.bike === "rebel300" && on ? 0.6 : 1); // the world's time
        // the bicycle's skill, or on foot (up to the first thousand: then comes a ride)
        const ghost = (st.bike === "bicycle" && on) || st.bike === "dibo";
        const ducking = st.bike === "r15" && on;
        const wheelieRide = st.bike === "mt15" && on;
        st.mud = Math.max(0, st.mud - gdt);
        st.flat = Math.max(0, st.flat - gdt);
        // on foot nothing stops you, so it goes faster still, and much faster sprinting: Kim Anh in ~30 s at best
        const walk = st.bike === "dibo" ? (on ? WALK_SPRINT : WALK_PACE) : 1;
        const pace = (st.mud > 0 ? MUD_SLOW : 1) * (st.flat > 0 ? FLAT_SLOW : 1) * (st.bike === "bicycle" && on ? BICYCLE_CARRY : 1) * walk;
        // day and night (the cheap lamp comes on as night falls); no speeding up at night
        st.dayT += dt; // (it stands still while paused, and while Kim Anh is there)
        const isNight = st.dayT % (DAY_LENGTH + NIGHT_LENGTH) >= DAY_LENGTH;
        if (isNight && !st.isNight && st.gear.lamp && st.bike !== "gs1250") {
          st.cheapLamp = Math.max(st.cheapLamp, CHEAP_LAMP_NIGHT);
          st.popups.push({ text: "🔦 BẬT ĐÈN!", x: BX + 40, y: GROUND - 120, life: 1.2, color: "#fde047" });
        }
        st.isNight = isNight;
        if (st.duel)
          st.speed = duelSpeed(st.dist); // (a duel: by distance, the same for both)
        else if (!isNight && pointsOf(st) >= FAST_FROM) st.speed = Math.min(SPEED_MAX, st.speed + SPEED_GAIN * gdt);
        let dx = st.speed * pace * gdt;
        if (st.sling > 0) {
          // pulling back: the world waits
          dx = 0;
          st.sling = Math.max(0, st.sling - gdt);
          if (st.sling === 0) {
            st.popups.push({ text: "PHÓNG! 🚀", x: BX + 60, y: GROUND - 120, life: 1.2, color: "#fde68a" });
            st.shake = 0.3;
            sfx.skill("xr190l");
            buzz(60);
          }
        } else if (st.slingLeft > 0) {
          // flung along the road: fast, slowing down to the road's own speed at the end
          const v = st.speed + (SLING_V - st.speed) * Math.min(1, st.slingLeft / SLING_EASE);
          dx = Math.min(st.slingLeft, v * gdt);
          st.slingLeft -= dx;
          st.y = 0;
          st.vy = 0;
          if (Math.random() < 0.8)
            st.particles.push({
              x: BX - 30,
              y: GROUND - rand(5, 50),
              vx: -900,
              vy: 0,
              life: 0.25,
              max: 0.25,
              size: rand(1.5, 3),
              color: "#fde68a",
            });
        }
        if (st.slingX > -200) st.slingX -= dx;
        st.dist += dx;
        st.scroll += dx;
        st.spin += dx / 12;
        if (ducking || (st.bike === "dibo" && on)) st.bonus += (dx / PX_PER_POINT) * 0.5;
        if (wheelieRide) st.bonus += (dx / PX_PER_POINT) * 0.3; // the MT-15 up on the back wheel: +30%
        if (lamp && st.isNight) st.bonus += (dx / PX_PER_POINT) * GS_NIGHT; // the GS's lamp on in the dark

        // jump (from the road, or a truck's top, a bridge: off its end the ride falls)
        st.floor = floorOf(st);
        const g = st.holding && st.vy > 0 ? GRAVITY * HOLD_GRAVITY : GRAVITY;
        if (st.holding && st.vy > 0 && st.y > st.floor) st.holdT += gdt;
        if (st.convoy) {
          st.trail.push({ d: st.dist, y: st.y, rot: st.rot });
          while (st.trail.length > 2 && st.trail[1].d < st.dist - FOLLOW_FIRST - FOLLOW_STEP * CONVOY_MAX) st.trail.shift();
        }
        if (st.fly > 0) {
          // the bamboo propeller: no gravity, up high, down low while the finger is down; when it stops, the ride falls
          const to = st.holding ? FLY_LOW : FLY_HIGH;
          st.y += Math.sign(to - st.y) * Math.min(Math.abs(to - st.y), FLY_SPEED * gdt);
          st.vy = st.fly <= gdt ? -1 : 0;
          st.holdT = 0;
          st.rot += (Math.max(-0.15, Math.min(0.15, (to - st.y) / 400)) - st.rot) * Math.min(1, gdt * 6);
        } else if (st.y > st.floor || st.vy > 0) {
          st.vy -= g * gdt;
          st.y += st.vy * gdt;
          if (st.flipping) {
            st.rot += (TAU / FLIP_TIME) * gdt;
            if (st.rot >= TAU) {
              st.rot -= TAU;
              st.flips++;
              // another one pressed for while this one turned: on it goes (if there's still air under it)
              st.flipping = st.flipNext && st.y > st.floor + 12 && st.guard <= 0 && st.soft <= 0;
              st.flipNext = false;
              if (st.flipping) sfx.flip();
            }
          } else {
            // bốc đầu on the way up, nose down on the way down (the MT-15 on its skill stays up on the back wheel)
            const target = wheelieRide ? 0.5 : Math.max(-0.3, Math.min(0.5, st.vy / 1500));
            st.rot += (target - st.rot) * Math.min(1, gdt * 8);
          }
          if (st.y <= st.floor) {
            st.y = st.floor;
            st.vy = 0;
            st.stomp = Math.min(st.stomp, 0.2); // (still stamping what it lands on)
            // every flip lands safely: one still turning as the wheels touch counts too, the ride snaps upright
            if (st.flipping) {
              st.flipping = false;
              st.flips++;
            }
            st.flipNext = false;
            for (let i = 0; i < 8; i++) {
              st.particles.push({
                x: BX - 20,
                y: GROUND - st.y,
                vx: rand(-160, -40),
                vy: rand(-90, -20),
                life: 0.4,
                max: 0.4,
                size: rand(2, 4),
                color: "#a8a29e",
              });
            }
            // a held (higher) jump, not a tap: +1 bá khí
            if (st.holdT >= HELD_JUMP) {
              st.earn += HELD_JUMP_BK;
              st.popups.push({ text: `+${HELD_JUMP_BK} ${BK}`, x: BX - 10, y: GROUND - 60, life: 0.7, color: "#c4b5fd" });
            }
            st.holdT = 0;
            if (st.flips > 0) {
              const fp = st.gear.michelin ? MICHELIN_FLIP_POINTS : FLIP_POINTS; // Michelin tyres
              const gain = fp * st.flips + (st.flips > 1 ? fp : 0);
              st.bonus += gain;
              // … and bá khí for each flip (more on Michelin tyres)
              const bk = (st.gear.michelin ? MICHELIN_FLIP_BK : FLIP_BK) * st.flips;
              st.earn += bk;
              st.popups.push({ text: `+${bk} ${BK}`, x: BX + 10, y: GROUND - 120, life: 1.1, color: "#c4b5fd" });
              st.tricks += st.flips;
              setTricks(st.tricks);
              st.popups.push({
                text: `${st.flips > 1 ? `NHÀO LỘN x${st.flips}` : "NHÀO LỘN"}! +${gain}`,
                x: BX + 10,
                y: GROUND - 90,
                life: 1.1,
              });
              st.wheelie = 0.7;
              sfx.trick();
              buzz(40);
            }
            st.rot = st.flips > 0 ? 0.05 : 0;
            st.flips = 0;
          }
        } else if (wheelieRide) {
          // the MT-15's long wheelie
          st.rot = 0.5 + Math.sin(now / 90) * 0.04;
        } else if (st.wheelie > 0) {
          // landing celebration: up on the back wheel
          st.wheelie -= gdt;
          st.rot = Math.sin(Math.max(0, st.wheelie / 0.7) * Math.PI) * 0.45;
        } else st.rot = 0;

        // the Exciter's skill: whatever comes on screen turns into a dog, big or small, to be caught (not the crack)
        if (st.bike === "exciter" && on)
          for (const o of st.obstacles) {
            if (o.gone || o.flee || o.kind === "chasm" || o.x > W / st.zoom) continue;
            o.gone = true;
            st.dogs.push({ x: o.x + o.w / 2, big: Math.random() < EXCITER_DOGS, t: 0 });
            burst(st, o.x + o.w / 2, GROUND - 20, ["#fde68a", "#f8fafc"], 8, 0.5);
          }

        // obstacles
        st.nextAt -= dx;
        // (none while the view zooms; none as a slingshot's fling slows down, so the road is clear where it lands)
        const landing = st.slingLeft > 0 && st.slingLeft < SLING_EASE + spawnEdge(st);
        const du = st.duel;
        if (du) {
          // a duel: each obstacle at its place on the road, as it comes into view
          while (st.dist + spawnEdge(st) - BX >= du.nextWorld) spawn(st);
          // … and the birds by distance too, each flock its own stream
          if (!du.skyAt) du.skyAt = SKY_FROM * PX_PER_POINT;
          if (st.dist >= du.skyAt) {
            wr = seeded(du.seed ^ 0x5bd1e995 ^ Math.imul(++du.skyN, 2246822519));
            if (du.skyN > 1) spawnSky(st);
            du.skyAt += wrand(...SKY_EVERY) * duelSpeed(du.skyAt);
          }
        } else {
          if (landing) st.nextAt = Math.max(st.nextAt, st.speed);
          else if (st.nextAt <= 0 && Math.abs(st.zoom - st.zoomTo) < 0.01) spawn(st);
          if (pointsOf(st) >= SKY_FROM && (st.nextSky -= gdt) <= 0) {
            wr = Math.random;
            st.nextSky = rand(...SKY_EVERY);
            spawnSky(st);
          }
        }
        // fuel: the road drinks it; a can now and then (not over a truck or the crack, where the ride rides high)
        const road = st.dist / PX_PER_POINT;
        if (NO_FUEL.has(st.bike) || st.sling > 0 || st.slingLeft > 0 || st.duel) {
          // (none drunk while flung, and no can on the way: the first comes a tank's gap after landing)
          if (NO_FUEL.has(st.bike)) st.fuel = 1;
          st.nextFuel = road + FUEL_TANK * FUEL_GAP;
        } else {
          st.fuel = Math.max(0, st.fuel - dx / PX_PER_POINT / FUEL_TANK);
          if (road >= st.nextFuel) {
            const x = spawnEdge(st);
            const high = st.obstacles.some(
              (o) => !o.gone && (o.kind === "truck" || o.kind === "chasm") && o.x < x + 60 && o.x + o.w > x - 60,
            );
            if (high) st.nextFuel = road + 15;
            else {
              st.pickups.push({ kind: "fuel", x, y: FUEL_Y, t: 0 });
              st.nextFuel = road + FUEL_TANK * FUEL_GAP;
            }
          }
          if (st.fuel <= 0) die(tankOf(st.bike).out);
        }
        for (const o of st.obstacles) {
          o.t = (o.t ?? 0) + gdt;
          o.x -= dx + (o.flee ? -(st.speed + 260) : (o.vx ?? 0)) * gdt;
          if (o.fall) {
            o.fall = Math.max(0, o.fall - gdt);
            if (o.fall === 0 && !o.gone && o.x < W) {
              // the rock hits the road
              st.shake = Math.max(st.shake, 0.12);
              burst(st, o.x + o.w / 2, GROUND, DEBRIS.rock, 10, 0.5);
              sfx.thud();
            }
          }
        }
        st.obstacles = st.obstacles.filter((o) => !o.gone && o.x + o.w > -20 && o.x < spawnEdge(st) + 600);

        /** Something hard in the way: the skills may save the ride. */
        const hit = (o: Obstacle, why: string) => {
          if (ghost || st.immortal > 0) return;
          if (st.stomp > 0) {
            // down from the TFX's double jump: stamped to bits, bá khí for it
            breakFor(st, o, STOMP_BK);
            st.shake = Math.max(st.shake, 0.12);
            sfx.smash();
            return;
          }
          if (wheelieRide && (o.kind === "cone" || o.kind === "cones")) {
            // the MT-15 up on its back wheel: the front wheel knocks the little cones over
            scatter(st, o);
            st.popups.push({ text: "GẠT! 🔥", x: o.x + o.w / 2, y: GROUND - 60, life: 0.8, color: sk.color });
            sfx.smash();
            return;
          }
          if (st.bike === "exciter" && o.kind === "dog") {
            // (on the Exciter, always)
            // into the bag
            o.gone = true;
            st.earn += DOG_SMALL;
            st.popups.push({ text: `+${DOG_SMALL} ${BK} 🐕`, x: o.x + o.w / 2, y: GROUND - 60, life: 1, color: sk.color });
            sfx.yelp();
            return;
          }
          if ((st.bike === "tractor" || ducking) && on && SMASHABLE.has(o.kind)) {
            // the tractor ploughs through, the R15 lying flat on the tank smashes through too
            scatter(st, o);
            if (st.bike === "tractor") {
              st.earn += TRACTOR_BK;
              st.popups.push({ text: `+${TRACTOR_BK} ${BK}`, x: o.x + o.w / 2, y: GROUND - o.h - 30, life: 0.9, color: "#c4b5fd" });
            } else {
              st.bonus += 5;
              st.popups.push({ text: "+5 💥", x: o.x + o.w / 2, y: GROUND - o.h - 30, life: 0.9, color: sk.color });
            }
            st.shake = Math.max(st.shake, 0.1);
            sfx.smash();
            return;
          }
          if (st.guard > 0) {
            // the shield: whatever it is goes flying (or is gone through)
            if (SMASHABLE.has(o.kind)) scatter(st, o);
            else o.safe = true;
            st.popups.push({ text: "BỐP! 🛡️", x: o.x + o.w / 2, y: GROUND - Math.max(o.h, 30) - 30, life: 0.8, color: "#7dd3fc" });
            st.waves.push({ x: BX + 20, y: GROUND - st.y - 30, r: 24, life: 0.35, color: "#38bdf8" });
            st.shake = Math.max(st.shake, 0.12);
            sfx.smash();
            return;
          }
          if (st.shield > 0) {
            st.shield--;
            if (st.shield === 0) st.active = 0;
            if (SMASHABLE.has(o.kind)) scatter(st, o);
            else o.safe = true;
            st.popups.push({
              text: st.shield > 0 ? `KHUNG THÉP ĐỠ! 🛡️ (còn ${st.shield})` : "KHUNG THÉP ĐỠ! 🛡️",
              x: BX + 50,
              y: GROUND - st.y - 100,
              life: 1.2,
              color: sk.color,
            });
            st.waves.push({ x: BX, y: GROUND - st.y - 30, r: 30, life: 0.4, color: sk.color });
            st.shake = 0.25;
            sfx.clang();
            buzz(80);
            return;
          }
          if (st.gear.insure && st.insureCd <= 0 && !st.convoy) {
            // the insurance pays: nothing happened (but a jolt), and it needs a while before the next claim
            st.insureCd = INSURE_COOLDOWN;
            if (SMASHABLE.has(o.kind)) scatter(st, o);
            else o.safe = true;
            st.popups.push({ text: `${SHOP.insure.icon} BẢO HIỂM ĐỀN!`, x: BX + 50, y: GROUND - st.y - 100, life: 1.3, color: "#86efac" });
            st.shake = 0.3;
            sfx.clang();
            buzz(80);
            return;
          }
          if (st.convoy) {
            // leading a convoy: the last ride drops out (the leader goes last: then it's over)
            const c = st.convoy;
            if (c.bikes.length <= 1) {
              die(`${why} Đoàn tan rã! 🚩`);
              return;
            }
            const lost = c.bikes.pop()!;
            if (SMASHABLE.has(o.kind)) scatter(st, o);
            else o.safe = true;
            st.popups.push({ text: `${why} ${MOTO_BIKES[lost]} rớt khỏi đoàn`, x: W / 2, y: GROUND - 150, life: 1.6, color: "#fca5a5" });
            burst(st, BX - FOLLOW_FIRST - FOLLOW_STEP * (c.bikes.length - 1), GROUND - 20, ["#f97316", "#fde68a"], 18);
            st.shake = 0.35;
            sfx.crash();
            buzz([120, 50, 120]);
            st.immortal = DROP_SAFE;
            setTeam([...c.bikes]);
            return;
          }
          die(why);
        };

        // collisions (the ride as a box, a little forgiving)
        const tall = (ducking ? DUCK_H : RIDER_H) * SCALE;
        const left = BX - 30 * SCALE;
        const right = BX + 30 * SCALE;
        const bottom = GROUND - st.y;
        const grounded = st.y < 1;
        const flung = st.slingLeft > 0;
        for (const o of st.obstacles) {
          if (o.safe || o.flee || o.gone) continue;
          if (o.x + o.w < left + 6 || o.x > right - 6) continue;
          if (flung) {
            // flung by the slingshot: everything on the road in the way smashed, bá khí for each (not what flies over it)
            if (o.kind !== "chasm" && o.kind !== "bird" && o.kind !== "plane") {
              breakFor(st, o, SLING_BK);
              st.shake = Math.max(st.shake, 0.1);
            }
            continue;
          }
          switch (o.kind) {
            case "pothole":
              // only a wheel on the ground over the hole falls in
              if (grounded && !wheelieRide && o.x + 6 < BX && o.x + o.w - 6 > BX - 4) hit(o, CRASH.pothole!);
              break;
            case "water":
              if (grounded && !ghost && st.guard <= 0 && o.x < BX + 10 && o.x + o.w > BX - 10) {
                // the CL500's skill comes on by itself, wading in (when it's ready)
                if (st.bike === "cl500" && !o.hit && st.active <= 0 && st.cd <= 0 && st.ic <= 0) {
                  st.cd = sk.cooldown;
                  st.active = sk.duration;
                  sfx.skill(st.bike);
                  st.popups.push({ text: `${sk.icon} ${sk.name.toUpperCase()}!`, x: BX + 60, y: GROUND - 100, life: 1.2, color: sk.color });
                }
                const wade = st.bike === "cl500" && st.active > 0;
                const dry = wheelieRide || wade;
                if (!o.hit) {
                  o.hit = true;
                  sfx.splash();
                  if (wade) {
                    st.bonus += 5;
                    st.earn += CL500_SPLASH_BK;
                    st.popups.push({ text: `+5 🌊 +${CL500_SPLASH_BK} ${BK}`, x: BX + 30, y: GROUND - 90, life: 0.9, color: sk.color });
                    // the CL500 wading through: every item on now starts afresh
                    const fresh = GOOD_KINDS.filter((k) => st[k] > 0);
                    for (const k of fresh) grant(st, k);
                    if (fresh.length)
                      st.popups.push({
                        text: `🔄 ${fresh.map((k) => ITEMS[k].icon).join(" ")} MỚI TINH`,
                        x: BX + 40,
                        y: GROUND - 120,
                        life: 1.2,
                        color: "#67e8f9",
                      });
                  } else if (!dry) st.popups.push({ text: o.mud ? "Sa lầy! 🐌" : "Lội nước! 🐌", x: BX + 40, y: GROUND - 90, life: 0.9 });
                }
                if (!dry) st.mud = 2;
                if (Math.random() < 0.6) {
                  const c = o.mud ? "#b45309" : "#7dd3fc";
                  st.particles.push({
                    x: BX - 20,
                    y: GROUND,
                    vx: rand(-140, 40),
                    vy: rand(-260, -80),
                    life: 0.5,
                    max: 0.5,
                    size: rand(2, 4),
                    color: c,
                  });
                }
              }
              break;
            case "nails":
              if (grounded && !ghost && !o.hit) {
                o.hit = true;
                if (st.guard > 0) break; // the shield sweeps the nails away
                if (st.bike === "cl500" && on) {
                  st.bonus += 5;
                  st.popups.push({ text: "+5 📌", x: BX + 30, y: GROUND - 90, life: 0.9, color: sk.color });
                } else if (st.bike !== "bicycle" && !wheelieRide) {
                  st.flat = 3;
                  st.popups.push({ text: "Thủng lốp! 🐌", x: BX + 40, y: GROUND - 90, life: 1 });
                  sfx.hiss();
                  buzz(60);
                }
              }
              break;
            case "gate":
              // (flying well over the bar and its sign is fine)
              if (!ducking && st.y + tall > (o.top ?? 84) && !(st.fly > 0 && st.y > (o.top ?? 84) + 30)) hit(o, CRASH.gate!);
              break;
            case "rock": {
              const rb = GROUND - rockAlt(o);
              if (rb > bottom - tall + 4 && rb - o.h < bottom - 5) hit(o, CRASH.rock!);
              break;
            }
            case "truck":
              // into the side of the box or the cab; up on top is fine, and off the end
              for (const [a, b, h] of tops(o)) if (a < right - 6 && b > left + 6 && st.y < h - STEP) hit(o, CRASH.truck!);
              break;
            case "bird":
            case "plane": {
              // up in the sky: only a ride that high meets it
              const ob = GROUND - (o.alt ?? 0);
              if (ob - o.h < bottom - 4 && ob > bottom - tall + 6) hit(o, CRASH[o.kind]!);
              break;
            }
            case "chasm":
              // down in the crack: the bridge was the way over (no shield, no insurance holds anyone up)
              if (grounded && !ghost && st.immortal <= 0 && overCrack(st)) die(CRASH.chasm!);
              break;
            default:
              if (bottom > GROUND - o.h + 5) hit(o, CRASH[o.kind] ?? "Đâm rồi! 💥");
          }
          if (st.phase !== "playing") break;
        }

        // pickups: caught inside the ride's box (a magnet pulls the bá khí on screen to it)
        const view = W / st.zoom;
        for (const pk of st.pickups) {
          pk.t += gdt;
          pk.x -= dx;
          if (st.phase !== "playing" || pk.got) continue;
          if ((st.magnet > 0 || flung) && pk.kind === "orb" && pk.x < view && pk.x > BX - 40) {
            // (a magnet, or flung by the slingshot: every bá khí on screen flies to the ride)
            const ax = BX - pk.x;
            const ay = st.y + tall / 2 - pk.y;
            const d = Math.hypot(ax, ay) || 1;
            const v = Math.min(d, (flung ? 5000 : 1100) * dt); // (much faster flung: it keeps up)
            pk.x += (ax / d) * v;
            pk.y += (ay / d) * v;
          }
          if (pk.x > left - 14 && pk.x < right + 14 && pk.y > st.y - 14 && pk.y < st.y + tall + 14) {
            pk.got = true;
            const at = { x: BX + 30, y: GROUND - st.y - 90 };
            if (pk.kind === "orb") {
              const v = pk.v ?? COIN;
              st.earn += v;
              st.popups.push({ text: `+${v * (st.double > 0 ? 2 : 1)} ${BK}`, ...at, life: 0.9, color: "#c4b5fd" });
              burst(st, BX + 10, GROUND - pk.y, ["#c4b5fd", "#fde68a"], 8, 0.5);
              sfx.coin();
            } else if (pk.kind === "rider") {
              // a rider joins the convoy, on a ride at random (when it's full, they wave it by)
              const c = st.convoy;
              if (c && c.bikes.length < CONVOY_MAX) {
                const nb = c.pool[Math.floor(Math.random() * c.pool.length)];
                c.bikes.push(nb);
                setTeam([...c.bikes]);
                st.popups.push({ text: `🙋 +1 ${MOTO_BIKES[nb]} VÀO ĐOÀN`, ...at, life: 1.3, color: "#86efac" });
                burst(st, BX - FOLLOW_FIRST, GROUND - 30, ["#86efac", "#fde68a"], 12, 0.6);
                sfx.item();
              }
            } else if (pk.kind === "fuel") {
              st.fuel = 1;
              st.popups.push({ text: tankOf(st.bike).full, ...at, life: 1.1, color: "#fca5a5" });
              sfx.item();
            } else if (isBad(pk.kind)) {
              if (!flung) catchBad(st, pk.kind, at); // (flung past it, too fast to catch anything)
            } else {
              grant(st, pk.kind);
              const it = ITEMS[pk.kind];
              st.popups.push({ text: `${it.icon} ${it.name} +${it.time}s`, ...at, life: 1.3, color: "#fde68a" });
              sfx.item();
            }
          }
        }
        st.pickups = st.pickups.filter((pk) => !pk.got && pk.x > -30);
        for (const sg of st.signs) sg.x -= dx;
        st.signs = st.signs.filter((sg) => sg.x > -120);

        // the Exciter's roadside dogs: caught on the way past
        if (st.bike === "exciter" && !st.duel) {
          st.nextDog -= dx;
          if (st.nextDog <= 0) {
            st.dogs.push({ x: view + 40, big: Math.random() < 0.3, t: 0 });
            // about one every 4 s, 10 bá khí on average: ~150 a minute on the Exciter
            st.nextDog = (st.speed * rand(2.5, 5.5)) / (st.convoy ? CONVOY_BK : 1);
          }
        }
        for (const d of st.dogs) {
          d.t += gdt;
          if (d.got) continue;
          d.x -= dx + 30 * gdt; // trotting towards the ride
          if (d.x < BX + 16 && st.phase === "playing") {
            d.got = true;
            d.t = 0;
            const n = d.big ? DOG_BIG : DOG_SMALL;
            st.earn += n;
            st.popups.push({ text: `+${n} ${BK} 🐕`, x: BX + 20, y: GROUND - st.y - 80, life: 0.9, color: "#93c5fd" });
            sfx.yelp();
          }
        }
        st.dogs = st.dogs.filter((d) => (d.got ? d.t < 0.6 : d.x > -40));

        // exhaust puffs
        if (st.y <= st.floor + 0.5 && st.bike !== "dibo" && Math.random() < 0.5) {
          const [rw] = wheelsOf(st.bike);
          st.particles.push({
            x: BX + (rw.x - 8) * SCALE,
            y: GROUND - 10,
            vx: rand(-120, -60),
            vy: rand(-30, -5),
            life: 0.5,
            max: 0.5,
            size: rand(2, 4),
            color: "#71717a",
          });
        }
        // every thousand points, Kim Anh steps onto the road with a sum (once the ride is on the road)
        // leading a convoy: no Kim Anh, a province crossed every 500 points instead (63, Hà Giang to Cà Mau, then round again)
        if (st.convoy && st.phase === "playing" && pointsOf(st) >= st.nextPlace) {
          st.nextPlace += PLACE_EVERY;
          st.place++;
          const name = PROVINCES[(st.place - 1) % PROVINCES.length];
          const lap = Math.floor((st.place - 1) / PROVINCES.length);
          st.signs.push({ x: W / st.zoom + 30, name, n: st.place });
          st.popups.push({ text: `📍 ĐÃ QUA ${name.toUpperCase()}`, x: W / 2, y: GROUND * 0.35, life: 2, color: "#86efac" });
          st.earn += PLACE_BK;
          st.popups.push({ text: `+${PLACE_BK} ${BK}`, x: BX, y: GROUND - st.y - 70, life: 1.2, color: "#c4b5fd" });
          if ((st.place - 1) % PROVINCES.length === PROVINCES.length - 1)
            st.popups.push({
              text: `🏁 XONG ${PROVINCES.length} TỈNH${lap ? ` (VÒNG ${lap + 1})` : ""}!`,
              x: W / 2,
              y: GROUND * 0.35 + 30,
              life: 2.5,
            });
          // the first time all the way: the Xuyên Việt badge (a record past 63 × 500 shows it from then on)
          if (st.place === PROVINCES.length && !convoyReach(bestsRef.current.doan ?? 0).whole)
            st.popups.push({ text: `${XUYEN_VIET} HUY HIỆU XUYÊN VIỆT!`, x: W / 2, y: GROUND * 0.35 + 64, life: 4, color: "#fcd34d" });
          sfx.trick();
          buzz(40);
        }
        if (
          !st.convoy &&
          st.phase === "playing" &&
          st.sling <= 0 &&
          st.slingLeft <= 0 &&
          pointsOf(st) >= st.nextQuiz &&
          st.y < 1 &&
          st.vy <= 0 &&
          !st.flipping
        ) {
          st.nextQuiz += QUIZ_EVERY;
          for (const o of st.obstacles) {
            if (o.x < W && o.kind !== "chasm") scatter(st, o);
            else o.gone = true;
          }
          st.nextAt = st.speed * 1.2;
          st.holding = false;
          st.wheelie = 0;
          st.rot = 0;
          st.kim = { who: "kim", stage: "in", t: 0, x: W + 40, quiz: makeQuiz(st.gear.redbull), left: quizTime, hit: false };
        }
        if (st.phase === "playing" && (st.bike === "dibo" || dt === 0))
          sfx.engine(null); // no engine on foot (nor while paused)
        else if (st.phase === "playing") sfx.engine((st.speed * pace - SPEED_MIN) / (SPEED_MAX - SPEED_MIN) + (st.y > 0 ? 0.25 : 0));
        // a speeding fine: this frame's bá khí doesn't count
        if (st.fine > 0) st.earn = Math.min(st.earn, earn0);
        // x2: what this frame brought (the road, the tricks, the bá khí) counts twice
        if (st.double > 0) {
          st.bonus += dx / PX_PER_POINT + Math.max(0, st.bonus - bonus0);
          st.earn += Math.max(0, st.earn - earn0);
        }
        // the devil's pact: bá khí x1.5 (the points are x2 through the multiplier)
        if (st.gear.pact) st.earn += Math.max(0, st.earn - earn0) * (PACT_BK - 1);
        const p = pointsOf(st);
        if (p !== shownScore) {
          shownScore = p;
          setScore(p);
        }
        // a duel: where I am, for the other's ghost (and the room's clock)
        if (st.duel && now - lastPos > 100) {
          lastPos = now;
          duelRef.current?.send("pos", { d: Math.round(st.dist), y: Math.round(st.y), rot: Math.round(st.rot * 100) / 100, pts: p });
        }
      } else if (st.phase === "ready") {
        st.scroll += 40 * dt;
        st.spin += dt * 3;
      } else if (st.phase === "dead") {
        // the bike tumbles to the road
        const pit = overCrack(st) ? -160 : 0; // down into the crack
        if (st.y > pit || st.vy > 0) {
          st.vy -= GRAVITY * dt;
          st.y = Math.max(pit, st.y + st.vy * dt);
        }
        st.crashRot += dt * 4;
      }
      const wdt = dt * (st.phase === "playing" && st.bike === "rebel300" && on ? 0.6 : 1);
      for (const p of st.particles) {
        p.x += p.vx * wdt - (st.phase === "playing" ? st.speed * wdt * 0.3 : 0);
        p.y += p.vy * wdt;
        p.vy += 500 * wdt;
        p.life -= wdt;
      }
      st.particles = st.particles.filter((p) => p.life > 0);
      for (const p of st.popups) {
        p.life -= dt;
        p.y -= 30 * dt;
      }
      st.popups = st.popups.filter((p) => p.life > 0);
      for (const w of st.waves) {
        w.life -= dt;
        w.r += 700 * dt;
      }
      st.waves = st.waves.filter((w) => w.life > 0);
      st.shake = Math.max(0, st.shake - dt);
      // (half as thick with a Monster: wide awake)
      const fogTo = st.fog > 0 && !lamp && st.cheapLamp <= 0 && st.phase === "playing" ? (st.gear.monster ? MONSTER_FOG : 1) : 0;
      st.fogVis += (fogTo - st.fogVis) * Math.min(1, dt * 3);

      // the skill button: its ring fills as the skill comes back
      const cd = Math.ceil(st.cd);
      if (cd !== hud.cd) {
        hud.cd = cd;
        setCdLeft(cd);
      }
      const lit = (on && sk.duration > 0) || st.shield > 0;
      if (lit !== hud.on) {
        hud.on = lit;
        setSkillOn(lit);
      }
      skillRef.current?.style.setProperty("--p", String(1 - st.cd / sk.cooldown));
      if (fuelBar.current) {
        fuelBar.current.style.width = `${st.fuel * 100}%`;
        fuelBar.current.style.background = st.fuel < 0.25 ? (Math.floor(now / 250) % 2 ? "#ef4444" : "#fca5a5") : tankOf(st.bike).color;
      }
      const b: Buffs = {
        earn: Math.floor(st.earn),
        glow: Math.ceil(st.cheapLamp),
        ...(Object.fromEntries(ITEM_KINDS.map((k) => [k, Math.ceil(st[k])])) as Record<ItemKind, number>),
        insure: st.gear.insure ? Math.ceil(st.insureCd) : -1,
        safe: Math.ceil(st.immortal),
        place: st.place,
      };
      const key = JSON.stringify(b);
      if (key !== hud.buffs) {
        hud.buffs = key;
        setBuffs(b);
      }
      // seeing further: a magnifier, a Monster (both: further still)
      const zoomTo =
        st.phase === "playing"
          ? (st.lens > 0 ? LENS_ZOOM : 1) * (st.gear.monster ? MONSTER_ZOOM : 1) * (st.convoy ? CONVOY_ZOOM : 1)
          : st.zoom;
      if (st.phase === "playing" && zoomTo !== st.zoomTo) {
        // the view starts zooming: the road is cleared (in a puff), and nothing new comes until it has settled
        for (const o of st.obstacles) {
          if (o.gone) continue;
          if (o.x < W / st.zoom) burst(st, o.x + o.w / 2, GROUND - rockAlt(o) - Math.max(o.h, 8) / 2, ["#e5e7eb", "#a1a1aa"], 10, 0.5);
          o.gone = true;
        }
      }
      st.zoomTo = zoomTo;
      st.zoom += (zoomTo - st.zoom) * Math.min(1, dt * 3);

      /* ---- draw ---- */
      // zoomed out round the road's left end: the road stays where it is, more of it (and of the sky) shows
      const baseW = W;
      const baseH = H;
      const k0 = canvas.width / baseW;
      W = baseW / st.zoom;
      H = GROUND + (baseH - GROUND) / st.zoom;
      const top = -GROUND * (1 / st.zoom - 1); // the screen's top edge, in the world
      const k = canvas.width / W;
      const sh = st.shake * 18;
      ctx.setTransform(k, 0, 0, k, rand(-sh, sh) * k, GROUND * (k0 - k) + rand(-sh, sh) * k);
      // drunk: the world sways (in and out gently)
      if (st.drunk > 0) {
        const a = Math.sin(now / 420) * 0.035 * Math.min(1, st.drunk, BAD_TIME - st.drunk + 0.01);
        ctx.translate(W / 2, GROUND);
        ctx.rotate(a);
        ctx.translate(-W / 2, -GROUND);
      }

      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, "#1e1b4b");
      sky.addColorStop(0.6, "#7c2d12");
      sky.addColorStop(1, "#f59e0b");
      ctx.fillStyle = sky;
      ctx.fillRect(-20, top - 20, W + 40, H - top + 40);
      // night falls after each DAY_LENGTH s of day, for NIGHT_LENGTH s
      const night = st.phase !== "pick" && st.isNight;
      st.nightVis += ((night ? 1 : 0) - st.nightVis) * Math.min(1, dt * 0.8);
      if (st.nightVis > 0.01) {
        const nightSky = ctx.createLinearGradient(0, top, 0, GROUND);
        nightSky.addColorStop(0, `rgba(2,6,23,${0.97 * NIGHT_DARK * st.nightVis})`);
        nightSky.addColorStop(1, `rgba(30,41,59,${0.9 * NIGHT_DARK * st.nightVis})`);
        ctx.fillStyle = nightSky;
        ctx.fillRect(-20, top - 20, W + 40, GROUND - top + 20);
        ctx.fillStyle = "#f8fafc";
        for (const star of stars) {
          ctx.globalAlpha = st.nightVis * (0.55 + 0.45 * Math.sin(now / 500 + star.tw));
          ctx.beginPath();
          ctx.arc(star.x * W, top + star.y * (GROUND - top), star.r, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      // the sun crosses the sky through the day: up from the right, high over the middle, down behind the hills on the left;
      // then the crescent moon does the same through the night
      const cycle = st.dayT % (DAY_LENGTH + NIGHT_LENGTH);
      const arcY = (u: number, from: number, to: number) => GROUND - from + (from - to) * u - Math.sin(Math.PI * u) * GROUND * 0.6;
      if (st.nightVis > 0.01) {
        const v = Math.max(0, cycle - DAY_LENGTH) / NIGHT_LENGTH;
        const mx = W * (0.88 - 0.76 * v);
        const my = arcY(v, -30, -30);
        const MOON_R = 20;
        ctx.save();
        ctx.globalAlpha = st.nightVis;
        ctx.shadowColor = "rgba(254,249,195,0.7)";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(mx, my, MOON_R, 0, TAU);
        ctx.clip();
        // the disc less a bite out of its upper right: a crescent
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.rect(mx - MOON_R - 2, my - MOON_R - 2, MOON_R * 2 + 4, MOON_R * 2 + 4);
        ctx.arc(mx + MOON_R * 0.5, my - MOON_R * 0.25, MOON_R * 0.9, 0, TAU);
        ctx.fill("evenodd");
        ctx.restore();
      }
      // the sun is hjnhnx's photo (public/game/hjnhnx.jpg), with a plain disc until it has loaded
      const day = Math.min(1, (night ? DAY_LENGTH : cycle) / DAY_LENGTH);
      const sunX = W * (0.88 - 0.76 * day);
      const sunY = arcY(day, 70, -40);
      const SUN_R = 26;
      ctx.save();
      ctx.globalAlpha = 1 - st.nightVis;
      // 8 rays, long and short, turning with the sun
      const spin = ((now / 1000 / SUN_SPIN) % 1) * TAU;
      ctx.fillStyle = "rgba(253,224,71,0.85)";
      SUN_RAYS.forEach((len, i) => {
        const a = spin + (i / SUN_RAYS.length) * TAU;
        const r0 = SUN_R + 6;
        const half = 0.13; // (the ray's width at its foot, in radians)
        ctx.beginPath();
        ctx.moveTo(sunX + Math.cos(a - half) * r0, sunY + Math.sin(a - half) * r0);
        ctx.lineTo(sunX + Math.cos(a) * (r0 + len), sunY + Math.sin(a) * (r0 + len));
        ctx.lineTo(sunX + Math.cos(a + half) * r0, sunY + Math.sin(a + half) * r0);
        ctx.fill();
      });
      ctx.fillStyle = "rgba(254,243,199,0.9)";
      ctx.beginPath();
      ctx.arc(sunX, sunY, SUN_R + (sunFace.complete && sunFace.naturalWidth ? 3 : 0), 0, TAU);
      ctx.fill();
      if (sunFace.complete && sunFace.naturalWidth) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(sunX, sunY, SUN_R, 0, TAU);
        ctx.clip();
        // turning round, once every SUN_SPIN s
        ctx.translate(sunX, sunY);
        ctx.rotate(spin);
        ctx.drawImage(sunFace, -SUN_R, -SUN_R, SUN_R * 2, SUN_R * 2);
        ctx.restore();
      }
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (const c of clouds) {
        const cx = ((((c.x - st.scroll * 0.05) % (W + 100)) + W + 100) % (W + 100)) - 50;
        ctx.beginPath();
        ctx.ellipse(cx, c.y * GROUND, c.w, 9, 0, 0, TAU);
        ctx.fill();
      }
      scenery(0.12, false, "#3b1d2e", st.nightVis, now);
      scenery(0.3, true, "#1f1420", st.nightVis, now);

      // road, then the verge below it
      ctx.fillStyle = "#1c1917";
      ctx.fillRect(-20, GROUND + ROAD, W + 40, H - GROUND - ROAD + 20);
      ctx.fillStyle = "#27272a";
      ctx.fillRect(-20, GROUND, W + 40, ROAD);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(-20, GROUND, W + 40, 2);
      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(-20, GROUND + ROAD - 3, W + 40, 3);
      ctx.fillStyle = "#e8c46a";
      const dash = 30;
      const off = st.scroll % (dash * 2);
      for (let x = -off; x < W; x += dash * 2) ctx.fillRect(x, GROUND + 22, dash, 3);
      // the how-to, painted on the road
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillText("CHẠM ĐỂ NHẢY · GIỮ LÂU NHẢY CAO", W / 2, GROUND + 48);
      ctx.fillText("ĐANG BAY CHẠM THÊM ĐỂ NHÀO LỘN", W / 2, GROUND + 66);
      // roadside posts
      ctx.fillStyle = "#d4d4d8";
      const post = 160;
      const poff = (st.scroll * 1) % post;
      for (let x = -poff; x < W + post; x += post) {
        ctx.fillRect(x, GROUND - 16, 3, 16);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(x, GROUND - 16, 3, 4);
        ctx.fillStyle = "#d4d4d8";
      }

      // the GS's beam
      if (lamp) {
        const ly = GROUND - st.y - 40;
        const beam = ctx.createLinearGradient(BX, 0, W, 0);
        beam.addColorStop(0, "rgba(254,240,138,0.35)");
        beam.addColorStop(1, "rgba(254,240,138,0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(BX + 30, ly);
        ctx.lineTo(W, ly - 110);
        ctx.lineTo(W, GROUND + 12);
        ctx.closePath();
        ctx.fill();
      }

      // the Exciter's roadside dogs, on the verge below the road (a caught one flies up to the ride)
      const verge = GROUND + ROAD + Math.min(30, H - GROUND - ROAD - 4);
      for (const d of st.dogs) {
        if (d.x > W + 40) continue;
        const sc = d.big ? 1.35 : 0.9;
        const fx = d.got ? d.x + (BX - d.x) * Math.min(1, d.t / 0.4) : d.x;
        const fy = d.got ? verge + (GROUND - st.y - 40 - verge) * Math.min(1, d.t / 0.4) : verge;
        ctx.save();
        if (d.got) ctx.globalAlpha = Math.max(0, 1 - d.t / 0.6);
        ctx.translate(fx, fy);
        ctx.scale(sc, sc);
        ctx.translate(-fx, -GROUND);
        drawAnimal({ kind: "dog", x: fx - 15, w: 30, h: 22, t: d.t });
        ctx.restore();
      }

      // provinces crossed (Dẫn đoàn): a green road sign by the far side of the road
      for (const sg of st.signs) {
        if (sg.x > W + 60) continue;
        ctx.save();
        ctx.fillStyle = "#d4d4d8";
        ctx.fillRect(sg.x - 2, GROUND - 46, 4, 46);
        ctx.font = "800 12px system-ui, sans-serif";
        const bw = Math.max(70, ctx.measureText(sg.name).width + 16);
        ctx.fillStyle = "#15803d";
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(sg.x - bw / 2, GROUND - 84, bw, 40, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.fillText(sg.name, sg.x, GROUND - 66);
        ctx.font = "700 10px system-ui, sans-serif";
        ctx.fillStyle = "#bbf7d0";
        ctx.fillText(`📍 ${((sg.n - 1) % PROVINCES.length) + 1}/${PROVINCES.length}`, sg.x, GROUND - 52);
        ctx.restore();
      }

      for (const o of st.obstacles) if (o.x < W + 40) drawObstacle(o, lamp);
      // birds or a plane on the way: a (!) at the screen's edge, at their height, until they fly in
      for (const o of st.obstacles) {
        if ((o.kind !== "bird" && o.kind !== "plane") || o.gone || o.x <= W - 6 || st.phase !== "playing") continue;
        const wy = GROUND - (o.alt ?? 0) - o.h / 2;
        const pulse = 1 + Math.sin(now / 90) * 0.12;
        ctx.save();
        ctx.translate(W - 20, wy);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = "#dc2626";
        ctx.strokeStyle = "#fef2f2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("!", 0, 1);
        ctx.restore();
      }

      // bá khí (a glowing violet crystal), magnets and magnifiers, bobbing
      for (const pk of st.pickups) {
        if (pk.x > W + 20) continue;
        const py = GROUND - pk.y + Math.sin(pk.t * 5) * 3;
        ctx.save();
        ctx.translate(pk.x, py);
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
        glow.addColorStop(
          0,
          pk.kind === "orb"
            ? "rgba(196,181,253,0.8)"
            : pk.kind === "rider"
              ? "rgba(134,239,172,0.85)"
              : pk.kind === "fuel"
                ? "rgba(248,113,113,0.9)"
                : isBad(pk.kind)
                  ? "rgba(239,68,68,0.85)"
                  : "rgba(253,230,138,0.8)",
        );
        glow.addColorStop(1, "rgba(196,181,253,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(-20, -20, 40, 40);
        if (pk.kind === "orb") {
          const w = 8 * Math.abs(Math.cos(pk.t * 3)) + 2; // turning
          ctx.fillStyle = "#a78bfa";
          ctx.strokeStyle = "#f5f3ff";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(w, 0);
          ctx.lineTo(0, 11);
          ctx.lineTo(-w, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fde68a";
          ctx.fillRect(-1.5, -5, 3, 3);
        } else {
          ctx.fillStyle = "rgba(15,23,42,0.85)";
          ctx.strokeStyle = pk.kind === "rider" ? "#86efac" : pk.kind === "fuel" ? "#f87171" : isBad(pk.kind) ? "#ef4444" : "#fde68a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.font = "16px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(pk.kind === "rider" ? "🙋" : pk.kind === "fuel" ? tankOf(st.bike).icon : ITEMS[pk.kind].icon, 0, 1);
          ctx.textBaseline = "alphabetic";
        }
        ctx.restore();
      }

      for (const p of st.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // fog: only what's close to the ride shows through
      if (st.fogVis > 0.01) {
        const fog = ctx.createLinearGradient(BX + 150, 0, BX + 290, 0);
        fog.addColorStop(0, "rgba(203,213,225,0)");
        fog.addColorStop(1, `rgba(203,213,225,${0.96 * st.fogVis})`);
        ctx.fillStyle = fog;
        ctx.fillRect(-20, top - 20, W + 40, GROUND + ROAD + 20 - top);
        ctx.fillStyle = `rgba(203,213,225,${0.18 * st.fogVis})`;
        ctx.fillRect(-20, top - 20, W + 40, GROUND + ROAD + 20 - top);
      }

      // night: the far third of the road is dark (the GS's lamp lights it all)
      const dark = st.nightVis * NIGHT_DARK * (lamp ? 0 : st.cheapLamp > 0 ? CHEAP_LAMP_DARK : 1);
      if (dark > 0.01) {
        const edge = W * NIGHT_SIGHT;
        const shade = ctx.createLinearGradient(edge - 70, 0, edge + 10, 0);
        shade.addColorStop(0, "rgba(2,6,23,0)");
        shade.addColorStop(1, `rgba(2,6,23,${0.97 * dark})`);
        ctx.fillStyle = shade;
        ctx.fillRect(edge - 70, top - 20, W - edge + 90, H - top + 40);
        ctx.fillStyle = `rgba(2,6,23,${0.2 * dark})`; // and the rest a little darker too
        ctx.fillRect(-20, top - 20, edge, H - top + 40);
      }

      // the GS's early warnings, at the screen's edge
      if (lamp && st.phase === "playing") {
        for (const o of st.obstacles) {
          if (o.x <= W || o.x > W + AHEAD + 20 || o.gone) continue;
          const wy = o.kind === "rock" ? GROUND * 0.3 : o.kind === "gate" ? GROUND - 90 : GROUND - 34;
          const a = 1 - (o.x - W) / (AHEAD + 20);
          ctx.globalAlpha = 0.4 + a * 0.6;
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.moveTo(W - 4, wy);
          ctx.lineTo(W - 22, wy - 11);
          ctx.lineTo(W - 22, wy + 11);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#111";
          ctx.font = "900 11px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("!", W - 15, wy + 4);
        }
        ctx.globalAlpha = 1;
      }

      // slow motion: a cool tint
      if (st.phase === "playing" && st.bike === "rebel300" && on) {
        ctx.fillStyle = "rgba(192,132,252,0.12)";
        ctx.fillRect(-20, top - 20, W + 40, H - top + 40);
      }

      // the skill's glow round the ride
      const cy = GROUND - st.y - 34;
      if (st.phase === "playing" && (lit || st.shield > 0)) {
        const pulse = 0.75 + Math.sin(now / 120) * 0.25;
        const glow = ctx.createRadialGradient(BX, cy, 10, BX, cy, 62);
        glow.addColorStop(0, `${sk.color}00`);
        glow.addColorStop(
          0.6,
          `${sk.color}${Math.round(110 * pulse)
            .toString(16)
            .padStart(2, "0")}`,
        );
        glow.addColorStop(1, `${sk.color}00`);
        ctx.fillStyle = glow;
        ctx.fillRect(BX - 70, cy - 70, 140, 140);
        if (st.shield > 0) {
          ctx.strokeStyle = sk.color;
          ctx.lineWidth = 3;
          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.arc(BX, cy, 50, 0, TAU);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // leading a convoy: the pack behind (smaller, overlapping), each jumping where the leader jumped;
      // the furthest back drawn first
      if (st.convoy) {
        const k = SCALE * FOLLOW_SCALE;
        st.convoy.bikes
          .slice(1)
          .map((b, i) => [b, i] as const)
          .reverse()
          .forEach(([b, i]) => {
            const back = FOLLOW_FIRST + FOLLOW_STEP * i;
            const at = trackAt(st.trail, st.dist - back);
            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.translate(BX - back, GROUND - at.y - 28 * k);
            ctx.rotate(-at.rot);
            ctx.translate(0, 28 * k);
            ctx.scale(k, k);
            drawBike(ctx, b, st.spin);
            ctx.restore();
          });
      }

      // the slingshot, standing on the road (left behind once it has flung the ride); its bands while pulled back
      const pull = st.sling > 0 ? SLING_BACK * Math.sin((Math.min(1, 1 - st.sling / SLING_PULL) * Math.PI) / 2) : 0;
      if (st.slingX > -60 && st.slingX < W + 60) {
        const sx = st.slingX;
        ctx.save();
        ctx.strokeStyle = "#78350f";
        ctx.lineCap = "round";
        ctx.lineWidth = 7;
        ctx.beginPath(); // the stem and its fork
        ctx.moveTo(sx, GROUND);
        ctx.lineTo(sx, GROUND - 45);
        ctx.moveTo(sx, GROUND - 45);
        ctx.lineTo(sx - 12, GROUND - 82);
        ctx.moveTo(sx, GROUND - 45);
        ctx.lineTo(sx + 12, GROUND - 82);
        ctx.stroke();
        if (st.sling > 0) {
          // the rubber bands, from the fork's tips back to the ride
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 3;
          const bx = BX - pull - 34;
          ctx.beginPath();
          ctx.moveTo(sx - 12, GROUND - 80);
          ctx.lineTo(bx, GROUND - 30);
          ctx.moveTo(sx + 12, GROUND - 80);
          ctx.lineTo(bx, GROUND - 30);
          ctx.stroke();
          ctx.fillStyle = "#7f1d1d"; // the pouch
          ctx.fillRect(bx - 4, GROUND - 40, 8, 20);
        }
        ctx.restore();
      }

      // a duel: the other rider, a ghost on the same road (or, out of view, how far ahead or behind)
      const gh = ghostRef.current;
      if (st.duel && gh) {
        const ahead = Math.min(0.4, (now - gh.at) / 1000);
        const gd = gh.d + (st.phase === "playing" ? duelSpeed(gh.d) * ahead : 0);
        const gx = BX + (gd - st.dist);
        const oppName = duelRef.current?.oppName ?? "";
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = "bold 13px system-ui, sans-serif";
        if (gx > -40 && gx < W + 40) {
          // drawn whole on its own canvas first, then laid on faint all over (drawn straight onto the road, each of the
          // ride's overlapping shapes would add up and the ghost would stand out where they overlap)
          const gc = (ghostCanvas ??= document.createElement("canvas"));
          gc.width = GHOST_W * 2;
          gc.height = GHOST_H * 2;
          const g2 = gc.getContext("2d")!;
          g2.setTransform(2, 0, 0, 2, 0, 0);
          g2.translate(GHOST_W / 2, GHOST_H - 10 - 28 * SCALE);
          g2.rotate(-gh.rot);
          g2.translate(0, 28 * SCALE);
          g2.scale(SCALE, SCALE);
          drawBike(g2, st.bike, st.spin);
          ctx.save();
          ctx.globalAlpha = GHOST_ALPHA;
          ctx.drawImage(gc, gx - GHOST_W / 2, GROUND - gh.y - GHOST_H + 10, GHOST_W, GHOST_H);
          ctx.restore();
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = "#fca5a5";
          ctx.fillText(`⚔️ ${oppName}`, gx, GROUND - gh.y - 80);
        } else {
          const m = Math.round((gd - st.dist) / PX_PER_POINT);
          ctx.fillStyle = "rgba(0,0,0,0.6)";
          const label = gx < 0 ? `◀ ${oppName} ${m}m` : `${oppName} +${m}m ▶`;
          const w = ctx.measureText(label).width + 16;
          const lx = gx < 0 ? 10 + w / 2 : W - 10 - w / 2;
          ctx.fillRect(lx - w / 2, GROUND - 132, w, 22);
          ctx.fillStyle = "#fca5a5";
          ctx.fillText(label, lx, GROUND - 116);
        }
        ctx.restore();
      }

      // the ride: rotate round its middle in the air, round the back wheel on the road
      ctx.save();
      if (pull) ctx.translate(-pull, 0);
      const [rw] = wheelsOf(st.bike);
      const angle = st.phase === "dead" ? st.crashRot : st.rot;
      if (st.y > 0 || st.phase === "dead") {
        ctx.translate(BX, GROUND - st.y - 28 * SCALE);
        ctx.rotate(-angle);
        ctx.translate(0, 28 * SCALE);
      } else {
        ctx.translate(BX + rw.x * SCALE, GROUND);
        ctx.rotate(-angle);
        ctx.translate(-rw.x * SCALE, 0);
      }
      const playingSkill = st.phase === "playing" && on;
      if (playingSkill && st.bike === "r15")
        ctx.scale(SCALE * 1.08, SCALE * 0.62); // flat on the tank
      else ctx.scale(SCALE, SCALE);
      if (playingSkill && st.bike === "bicycle") ctx.globalAlpha = 0.45; // walking through it all
      if (st.phase === "playing" && st.immortal > 0 && Math.floor(now / 90) % 2) ctx.globalAlpha = 0.35; // just revived
      // knocked off by Kim Anh: up into the sky, and back down onto the seat
      const fly = st.kim?.stage === "punch" && st.kim.hit ? Math.min(1, (st.kim.t - KIM_LUNGE) / FLY) : -1;
      drawBike(ctx, st.bike, st.spin, !(fly >= 0 && fly < 1));
      ctx.restore();
      if (st.phase === "playing") {
        const ending = (t: number) => t < 3 && Math.floor(now / 150) % 2 === 0; // blinks in its last seconds
        // the bamboo propeller over the rider's head, spinning
        if (st.fly > 0 && !ending(st.fly)) {
          const [headX, headY] = headOf(st.bike);
          const hx = BX + headX * SCALE;
          const hy = GROUND - st.y + (headY - 8) * SCALE - 12; // a stick's length over the helmet
          ctx.save();
          ctx.strokeStyle = "#a16207";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hx, hy + 10);
          ctx.lineTo(hx, hy);
          ctx.stroke();
          const half = 22 * Math.abs(Math.cos(now / 40));
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.ellipse(hx, hy, Math.max(2, half), 3, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
        // the shield: a bubble round the ride
        if (st.guard > 0 && !ending(st.guard)) {
          const by = GROUND - st.y - 32;
          ctx.save();
          ctx.globalAlpha = 0.25 + 0.1 * Math.sin(now / 150);
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(BX, by, 52, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = "#7dd3fc";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
        }
      }
      if (fly >= 0 && fly < 1) {
        ctx.save();
        const arc = Math.sin(fly * Math.PI);
        ctx.translate(BX - arc * 40, GROUND - st.y - 40 * SCALE - arc * Math.min(260, GROUND - 60));
        ctx.rotate(-fly * TAU * 2);
        ctx.scale(SCALE, SCALE);
        drawRider(ctx, st.bike);
        ctx.restore();
      }
      if (st.kim) {
        const k2 = st.kim;
        ctx.save();
        ctx.globalAlpha = k2.stage === "out" ? Math.max(0, 1 - k2.t / KIM_OUT) : 1;
        ctx.translate(k2.x, GROUND);
        ctx.scale(SCALE * 1.05, SCALE * 1.05);
        const punch = k2.stage === "punch" ? Math.min(1, k2.t / KIM_LUNGE) * (k2.t > KIM_LUNGE + 0.35 ? 0 : 1) : 0;
        const vinh = k2.who === "vinh";
        if (vinh) drawVinh(ctx, punch, vinhFace);
        else drawKimAnh(ctx, punch, face);
        const tag = vinh ? "Vinh" : "Kim Anh";
        ctx.font = "800 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.strokeText(tag, 0, vinh ? -106 : -104);
        ctx.fillStyle = vinh ? "#7dd3fc" : "#f9a8d4";
        ctx.fillText(tag, 0, vinh ? -106 : -104);
        ctx.restore();
      }

      for (const w of st.waves) {
        ctx.globalAlpha = Math.max(0, w.life * 1.5);
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const p of st.popups) {
        ctx.globalAlpha = Math.min(1, p.life * 2);
        ctx.font = "900 20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color ?? "#fde047";
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.globalAlpha = 1;

      // the countdowns' column ends just above the ride standing on the road (it follows the road as the view zooms)
      const above = ((GROUND - CHIPS_ABOVE * st.zoom) * canvas.clientWidth) / baseW;
      chipsRef.current?.style.setProperty("bottom", `${Math.max(0, canvas.clientHeight - above)}px`);
      // a phone on its side has too little sky for a column: a row then
      chipsRef.current?.style.setProperty("flex-direction", canvas.clientWidth > canvas.clientHeight ? "row" : "column");
      W = baseW;
      H = baseH;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // a duel: the other's place (their ghost), and the bad things they send me
    const offGhost = duelRef.current?.on<Omit<Ghost, "at">>("ghost", (g) => {
      ghostRef.current = { ...g, at: performance.now() };
    });
    const offGift = duelRef.current?.on<{ from: string; effect: string }>("gift", ({ from, effect }) => {
      const st = s.current;
      if (st.phase !== "playing") return;
      if (st.guard > 0) {
        st.popups.push({
          text: `🛡️ KHIÊN CHẶN HIỆU ỨNG CỦA ${from.toUpperCase()}!`,
          x: W / 2,
          y: GROUND * 0.35,
          life: 1.8,
          color: "#86efac",
        });
        return;
      }
      st.popups.push({ text: `🎁 ${from}: ${GIFT_NAMES[effect] ?? effect}!`, x: W / 2, y: GROUND * 0.35, life: 2.2, color: "#fca5a5" });
      if (effect === "drunk" || effect === "ic" || effect === "soft") {
        st[effect] = Math.max(st[effect], BAD_TIME);
        if (effect === "soft") st.flipping = false;
      } else if (effect === "fog") st.fog = Math.max(st.fog, 5);
      st.shake = Math.max(st.shake, 0.2);
      sfx.hiss();
      buzz(80);
    });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      offGhost?.();
      offGift?.();
    };
    // the loop runs for the whole visit to the game screen (not the bike picker)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === "pick", die, sfx, answer, takeGift]);

  /* ---------------------------------- screens ---------------------------------- */

  // the board this run counts for: the bike, or the convoy's
  const boardKey = team ? "doan" : bike;
  const boardName = team ? MOTO_MODES.doan : MOTO_BIKES[bike];
  const best = bests[boardKey] ?? 0;
  const placeName = buffs.place > 0 ? PROVINCES[(buffs.place - 1) % PROVINCES.length] : "";
  const skill = MOTO_SKILLS[bike];

  if (phase === "pick") {
    return (
      <div className="space-y-4">
        <p className="text-center text-sm text-dim">Chọn xe của bạn · mỗi xe một kỹ năng, một bảng kỷ lục riêng</p>
        <p className="text-center text-sm">
          Bá khí:{" "}
          <b className="text-violet-300">
            {BK} {wallet.coins.toLocaleString("vi-VN")}
          </b>
          {guest && <span className="text-dim"> · lưu trên máy này</span>}
        </p>
        {checkedIn ? (
          <p className="text-center text-xs text-dim">✅ Hôm nay đã điểm danh · mai quay lại nhận tiếp {DAILY_GIFT} bá khí</p>
        ) : (
          <Button className="w-full !bg-violet-600" onClick={() => purse.checkIn()}>
            📅 Điểm danh hôm nay: +{DAILY_GIFT} {BK}
          </Button>
        )}
        <div className="flex flex-wrap justify-center gap-x-2 gap-y-3 pt-2">
          {(Object.keys(MOTO_BIKES) as MotoBike[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => choose(b)}
              className={`relative flex w-[calc((100%-1.5rem)/4)] flex-col items-center gap-0.5 rounded-2xl p-1 pb-1.5 transition ${
                isLockedRide(b) ? "bg-gradient-to-b from-violet-900/80 via-blue-950/70 to-surface" : "bg-surface"
              } ${isLockedRide(b) ? "" : bike === b ? "ring-[3px] ring-ember" : "ring-1 ring-line"}`}
              // the rides bought with bá khí (Exciter, 2 cẳng): a gold and violet frame that glows, always
              style={
                isLockedRide(b)
                  ? {
                      boxShadow:
                        bike === b
                          ? "0 0 0 3px var(--color-ember), 0 0 0 5px #fbbf24, 0 0 0 7px #7c3aed, 0 0 22px 4px rgba(168,85,247,0.75)"
                          : "0 0 0 2px #fbbf24, 0 0 0 4px #7c3aed, 0 0 16px 2px rgba(168,85,247,0.6)",
                    }
                  : undefined
              }
            >
              {isLockedRide(b) && (
                <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 to-fuchsia-400 px-1.5 text-[9px] font-black uppercase tracking-wide text-black shadow">
                  ★ Đặc biệt
                </span>
              )}
              {/* a light "showroom" backdrop: no part of the ride or rider gets lost in the dark card */}
              <span className="relative flex w-full justify-center rounded-xl bg-gradient-to-b from-zinc-100 to-zinc-300">
                <BikePreview bike={b} />
                {isLockedRide(b) && !wallet[b] && (
                  <span className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">🔒</span>
                )}
                {b === "exciter" && wallet.exciter && (
                  <span className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    ⏳ {daysLeft(wallet.exciterUntil)} ngày
                  </span>
                )}
              </span>
              <span
                className={`text-xs font-semibold ${isLockedRide(b) ? "bg-gradient-to-r from-amber-200 to-fuchsia-300 bg-clip-text font-black text-transparent" : ""}`}
              >
                {MOTO_BIKES[b]}
              </span>
              <span className="text-[10px] leading-tight text-ink/75">
                {MOTO_SKILLS[b].icon} {MOTO_SKILLS[b].name}
              </span>
              <span className={`text-[11px] ${bests[b] ? "text-gold" : "text-dim"}`}>{bests[b] ? `🏆 ${bests[b]}` : "chưa chạy"}</span>
            </button>
          ))}
        </div>
        <div className="rounded-2xl bg-surface p-3 text-sm ring-1 ring-line" style={{ boxShadow: `inset 4px 0 0 ${skill.color}` }}>
          <p className="font-semibold">
            {skill.icon} {skill.name} <span className="font-normal text-dim">· hồi chiêu {skill.cooldown} giây</span>
          </p>
          <p className="mt-0.5 text-ink/85">{skill.desc}</p>
        </div>
        {locked && isLockedRide(bike) && (
          <div className="space-y-2 rounded-2xl bg-violet-500/10 p-3 text-sm ring-1 ring-violet-400/40">
            <p className="font-semibold">🔒 {MOTO_BIKES[bike]} chưa mở khoá</p>
            <p className="text-ink/85">
              Cần{" "}
              {LOCKED[bike].login && (
                <>
                  <b>đăng nhập</b> và{" "}
                </>
              )}
              <b>{LOCKED[bike].cost.toLocaleString("vi-VN")} bá khí</b> {BK}{" "}
              {LOCKED[bike].days ? `(mở được ${LOCKED[bike].days} ngày, hết hạn thì mở lại).` : "(trả một lần, mở mãi mãi)."}
            </p>
            {guest && LOCKED[bike].login ? (
              <Link href={`/login?next=${encodeURIComponent(SOLO_GAMES.moto.url)}`} className="block font-semibold text-gold">
                🔑 Đăng nhập để mở khoá ›
              </Link>
            ) : wallet.coins >= LOCKED[bike].cost ? (
              <Button className="w-full" onClick={() => purse.unlock(bike)}>
                Mở khoá {MOTO_BIKES[bike]} (−{LOCKED[bike].cost.toLocaleString("vi-VN")} {BK})
              </Button>
            ) : (
              <p className="text-dim">
                Còn thiếu <b className="text-ink">{(LOCKED[bike].cost - wallet.coins).toLocaleString("vi-VN")}</b> bá khí.
              </p>
            )}
          </div>
        )}
        <Button className="w-full !py-3.5 text-lg" onClick={() => ride()} disabled={locked}>
          {locked ? `🔒 ${MOTO_BIKES[bike]} chưa mở khoá` : bike === "dibo" ? "🚶 Lên đường bằng 2 cẳng" : `🏍️ Lên xe ${MOTO_BIKES[bike]}`}
        </Button>
        {bike !== "dibo" && (
          <button
            type="button"
            onClick={() => ride(true)}
            disabled={locked}
            className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 px-4 py-3 text-left font-semibold text-white shadow-[0_0_18px_rgba(52,211,153,0.45)] ring-1 ring-emerald-300/60 transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-lg">🚩 Dẫn đoàn bằng {MOTO_BIKES[bike]}</span>
              {convoyReach(bests.doan ?? 0).whole && (
                <span className="shrink-0 rounded-full bg-amber-300/90 px-2 py-0.5 text-xs text-black">{XUYEN_VIET} Xuyên Việt</span>
              )}
            </span>
            <span className="block text-xs font-normal text-white/85">
              Đón 🙋 dọc đường thêm xe · {PROVINCES.length} tỉnh Hà Giang → Cà Mau · +{PLACE_BK} {BK} mỗi tỉnh
              {bests.doan ? ` · xa nhất: ${convoyReach(bests.doan).name || "—"}` : ""}
            </span>
          </button>
        )}
        {purse.note && <p className="text-center text-sm text-danger">{purse.note}</p>}
        <MotoShop wallet={wallet} gearOn={gearOn} onToggle={toggleGear} onBuy={buy} />
        {/* the how-to, folded away (it's long): open it when wanted */}
        <details className="group rounded-2xl bg-surface p-3 ring-1 ring-line">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
            📖 Cách chơi
            <span className="text-xs font-normal text-ink/60 group-open:hidden">Bấm để xem ▾</span>
            <span className="hidden text-xs font-normal text-ink/60 group-open:inline">Thu gọn ▴</span>
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/85">
            <li>Chạm để nhảy qua cọc, rào, lốp và ổ gà. Giữ lâu để nhảy cao hơn.</li>
            <li>
              Đang bay mà chạm thêm lần nữa: <b>nhào lộn</b> 360°. Mỗi cú được <b>+10</b>, luôn tiếp đất an toàn rồi bốc đầu ăn mừng. Bay
              càng cao lộn được càng nhiều vòng!
            </li>
            <li>
              Nút tròn góc phải (máy tính: phím <b>Shift</b>) dùng <b>kỹ năng</b> của xe; dùng xong phải chờ hồi chiêu.
            </li>
            <li>
              Càng đi xa đường càng khó: đinh 📌 (thủng lốp, chậm), nước và bùn 🌊 (chậm, nhảy thấp), barie 🚧 (đừng nhảy, chui qua), chó và
              trâu 🐕, xe tải 🚛 (giữ để nhảy cao, lên được nóc thì chạy trên đó rồi xuống), đá rơi 🪨 (nhìn bóng trên đường), sương mù 🌫️,
              từ {SKY_FROM} điểm chim 🐦 và máy bay ✈️ trên trời (nhảy thường không chạm tới; giữ tay nhảy cao, nhảy từ nóc xe tải hay bay
              chong chóng tre thì coi chừng: đâm là ngã), và từ 1500 điểm vệt nứt 🕳️ quá rộng để nhảy qua: phải nhảy lên cầu treo mà đi.
            </li>
            <li>
              Cứ mỗi <b>1000 điểm</b>, Kim Anh 🙋‍♀️ ra đường đố một câu, 7 giây để trả lời: một phép tính hai chữ số, chữ được tô{" "}
              <b>màu gì</b> (màu mực, không phải chữ), hoặc giấu chìa khoá 🔑 dưới 1 trong 5 chiếc cốc rồi trộn lên, đoán đúng cốc. Đúng thì
              được chọn quà 🎁: <b>một vật phẩm ngẫu nhiên</b> hoặc <b>+{GIFT_BK} bá khí</b>. Sai hay hết giờ là bị đấm văng khỏi xe,{" "}
              <b>−{QUIZ_PENALTY}</b> điểm, rồi chạy tiếp.
            </li>
            <li>
              <b>2 cẳng</b> 🚶 (mở khoá bằng {LOCKED.dibo.cost.toLocaleString("vi-VN")} bá khí): xuyên mọi vật cản tới 1000 điểm và chắc
              chắn gặp Kim Anh. Sau đó Vinh 🧢 chặn đường hỏi “Sao lại gặp Kim Anh?”: trả lời gì cũng bị đấm bay hết điểm, rơi xuống mới
              được nhận một xe ngẫu nhiên cùng 2 vật phẩm ngẫu nhiên khác nhau làm bồi thường, và chơi lại từ đầu bằng xe đó. 2 cẳng có bảng
              xếp hạng riêng, không tính vào bảng chung. Đi bộ thì chưa có bá khí, nhận xe rồi mới có.
            </li>
            <li>
              <b>Dẫn đoàn</b> 🚩 (không dùng được với 2 cẳng): xuất phát một mình, nhảy lên đón người 🙋 lơ lửng trên vật cản (hiếm hơn bá
              khí) để thêm một xe ngẫu nhiên vào đoàn, tối đa {CONVOY_MAX} xe. Mỗi lần đâm vật cản rớt một xe ở cuối; xe dẫn đoàn rớt sau
              cùng, rớt nốt là thua. Không gặp Kim Anh: cứ {PLACE_EVERY} điểm qua một tỉnh, từ Hà Giang tới Cà Mau, đủ {PROVINCES.length}{" "}
              tỉnh, mỗi tỉnh <b>+{PLACE_BK}</b> bá khí; lần đầu đi hết cả {PROVINCES.length} tỉnh nhận huy hiệu {XUYEN_VIET} Xuyên Việt. Xe
              sau nhảy theo đúng đường xe dẫn. Tốc độ tăng dần như chạy một mình (tối đa {SPEED_MAX}), điểm +20% (R 1250 GS dẫn đoàn thêm
              15% nữa), bá khí nhặt được ít hơn 60%, bảo hiểm không có tác dụng. Bảng xếp hạng riêng, kèm tỉnh xa nhất.
            </li>
            <li>Tốc độ giữ nguyên tới {FAST_FROM} điểm, sau đó càng chạy càng nhanh. Điểm = quãng đường + điểm nhào lộn + điểm kỹ năng.</li>
            <li>
              Ngày kéo dài {DAY_LENGTH} giây, rồi tới đêm {NIGHT_LENGTH} giây, cứ thế xoay vòng; ban đêm tốc độ không tăng. Ban đêm chỉ nhìn
              thấy {Math.round(NIGHT_SIGHT * 3)}/3 quãng đường phía trước (đèn của R 1250 GS soi được hết).
            </li>
            <li>
              <b>Bá khí</b> {BK} lơ lửng trên vật cản, nhảy lên chạm là được <b>+{COIN}</b>. Thỉnh thoảng có <b>nam châm</b> 🧲 (hút bá khí
              trên màn hình), <b>kính lúp</b> 🔍 (nhìn xa hơn) và <b>chong chóng tre</b> 🚁 (xe bay cao; giữ tay để hạ thấp ăn bá khí, buông
              ra lại bay lên; bay mà va vật cản vẫn bị tính), mỗi món {PICKUP_TIME} giây; <b>khiên</b> 🛡️ (đâm vật cản nào cũng hất văng nó,
              cả đinh, nước, bùn; có khiên thì không nhào lộn được), <b>mưa bá khí</b> 🌧️ (mọi vật cản biến thành 5 bá khí, mỗi viên +
              {RAIN_BK}) và <b>x2</b> (điểm và bá khí gấp đôi), mỗi món {SHORT_PICKUP_TIME} giây. Ăn trùng thì thời gian về lại từ đầu
              (không cộng dồn). Mỗi cú <b>giữ tay nhảy cao</b> (không phải chạm nhanh) được thêm <b>+{HELD_JUMP_BK}</b> bá khí, mỗi cú nhào
              lộn <b>+{FLIP_BK}</b> bá khí.
            </li>
            <li>
              Từ <b>{BAD_FROM}</b> điểm có thêm <b>vật phẩm xấu</b> (vòng đỏ), mỗi cái {BAD_TIME} giây, nhảy né hoặc có khiên 🛡️ thì không
              sao: <b>say xỉn</b> 🍺 (màn hình chao, nhảy trễ một nhịp; có Bò húc thì không say), <b>hỏng IC</b> 🔧 (không dùng được kỹ
              năng, hồi chiêu đứng yên; có Motul thì chỉ {IC_MOTUL_TIME} giây), <b>lốp non</b> 🎈 (nhảy thấp hơn 20%, không nhào lộn được;
              có lốp Michelin thì không sao), <b>phạt nguội</b> 🚓 (bá khí nhặt được không tính; bảo hiểm sẵn sàng thì nộp phạt thay). Kim
              Anh không bao giờ tặng vật phẩm xấu.
            </li>
            <li>
              <b>Xăng</b> ⛽: thanh nhiên liệu dưới tên xe cạn dần theo quãng đường, đầy bình đi được {FUEL_TANK} điểm đường. Ăn{" "}
              <b>bình xăng</b> ⛽ trên đường (sát mặt đường, cứ chạy là ăn) thì đầy lại; các bình cách nhau vừa đủ để tới bình sau, nên ăn
              trượt một bình là hết xăng giữa đường: bỏ <b>{FUEL_COST}</b> bá khí đổ đầy bình để chạy tiếp, không thì thua. Xe đạp, xe lăn
              không cần xăng mà cần <b>thể lực</b> 🍗: cùng cách đó, nạp bằng <b>đùi gà</b> 🍗 trên đường (hết thể lực thì {FUEL_COST} bá
              khí một cái đùi gà). 2 cẳng không cần gì.
            </li>
            <li>
              Bị đâm thì bỏ bá khí để <b>hồi sinh</b>: chạy tiếp ván đó, bất tử {REVIVE_SAFE} giây. Lần đầu <b>{reviveCost(0)}</b> bá khí,
              mỗi lần sau trong cùng ván đắt hơn 20% (ván mới lại từ {reviveCost(0)}). Bá khí còn để mua đồ ở cửa hàng và mở khoá Exciter.
              Mỗi ngày điểm danh được tặng <b>{DAILY_GIFT}</b> bá khí.
            </li>
          </ul>
        </details>
      </div>
    );
  }

  // riding: the whole screen (with the ride ridden now, a walker's may change on the way)
  const sk = MOTO_SKILLS[riding];
  return (
    <div
      className="fixed inset-0 z-50 touch-none select-none overflow-hidden bg-black"
      onPointerDown={(e) => {
        e.preventDefault();
        if (s.current.phase !== "dead") press();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

      {/* top bar, clear of the notch */}
      <div className="absolute inset-x-0 top-0 flex items-start gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {/* (a duel: leaving is the room's "Rời") */}
        {!duel && (
          <button
            type="button"
            aria-label="Thoát, về chọn xe"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={backToPick}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-lg text-white ring-1 ring-white/20"
          >
            ✕
          </button>
        )}
        <div className="mt-2 space-y-1">
          <span className="text-sm font-semibold text-white/70">
            {team ? "🚩" : "🏍️"} {MOTO_BIKES[riding]}
          </span>
          {/* the tank (or the rider's strength) */}
          {duel && <p className="text-sm font-bold text-rose-300 drop-shadow">⚔️ vs {duel.oppName}</p>}
          {!NO_FUEL.has(riding) && !duel && (
            <div className="flex items-center gap-1" aria-label={tankOf(riding).label}>
              <span className="text-xs">{tankOf(riding).icon}</span>
              <div className="h-2 w-20 overflow-hidden rounded-full bg-black/50 ring-1 ring-white/25">
                <div ref={fuelBar} className="h-full rounded-full" style={{ width: "100%", background: "#22c55e" }} />
              </div>
            </div>
          )}
        </div>
        <span className="flex-1" />
        <div className="text-right">
          <p className="font-mono text-3xl font-black tabular-nums text-white drop-shadow">{String(score).padStart(5, "0")}</p>
          {best > 0 && !duel && (
            <p className="text-xs text-white/60">
              Kỷ lục {team ? "dẫn đoàn" : "xe này"}: {best}
            </p>
          )}
          {team && (
            <p className="text-sm font-semibold text-emerald-300 drop-shadow">
              📍 {buffs.place}/{PROVINCES.length}
              {placeName && ` · ${placeName}`}
            </p>
          )}
          {tricks > 0 && <p className="text-sm font-semibold text-amber-200">🤸 {tricks} cú nhào lộn</p>}
          {!duel && (
            <p className="text-sm font-bold text-violet-200 drop-shadow">
              {BK} {wallet.coins.toLocaleString("vi-VN")}
              {buffs.earn > 0 && <span className="text-violet-300/80"> (+{buffs.earn})</span>}
            </p>
          )}
        </div>
      </div>

      {/* the pickups' countdowns and the items brought along: a column at the left edge, above the road and the ride */}
      <div
        ref={chipsRef}
        className="pointer-events-none absolute left-2 flex flex-col items-start gap-1.5 text-sm font-semibold text-white"
        style={{ bottom: "45%" }}
      >
        {/* the convoy: how many ride in it */}
        {team && (
          <span className="rounded-full bg-emerald-600/80 px-2 py-0.5 ring-1 ring-emerald-300/60">
            🚩 Đoàn {team.length}/{CONVOY_MAX}
          </span>
        )}
        {buffs.magnet > 0 && <span className="rounded-full bg-black/60 px-2 py-0.5 ring-1 ring-white/15">🧲 {buffs.magnet}s</span>}
        {buffs.lens > 0 && <span className="rounded-full bg-black/60 px-2 py-0.5 ring-1 ring-white/15">🔍 {buffs.lens}s</span>}
        {buffs.glow > 0 && (
          <span className="rounded-full bg-yellow-500/80 px-2 py-0.5 text-black ring-1 ring-yellow-200">🔦 {buffs.glow}s</span>
        )}
        {buffs.guard > 0 && <span className="rounded-full bg-sky-600/80 px-2 py-0.5 ring-1 ring-sky-300/60">🛡️ {buffs.guard}s</span>}
        {buffs.rain > 0 && <span className="rounded-full bg-violet-600/80 px-2 py-0.5 ring-1 ring-violet-300/60">🌧️ {buffs.rain}s</span>}
        {buffs.double > 0 && (
          <span className="rounded-full bg-rose-600/80 px-2 py-0.5 font-black ring-1 ring-rose-300/60">x2 {buffs.double}s</span>
        )}
        {BAD_KINDS.map(
          (k) =>
            buffs[k] > 0 && (
              <span key={k} className="rounded-full bg-red-700/85 px-2 py-0.5 ring-1 ring-red-300/70">
                {ITEMS[k].icon} {buffs[k]}s
              </span>
            ),
        )}
        {buffs.fly > 0 && <span className="rounded-full bg-amber-600/80 px-2 py-0.5 ring-1 ring-amber-300/60">🚁 {buffs.fly}s</span>}
        {buffs.safe > 0 && <span className="rounded-full bg-violet-600/80 px-2 py-0.5 ring-1 ring-white/15">✨ bất tử {buffs.safe}s</span>}
        {buffs.insure >= 0 && (
          // ready: it lights up; after a claim: dim, with the seconds left
          <span
            className={`rounded-full px-2 py-0.5 ring-1 ${
              buffs.insure > 0
                ? "bg-black/60 text-white/60 ring-white/15"
                : "bg-emerald-500/30 ring-emerald-300 shadow-[0_0_12px_rgba(110,231,183,0.8)]"
            }`}
            title={SHOP.insure.name}
          >
            <span className={buffs.insure > 0 ? "opacity-50" : ""}>{SHOP.insure.icon}</span>
            {buffs.insure > 0 && ` ${buffs.insure}s`}
          </span>
        )}
        {runGear
          .filter((it) => it !== "insure")
          .map((it) => (
            <span key={it} className="rounded-full bg-black/60 px-2 py-0.5 ring-1 ring-white/15" title={SHOP[it].name}>
              {SHOP[it].icon}
            </span>
          ))}
      </div>

      {/* Kim Anh's quick sum, or Vinh's question */}
      {quiz && phase === "playing" && (
        <div className="absolute inset-x-0 top-[16%] flex justify-center px-4" onPointerDown={(e) => e.stopPropagation()}>
          <div
            className={`w-full max-w-xs space-y-3 rounded-2xl bg-surface/95 p-4 text-center shadow-xl ring-2 ${
              quiz.who === "vinh" ? "ring-sky-400" : "ring-pink-400"
            }`}
          >
            {quiz.who === "vinh" ? (
              <>
                <p className="text-sm font-semibold text-sky-300">🧢 Vinh chặn đường hỏi:</p>
                <p className="text-3xl font-black">{quiz.text}</p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-pink-300">🙋‍♀️ Kim Anh đố nhanh! Sai là ăn đấm, −{QUIZ_PENALTY}</p>
                {quiz.kind === "color" ? (
                  <>
                    <p className="text-xs text-dim">Chữ này được tô màu gì? (màu mực, không phải chữ)</p>
                    <p className="text-4xl font-black" style={{ color: quiz.color }}>
                      {quiz.text}
                    </p>
                  </>
                ) : quiz.kind === "cups" ? (
                  <p className="text-2xl font-black">🔑 {quiz.text}</p>
                ) : (
                  <p className="text-4xl font-black tabular-nums">{quiz.text} = ?</p>
                )}
              </>
            )}
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div ref={quizBar} className={`h-full ${quiz.who === "vinh" ? "bg-sky-400" : "bg-pink-400"}`} style={{ width: "100%" }} />
            </div>
            {quiz.kind === "cups" ? (
              <CupShuffle quiz={quiz} clock={kimClock} onPick={answer} />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {quiz.choices.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      answer(c);
                    }}
                    className={`rounded-xl bg-white/10 py-3 font-bold tabular-nums ring-1 ring-line ${
                      quiz.who === "vinh" ? "text-lg active:bg-sky-500/40" : "text-2xl active:bg-pink-500/40"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Kim Anh's present: an item of my choice */}
      {picking && phase === "playing" && (
        <div className="absolute inset-x-0 top-[16%] flex justify-center px-4" onPointerDown={(e) => e.stopPropagation()}>
          <div className="w-full max-w-xs space-y-3 rounded-2xl bg-surface/95 p-4 text-center shadow-xl ring-2 ring-amber-300">
            <p className="text-sm font-semibold text-amber-200">🎁 Đúng rồi! Kim Anh tặng quà, chọn đi:</p>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div ref={quizBar} className="h-full bg-amber-300" style={{ width: "100%" }} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["item", "🎲", "Vật phẩm ngẫu nhiên"],
                  ["bk", BK, `+${GIFT_BK} bá khí`],
                ] as const
              ).map(([k, icon, label]) => (
                <button
                  key={k}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    takeGift(k);
                  }}
                  className="rounded-xl bg-white/10 px-2 py-3 font-bold ring-1 ring-line active:bg-amber-400/40"
                >
                  <span className="block text-3xl leading-none">{icon}</span>
                  <span className="mt-1 block text-sm">{label}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-dim">Hết giờ thì nhận một vật phẩm ngẫu nhiên.</p>
          </div>
        </div>
      )}

      {/* a duel: "gửi hiệu ứng" in the pause button's place (no pause in a duel) */}
      {phase === "playing" && duel && (
        <button
          type="button"
          aria-label={`Gửi hiệu ứng cho ${duel.oppName}${giftLeft > 0 ? `, còn ${giftLeft} giây` : ""}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            sendGift();
          }}
          className={`absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-28 h-20 w-20 rounded-full p-[5px] ${giftLeft === 0 ? "animate-pulse" : ""}`}
          style={{
            background: `conic-gradient(#f43f5e calc(${1 - giftLeft / (duel.giftEvery / 1000)} * 1turn), rgba(255,255,255,0.15) 0)`,
            boxShadow: giftLeft === 0 ? "0 0 22px #f43f5e" : undefined,
          }}
        >
          <span className="flex h-full w-full flex-col items-center justify-center rounded-full bg-black/80 text-white">
            <span className={`text-2xl leading-none ${giftLeft > 0 ? "opacity-50" : ""}`}>🎁</span>
            <span className="mt-0.5 text-[10px] font-bold leading-tight">{giftLeft > 0 ? `${giftLeft}s` : "Gửi hiệu ứng"}</span>
          </span>
        </button>
      )}

      {/* pause, by the skill's button */}
      {phase === "playing" && !duel && !quiz && !picking && pauseUi === "off" && (
        <button
          type="button"
          aria-label="Tạm dừng"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            pause();
          }}
          className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-28 flex h-20 w-20 items-center justify-center rounded-full bg-black/80 text-3xl text-white ring-[5px] ring-inset ring-orange-500 active:bg-orange-500/30"
        >
          ⏸
        </button>
      )}
      {phase === "playing" && pauseUi !== "off" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-6" onPointerDown={(e) => e.stopPropagation()}>
          {pauseUi === "paused" ? (
            <div className="w-full max-w-xs space-y-3 rounded-2xl bg-surface/95 p-5 text-center ring-1 ring-line">
              <p className="text-3xl font-black">⏸ Tạm dừng</p>
              <Button className="w-full !py-3.5 text-lg" onClick={unpause}>
                ▶ Tiếp tục
              </Button>
              <button type="button" onClick={backToPick} className="w-full py-2 text-sm text-dim">
                Bỏ ván, về chọn xe
              </button>
            </div>
          ) : (
            <p key={pauseUi} className="animate-boom text-8xl font-black text-white drop-shadow">
              {pauseUi}
            </p>
          )}
        </div>
      )}

      {/* the skill: its ring fills as it comes back */}
      {phase !== "dead" && !quiz && !picking && (
        <button
          ref={skillRef}
          type="button"
          aria-label={`Kỹ năng ${sk.name}${cdLeft > 0 ? `, còn ${cdLeft} giây` : ", sẵn sàng"}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (s.current.phase === "ready") press();
            fire();
          }}
          className={`absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 h-20 w-20 rounded-full p-[5px] transition ${
            cdLeft === 0 && !skillOn && !sk.auto ? "animate-pulse" : ""
          }`}
          style={{
            background: `conic-gradient(${sk.color} calc(var(--p, 1) * 1turn), rgba(255,255,255,0.15) 0)`,
            boxShadow: cdLeft === 0 || skillOn ? `0 0 22px ${sk.color}` : undefined,
          }}
        >
          <span className="flex h-full w-full flex-col items-center justify-center rounded-full bg-black/80 text-white">
            <span className={`text-2xl leading-none ${cdLeft > 0 && !skillOn ? "opacity-50" : ""}`}>{sk.icon}</span>
            <span className="mt-0.5 text-[10px] font-bold leading-tight">
              {skillOn ? "ĐANG BẬT" : cdLeft > 0 ? `${cdLeft}s` : sk.auto ? "Tự bật" : sk.name}
            </span>
          </span>
        </button>
      )}

      {phase === "ready" && (
        <div className="pointer-events-none absolute inset-x-0 top-[28%] space-y-1 text-center">
          <p className="text-3xl font-black text-white drop-shadow">{team ? "🚩 Dẫn đoàn" : `🏍️ ${MOTO_BIKES[bike]}`}</p>
          {team && <p className="text-sm font-semibold text-white/85">Nhảy lên đón 🙋 để thêm xe vào đoàn · từ Hà Giang tới Cà Mau</p>}
          <p className="animate-pulse text-lg font-semibold text-white/90">{duel ? `⚔️ Song đấu với ${duel.oppName}` : "Chạm để chạy"}</p>
          <p className="text-sm text-white/75">
            Kỹ năng: {sk.icon} {sk.name} · {sk.auto ? "tự bật khi lội nước, bùn" : "nút tròn góc phải"}
          </p>
        </div>
      )}

      {phase === "dead" && duel && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-6" onPointerDown={(e) => e.stopPropagation()}>
          <div className="w-full max-w-xs space-y-2 rounded-2xl bg-surface/95 p-5 text-center ring-1 ring-line">
            <p className="text-4xl">💥</p>
            <p className="text-lg font-black">Ngã rồi!</p>
            <p className="text-sm text-dim">
              {score} điểm · đang chờ kết quả với {duel.oppName}…
            </p>
          </div>
        </div>
      )}
      {phase === "dead" && !duel && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-6" onPointerDown={(e) => e.stopPropagation()}>
          <div className="w-full max-w-xs space-y-3 rounded-2xl bg-surface/95 p-5 text-center ring-1 ring-line">
            <p className="text-sm font-semibold uppercase tracking-wider text-dim">{boardName}</p>
            <p className="text-6xl font-black text-gold">{score}</p>
            {team && (
              <p className="text-sm font-semibold text-emerald-300">
                📍 Đã qua {buffs.place} tỉnh{placeName && ` · tới ${placeName}`}
              </p>
            )}
            {buffs.earn > 0 && (
              <p className="text-sm text-violet-200">
                +{buffs.earn} bá khí ván này · đang có {BK} {wallet.coins.toLocaleString("vi-VN")}
              </p>
            )}
            {dry ? (
              <>
                <Button className="w-full !bg-red-600" onClick={refuel} disabled={wallet.coins < FUEL_COST}>
                  {tankOf(riding).buy} ({FUEL_COST} {BK})
                </Button>
                {wallet.coins < FUEL_COST && (
                  <p className="-mt-2 text-xs text-dim">
                    Cần {FUEL_COST} bá khí để {tankOf(riding).need}
                  </p>
                )}
              </>
            ) : (
              <>
                <Button className="w-full !bg-violet-600" onClick={revive} disabled={wallet.coins < reviveCost(revives, pactRun)}>
                  ✨ Hồi sinh{revives > 0 ? ` lần ${revives + 1}` : ""} ({reviveCost(revives, pactRun)} {BK})
                </Button>
                {wallet.coins < reviveCost(revives, pactRun) && (
                  <p className="-mt-2 text-xs text-dim">Cần {reviveCost(revives, pactRun)} bá khí để hồi sinh</p>
                )}
              </>
            )}
            {saving ? (
              <p className="text-sm text-dim">Đang lưu điểm…</p>
            ) : result && "error" in result ? (
              <p className="text-sm text-danger">{result.error}</p>
            ) : result ? (
              <div className="text-sm">
                {result.record && <p className="font-bold text-ember">🎉 Kỷ lục mới với {boardName}!</p>}
                <p className="text-dim">
                  Tuần này: <b className="text-ink">{result.weekBest}</b>
                  {result.rank && <> · hạng {result.rank}</>} · Kỷ lục: <b className="text-ink">{result.best}</b>
                </p>
              </div>
            ) : (
              <p className="text-sm text-dim">
                Kỷ lục {team ? "dẫn đoàn" : "xe này"}: {best}
              </p>
            )}
            <div className="flex gap-2">
              <Button className="flex-1" onClick={toReady}>
                🔁 Chạy lại
              </Button>
              <Button variant="secondary" onClick={backToPick}>
                Đổi xe
              </Button>
            </div>
            {score > 0 && <InviteButton game="moto" score={score} ride={boardName} className="w-full" />}
            {guest ? (
              <GuestNote url={SOLO_GAMES.moto.url} />
            ) : (
              <Link href={`${rankingUrl("moto")}?xe=${boardKey}`} className="block text-sm font-semibold text-gold">
                🏆 Xếp hạng {boardName}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
