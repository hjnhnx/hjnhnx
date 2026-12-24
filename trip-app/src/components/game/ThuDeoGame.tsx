"use client";

import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { submitSoloScore, type SoloResult } from "@/app/actions/games";
import { motoBank, thudeoBossReward } from "@/app/actions/moto";
import Avatar from "@/components/Avatar";
import { Button } from "@/components/ui";
import { holdMusic } from "@/lib/bg-music";
import { bikeThumb } from "@/lib/bike-thumb";
import { chiptune, type Chiptune } from "@/lib/chiptune";
import { drawCat, drawDeath, drawLight } from "@/lib/boss-draw";
import { drawFoeModel, FOE_MODEL, type ModelKind } from "@/lib/foe-draw";
import { drawBike, drawKimAnh } from "@/lib/moto-draw";
import { drawTopBike } from "@/lib/moto-top";
import { rankingUrl, showScore, SOLO_GAMES } from "@/lib/solo-games";
import {
  ARMOUR,
  BOSS_REWARD,
  CHAPTERS,
  type FoeKind,
  SHOP,
  SHOP_ODDS,
  SHOP_STAR_MAX,
  SHOP_TIER,
  SHOP_UP_STEPS,
  Z_FULL,
  MT09_FEED,
  mt09Exec,
  mt09Pct,
  LV,
  POINTS_MAX,
  ENDLESS_BOSSES,
  ENDLESS_END,
  BRAND,
  BRAND_TAG,
  SYSTEM_PRIZES,
  LUCK_PRIZES,
  LUCK_WAVE,
  MINI_CLONE_TIER,
  SYSTEM_WAVE,
  SHOP_RIDES,
  rideInfo,
  GROW_RULE,
  GROW_TIER,
  bonusCap,
  ALL_LVLS,
  infoOf,
  FAR,
  skillOf,
  bikeDamage,
  bikeRate,
  starNeed,
  SNIPE_STAR,
  STAR_MAX,
  SNIPE_EVERY,
  worthOf,
  FOES,
  Game,
  H,
  LEVELS,
  levelScore,
  MAPS,
  PHONE,
  MAP_C_TURNED,
  type MapDef,
  posAt,
  rangeLabel,
  poolOf,
  rangeOf,
  rangeStar,
  RIDES,
  TOP,
  TRACTOR,
  rideOf,
  type Snapshot,
  type Speaker,
  starsFor,
  TENT_HP,
  UP,
  W,
  wavesOf,
  waveOf,
  type LevelDef,
  CLAN,
  type ClanId,
  CLAN_TUNE,
  CLANS,
  clansOf,
  NAKED_GOALS,
} from "@/lib/thu-deo";
import GuestNote from "./GuestNote";
import InviteButton from "./InviteButton";

// "Thủ Đèo": the page around the game (the levels, the story, the controls) and its drawing. The rules: @/lib/thu-deo.

const LOCAL = "thudeo-progress";
const STEP = 1 / 60;
/** What the speed button's ×1 and ×2 really run at (the game's clock, before PACE). */
const SPEED_REAL: Record<number, number> = { 1: 1.75, 2: 3.3 };
const PACE = 0.64;
/** Words into lines of at most `max` letters (a word longer stays whole), for a wheel's narrow slice. */
const wrapWords = (words: string[], max: number) =>
  words.reduce<string[]>((lines, w) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + 1 + w.length <= max) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
    return lines;
  }, []);
/** A wheel's slices: the system's prizes, or the luck's short names. */
const wheelPrizes = (kind: "sys" | "luck") => (kind === "luck" ? LUCK_PRIZES.map(([name]) => name) : SYSTEM_PRIZES);
/** A shop card held this long (ms) buys every card like it. */
const HOLD_MS = 450; // the whole game runs slower than its clock (×1 and ×2 alike): the same fight, more time to think
const TOTAL_LEVELS = 20;

/**
 * `kills`: the endless road's best points (`killsMs`: that run's time); `claimed`: the bosses whose
 * bá khí this phone already took (the server keeps the real list, and pays each once).
 */
type Progress = {
  stars: number[];
  scores: number[];
  ms: number[];
  /** The endless road's best (1 a foe, 10 a boss; the waves it once kept are left behind). */
  kills?: number;
  killsMs?: number;
  /** …the shop road's (Chợ xe). */
  killsCho?: number;
  killsChoMs?: number;
  claimed?: string[];
  snap?: Snapshot & { ms: number };
  /** Bá khí the 2 cẳng picked up, not yet in the wallet (and the play time it took, for the server's cap). */
  bk?: number;
  bkMs?: number;
};
const STORY = "man";
/** The game's music on this device ("0": off). */
const MUSIC_KEY = "thudeo-music"; // the boards: the story's levels, and the endless road
type Screen = "menu" | "story" | "army" | "play" | "end";
type Hud = {
  fuel: number;
  hp: number;
  wave: number;
  cost: number;
  can: boolean;
  /** Is there a pair to merge ("Ghép hết", on every ride's card)? */
  merge: boolean;
  /** The bench, as a key (to draw it again when it changes). */
  bench: string;
  score: number;
  /** The shop road's shop, as a key (to draw it again when it changes). */
  shop: string;
  /** The damage board (this wave's top five), as a key. */
  top: string;
  next: number;
  light: string | null;
  /** The wave's progress (0–1, in steps of 1%; -1: no wave on), shown in the roll / summon button. */
  done: number;
};

const SPEAKERS: Record<Speaker, { name: string; img?: string }> = {
  vinh: { name: "Vinh", img: "/game/vinh.jpg" },
  hjnhnx: { name: "hjnhnx", img: "/game/hjnhnx.jpg" },
  "bi-an": { name: "???" },
  kimanh: { name: "Kim Anh", img: "/game/kim-anh.jpg" },
};

const FOE_INFO: [FoeKind, string][] = [
  ["ga", "quái thường."],
  ["cho", "chạy nhanh."],
  ["muoi", "bay cả đàn 6 con, máu yếu: xe hất bùn (XR190L, CL500) và Exciter dọn nhanh."],
  ["trau", "máu rất trâu, lọt vào mất 2 máu lều."],
  ["suong", `tàng hình: chỉ bắn được khi tới gần xe, hoặc khi nằm trong tầm đèn pha của R 1250 GS.`],
  ["xeben", `có giáp 🛡️: mỗi phát trừ ${ARMOUR.toLocaleString("vi-VN")} sát thương. Harley 48 nẹt pô phá giáp 4 giây.`],
  ["gio", "quái ở gần nó chạy nhanh thêm 40%."],
  ["cub", "chỉ có ở Chợ xe: chạy rất nhanh, mỗi lần tới 3 chiếc nối đuôi nhau, máu yếu."],
  ["lead", "chỉ có ở Chợ xe: máu khá trâu, chạy chậm, xe Rebel 300 bắn xuyên giáp đau gấp đôi."],
  ["cat", "trùm màn 5: nhảy cóc, thỉnh thoảng nằm ngủ giữa đường (miễn sát thương, chặn quái phía sau). Bị choáng thì không nhảy được."],
  ["bo", "trùm ở Chợ xe: cứ 6 giây húc lao lên một đoạn đường. Bị choáng thì không húc được."],
  ["khunglong", "trùm ở Chợ xe: cứ 8 giây gầm, xe trong vòng gần nó bắn chậm một nửa trong 3 giây. Bị choáng thì không gầm được."],
  ["den", "trùm màn 10: đèn đỏ thì cả bãi xe dừng bắn (trừ MT-09 luôn vượt đèn), đèn xanh thì bắn nhanh gấp đôi."],
  ["chet", "trùm màn 15: khoá lần lượt từng xe, mỗi xe đứng im 2 giây. Còn nửa máu thì tách ra 3 hồn ma 👻."],
  [
    "kimanh",
    "trùm cuối màn 20, ba giai đoạn: gọi mèo, đèn đỏ, thần chết bản nhỏ tới phá; dỗi thì tàng hình (chỉ xe GS soi thấy) và đấm choáng xe gần nhất; lên xe thì chạy nhanh gấp đôi, không bị bắn liên tục là uống trà sữa hồi máu.",
  ],
  ["noti", "chỉ có ở Chợ xe: do Điện thoại gửi ra, chạy rất nhanh, máu rất yếu."],
  [
    "phone",
    `trùm cuối Chợ xe, to và mạnh nhất, chỉ ra ở đợt ${ENDLESS_END}: cứ ${PHONE.noti} giây gửi ra ${PHONE.notis} 🔔 thông báo chạy rất nhanh; cứ ${PHONE.scroll} giây làm ${PHONE.hooked} xe mải lướt mạng, không bắn trong ${PHONE.hookS.toLocaleString("vi-VN")} giây; còn dưới ${PHONE.low * 100}% máu thì cắm sạc 1 lần: ${PHONE.chargeS} giây không bị bắn được và hồi ${PHONE.heal * 100}% máu.`,
  ],
];

/** The endless road (Chợ xe: its rides bought at a shop), and its board. */
const SHOP_LEVEL = LEVELS.find((l) => l.endless)!; // (every level has the shop now: the endless road's is this one)
const SHOP_BOARD = "cho";
/** The shop's tiers, their colours (grey, green, blue, purple, gold). */
const TIER_COLOUR = ["#9ca3af", "#22c55e", "#3b82f6", "#a855f7", "#facc15"];

const emptyProgress = (): Progress => ({
  stars: Array(TOTAL_LEVELS).fill(0),
  scores: Array(TOTAL_LEVELS).fill(0),
  ms: Array(TOTAL_LEVELS).fill(0),
});
/** A ride's picture among the thumbnails (the rides', then the tractor's). */
// (the pictures: the story's 13, the tractor, then the shop road's own)
const thumbIx = (b: { lvl: number; star?: number; shop?: boolean }) =>
  rideOf(b) === TRACTOR ? RIDES.length : b.lvl <= RIDES.length ? b.lvl - 1 : b.lvl;
const totalOf = (p: Progress) => p.scores.reduce((a, b) => a + b, 0);
/** How many of the story's levels are won (they open one after another). */
const wonOf = (p: Progress) => p.stars.slice(0, TOTAL_LEVELS).filter((s) => s > 0).length;

/** Someone else, and how many levels they've won (on the map at the next one). */
export type Climber = { id: string; name: string; avatarUrl: string; won: number };

/** The tractor's missile at `p` (0…1) of its flight: up in an arc and down on (x2, y2), a flame and a trail of smoke behind. */
function drawMissile(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  p: number,
  t: number,
  bend = 0,
  wob?: number,
  big = true,
) {
  if (p < 0 || p > 1) return;
  // (a swarm's missile: bent off to one side, and weaving; the old single one: a plain arc)
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [px, py] = [-(y2 - y1) / len, (x2 - x1) / len];
  const at = (q: number): [number, number] => {
    const side = wob === undefined ? 0 : bend * Math.sin(Math.PI * q) * 80 + Math.sin(q * 11 + wob) * 9 * (1 - q);
    const lift = Math.sin(Math.PI * q) * (wob === undefined ? 90 : 45);
    return [x1 + (x2 - x1) * q + px * side, y1 + (y2 - y1) * q + py * side - lift];
  };
  const [x, y] = at(p);
  ctx.save();
  // the smoke left behind
  for (let k = 1; k <= 7; k++) {
    const q = p - k * 0.04;
    if (q < 0) break;
    const [sx, sy] = at(q);
    ctx.globalAlpha = 0.5 * (1 - k / 8);
    ctx.fillStyle = "#d6d3d1";
    ctx.beginPath();
    ctx.arc(sx, sy, 3 + k * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the missile, along its path
  const [nx, ny] = at(Math.min(1, p + 0.02));
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(ny - y, nx - x));
  ctx.scale(big ? 1.8 : 1, big ? 1.8 : 1);
  const flick = 4 + Math.sin(t * 60) * 1.5;
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(-7, -2.2);
  ctx.lineTo(-7 - flick - 3, 0);
  ctx.lineTo(-7, 2.2);
  ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.moveTo(-7, -1.2);
  ctx.lineTo(-7 - flick, 0);
  ctx.lineTo(-7, 1.2);
  ctx.fill();
  ctx.fillStyle = "#e7e5e4"; // the body
  ctx.fillRect(-7, -2.4, 11, 4.8);
  ctx.fillStyle = "#dc2626"; // the nose, the fins
  ctx.beginPath();
  ctx.moveTo(4, -2.4);
  ctx.lineTo(9, 0);
  ctx.lineTo(4, 2.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, -2.4);
  ctx.lineTo(-9, -5);
  ctx.lineTo(-4, -2.4);
  ctx.moveTo(-7, 2.4);
  ctx.lineTo(-9, 5);
  ctx.lineTo(-4, 2.4);
  ctx.fill();
  ctx.restore();
}

/**
 * The tractor's bomb at `p` (0…1) of its life: a white flash over everything, a fireball turning to smoke, a stem
 * rising to a mushroom cap, dust rolling out along the ground; all fading at the end.
 */
/**
 * The bombers past the endless road's last wave (p: 0 → 1 across the map): five planes in a V, top to bottom, their bombs
 * falling behind them while over the middle of the map.
 */
function drawRaid(ctx: CanvasRenderingContext2D, p: number, t: number) {
  const lead = -90 + p * (H + 220);
  for (const shadow of [true, false])
    for (let i = 0; i < 5; i++) {
      const side = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2);
      const x = W / 2 + side * 58;
      const y = lead - Math.abs(side) * 46;
      ctx.save();
      ctx.translate(x + (shadow ? 26 : 0), y + (shadow ? 38 : 0));
      if (!shadow && p > 0.3 && p < 0.62)
        for (let k = 1; k <= 3; k++) {
          // the bombs, dropping behind
          const by = -10 - k * 22 - ((t * 60) % 22);
          ctx.fillStyle = "#1f2937";
          ctx.beginPath();
          ctx.ellipse(0, by, 2.6, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      ctx.rotate(Math.PI / 2);
      ctx.scale(1.7, 1.7);
      if (shadow) ctx.globalAlpha = 0.2;
      drawPlaneTop(ctx, t * 3, shadow);
      ctx.restore();
    }
}

function drawNuke(ctx: CanvasRenderingContext2D, x: number, y: number, p: number) {
  if (p < 0 || p > 1) return;
  ctx.save();
  // the flash
  if (p < 0.14) {
    ctx.globalAlpha = (1 - p / 0.14) * 0.75;
    ctx.fillStyle = "#fff7ed";
    ctx.fillRect(0, 0, W, H);
  }
  const fade = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
  const ground = y + 46;
  const rise = Math.min(1, p / 0.45); // the cloud going up
  const top = ground - 30 - rise * 70;
  // hot (orange) at first, smoke (grey) after
  const heat = Math.max(0, 1 - p / 0.35);
  const mix = (a: number[], b: number[]) => a.map((v, i) => Math.round(v * heat + b[i] * (1 - heat)));
  const [r1, g1, b1] = mix([253, 186, 116], [120, 113, 108]);
  const [r2, g2, b2] = mix([249, 115, 22], [87, 83, 78]);
  // dust along the ground
  ctx.globalAlpha = 0.55 * fade;
  ctx.fillStyle = `rgb(${r1},${g1},${b1})`;
  for (let k = -4; k <= 4; k++) {
    ctx.beginPath();
    ctx.arc(x + k * (10 + p * 22), ground + Math.abs(k) * 1.5, 9 + p * 10 - Math.abs(k) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // the stem
  ctx.globalAlpha = 0.8 * fade;
  ctx.fillStyle = `rgb(${r2},${g2},${b2})`;
  ctx.beginPath();
  ctx.moveTo(x - 9 - p * 4, ground);
  ctx.quadraticCurveTo(x - 6, (ground + top) / 2, x - 7, top + 8);
  ctx.lineTo(x + 7, top + 8);
  ctx.quadraticCurveTo(x + 6, (ground + top) / 2, x + 9 + p * 4, ground);
  ctx.closePath();
  ctx.fill();
  // the cap: puffs round a swelling ring, a darker underside, a glow in the middle while hot
  const capR = 16 + rise * 26;
  ctx.fillStyle = `rgb(${r2},${g2},${b2})`;
  ctx.beginPath();
  ctx.ellipse(x, top + capR * 0.35, capR * 1.05, capR * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgb(${r1},${g1},${b1})`;
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * capR * 0.8, top + Math.sin(a) * capR * 0.38 - 4, capR * 0.42 + Math.sin(k * 7.3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, top - capR * 0.18, capR * 0.6, 0, Math.PI * 2);
  ctx.fill();
  if (heat > 0) {
    ctx.globalAlpha = heat * fade;
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(x, top, capR * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The faces on a level of the map: a few, overlapping, and how many more. */
function Faces({ people }: { people: Climber[] }) {
  if (!people.length) return null;
  const shown = people.slice(0, 3);
  return (
    <span className="pointer-events-none absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center -space-x-1.5">
      {shown.map((c) => (
        <span key={c.id} title={c.name} className={`rounded-full ring-2 ${c.id === "me" ? "ring-ember" : "ring-bg"}`}>
          <Avatar url={c.avatarUrl} size={18} alt={c.name} />
        </span>
      ))}
      {people.length > 3 && (
        <span className="z-10 rounded-full bg-raised px-1 text-[9px] font-bold leading-[18px] text-ink ring-2 ring-bg">
          +{people.length - 3}
        </span>
      )}
    </span>
  );
}

function useSounds() {
  const ctx = useRef<AudioContext | null>(null);
  const tone = useCallback((freq: number, at: number, ms: number, vol = 0.05, type: OscillatorType = "triangle") => {
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, c.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + ms / 1000);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + at);
      o.stop(c.currentTime + at + ms / 1000 + 0.02);
    } catch {
      /* no sound */
    }
  }, []);
  return useCallback(
    (s: string) => {
      if (s === "coin") tone(988, 0, 70, 0.04, "square");
      else if (s === "merge") tone(523, 0, 110);
      else if (s === "up") [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 160, 0.06));
      else if (s === "leak") tone(140, 0, 220, 0.08, "sawtooth");
      else if (s === "wave") [392, 523].forEach((f, i) => tone(f, i * 0.1, 140));
      else if (s === "boss") [196, 185, 175].forEach((f, i) => tone(f, i * 0.18, 260, 0.08, "sawtooth"));
      else if (s === "boom") {
        // a bang: two low growls, falling
        tone(70, 0, 520, 0.13, "sawtooth");
        tone(48, 0.03, 650, 0.12, "square");
        tone(34, 0.08, 700, 0.1, "triangle");
      } else if (s === "stun") tone(110, 0, 160, 0.06, "square");
      else if (s === "sell") tone(330, 0, 90);
      else if (s === "doom") [220, 208, 196].forEach((f, i) => tone(f, i * 0.12, 200, 0.07, "square"));
      else if (s === "light") tone(880, 0, 60, 0.04, "square");
      else if (s === "win") [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 220, 0.07));
      else if (s === "lose") [330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 260, 0.07, "sawtooth"));
    },
    [tone],
  );
}

// ---------- drawing ----------

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Each chapter's land: its colours, and what grows on it. */
const LANDS: Record<number, { top: string; bottom: string; road: string }> = {
  1: { top: "#1e3b2c", bottom: "#2f5a3b", road: "#6b5844" },
  2: { top: "#244238", bottom: "#46714a", road: "#74624b" },
  3: { top: "#34393f", bottom: "#4f5a52", road: "#6f6658" },
  4: { top: "#3b2f2a", bottom: "#5b4a3a", road: "#6b5844" },
};
/** The endless road's own land: a forest, thick with trees (it is looked at for a long time). */
const FOREST = { top: "#1f3527", bottom: "#355a35", road: "#6b5844" };

/** What stands round the road. */
type ThingKind =
  | "tree"
  | "pine"
  | "bush"
  | "rock"
  | "karst"
  | "house"
  | "stilt"
  | "stone"
  | "bamboo"
  | "palm"
  | "peach"
  | "plum"
  | "tea"
  | "lamp"
  | "corn"
  | "fall"
  | "gold"
  | "bare"
  | "snowpine"
  | "snowman";
/**
 * A level's land, by the place it is: what stands there (kinds, by weight; `n` of them), the little flowers in the grass,
 * rice or tea terraces, water (a river across, or a lake) and clouds low over the passes.
 */
type Scene = {
  things: [ThingKind, number][];
  n: number;
  dots?: string[];
  terrace?: boolean;
  water?: "river" | "lake";
  clouds?: number;
  /** The grass's lighter patches and its tufts (default: green). */
  patch?: string;
  tuft?: string;
};
const SCENES: Record<number, Scene> = {
  1: {
    things: [
      ["house", 4],
      ["tree", 4],
      ["lamp", 1.5],
      ["bush", 1.5],
    ],
    n: 80,
  }, // Rời Hà Nội
  2: {
    things: [
      ["tree", 5],
      ["lamp", 2],
      ["bush", 2],
      ["house", 1],
    ],
    n: 70,
    terrace: true,
  }, // Đại lộ Thăng Long
  3: {
    things: [
      ["pine", 4.5],
      ["tree", 2.5],
      ["rock", 2],
      ["bush", 1],
    ],
    n: 120,
  }, // Dốc Cun
  4: {
    things: [
      ["pine", 5],
      ["rock", 3],
      ["bush", 2],
    ],
    n: 110,
    clouds: 4,
  }, // Đèo Thung Khe
  5: {
    things: [
      ["stilt", 2],
      ["palm", 2.5],
      ["bamboo", 2],
      ["tree", 2],
      ["bush", 1.5],
    ],
    n: 80,
    terrace: true,
  }, // Mai Châu
  6: {
    things: [
      ["plum", 3.5],
      ["tea", 3.5],
      ["tree", 1.5],
      ["pine", 1.5],
    ],
    n: 100,
    dots: ["#f8fafc", "#fef9c3"],
  }, // Mộc Châu
  7: {
    things: [
      ["tea", 7],
      ["tree", 1.5],
      ["plum", 1.5],
    ],
    n: 150,
    terrace: true,
  }, // Đồi chè trái tim
  8: {
    things: [
      ["pine", 5],
      ["tree", 2.5],
      ["rock", 2.5],
    ],
    n: 120,
  }, // Bắc Yên
  9: {
    things: [
      ["pine", 5.5],
      ["rock", 2.5],
      ["bush", 2],
    ],
    n: 110,
    clouds: 6,
  }, // Đường lên Tà Xùa
  10: {
    things: [
      ["rock", 5],
      ["bush", 3],
      ["pine", 2],
    ],
    n: 80,
    clouds: 8,
  }, // Sống lưng khủng long
  11: {
    things: [
      ["karst", 4],
      ["corn", 3],
      ["rock", 2],
      ["pine", 1],
    ],
    n: 100,
  }, // Dốc Bắc Sum
  12: {
    things: [
      ["karst", 4.5],
      ["pine", 3.5],
      ["corn", 2],
    ],
    n: 100,
    clouds: 3,
  }, // Cổng trời Quản Bạ
  13: {
    things: [
      ["pine", 7],
      ["karst", 2],
      ["rock", 1],
    ],
    n: 140,
  }, // Yên Minh
  14: {
    things: [
      ["stone", 3.5],
      ["karst", 3],
      ["tree", 2],
      ["corn", 1.5],
    ],
    n: 90,
    dots: ["#f9a8d4", "#e879f9", "#fbcfe8"],
  }, // Đồng Văn: tam giác mạch
  15: {
    things: [
      ["karst", 7],
      ["rock", 3],
    ],
    n: 100,
    water: "river",
  }, // Mã Pí Lèng: sông Nho Quế
  16: {
    things: [
      ["tree", 5],
      ["bamboo", 3],
      ["bush", 2],
    ],
    n: 140,
  }, // Vị Xuyên
  17: {
    things: [
      ["bamboo", 3.5],
      ["palm", 2.5],
      ["tree", 2.5],
      ["stilt", 1.5],
    ],
    n: 100,
    terrace: true,
  }, // Tuyên Quang
  18: {
    things: [
      ["tree", 4.5],
      ["pine", 3.5],
      ["rock", 2],
    ],
    n: 140,
  }, // Đèo Khế
  19: {
    things: [
      ["peach", 4.5],
      ["house", 2.5],
      ["lamp", 1.5],
      ["tree", 1.5],
    ],
    n: 90,
    water: "river",
    dots: ["#f9a8d4", "#fda4af"],
  }, // Cầu Nhật Tân
  20: {
    things: [
      ["tree", 4],
      ["house", 2.5],
      ["lamp", 2],
      ["peach", 1.5],
    ],
    n: 80,
    water: "lake",
  }, // Hồ Tây
};
/** The endless road's forest. */
const FOREST_SCENE: Scene = {
  things: [
    ["tree", 38],
    ["pine", 32],
    ["bush", 20],
    ["rock", 10],
  ],
  n: 220,
};
/** The endless road's land by the season, turning every SEASON_WAVES waves: spring, summer (the forest), autumn, winter. */
const SEASON_WAVES = 10;
const SEASONS: { name: string; land: { top: string; bottom: string; road: string }; scene: Scene }[] = [
  {
    name: "🌸 Mùa xuân",
    land: { top: "#24432f", bottom: "#3f6b3d", road: "#6b5844" },
    scene: {
      things: [
        ["tree", 28],
        ["peach", 18],
        ["plum", 12],
        ["bush", 16],
        ["pine", 18],
        ["rock", 8],
      ],
      n: 220,
      dots: ["#f9a8d4", "#fde047", "#f8fafc", "#fbcfe8"],
    },
  },
  { name: "☀️ Mùa hạ", land: FOREST, scene: FOREST_SCENE },
  {
    name: "🍂 Mùa thu",
    land: { top: "#3b3020", bottom: "#5e4b2a", road: "#6b5844" },
    scene: {
      things: [
        ["fall", 34],
        ["gold", 24],
        ["pine", 16],
        ["bush", 12],
        ["rock", 10],
      ],
      n: 220,
      dots: ["#ea580c", "#dc2626", "#facc15", "#b45309"],
      patch: "rgba(217,119,6,0.09)",
      tuft: "rgba(202,138,4,0.4)",
    },
  },
  {
    name: "❄️ Mùa đông",
    land: { top: "#c7d2de", bottom: "#e7edf3", road: "#57534e" },
    scene: {
      things: [
        ["snowpine", 46],
        ["bare", 26],
        ["rock", 14],
        ["snowman", 3],
      ],
      n: 200,
      dots: ["#ffffff", "#dbeafe"],
      patch: "rgba(255,255,255,0.45)",
      tuft: "rgba(100,116,139,0.35)",
      clouds: 4,
    },
  },
];
/** How long the land takes to turn to the next season (real ms). */
const SEASON_FADE = 3500;
const seasonOf = (wave: number) => Math.floor(Math.max(0, wave - 1) / SEASON_WAVES) % SEASONS.length;

/** A small gold star (centred at x, y), outlined. */
function starShape(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, r: number) {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r : R;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = "#facc15";
  ctx.fill();
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

/** A plane or a bird crossing the map, seen from above (Bốc Đầu's: the white plane with its red stripe, the dark bird). */
type Flyer = { k: "plane" | "bird" | "santa"; x: number; y: number; vx: number; vy: number; ph: number };
/** Christmas time (1 December to 6 January): Santa's sleigh is in the sky too. */
const xmas = () => {
  const d = new Date();
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
};

/**
 * The sky over the road (every level's): now and then (every 4–9 s) a little plane, or a flock of birds, across it; moved
 * by `dt` (real s: 0 while paused) and drawn over everything, each with its shadow on the ground below.
 */
function flyBy(ctx: CanvasRenderingContext2D, sky: { list: Flyer[]; next: number }, now: number, dt: number) {
  if (!sky.next) sky.next = now + 3;
  if (dt > 0 && now >= sky.next) {
    sky.next = now + 4 + Math.random() * 5;
    const ltr = Math.random() < 0.5;
    const y0 = 40 + Math.random() * (H - 80);
    const y1 = Math.min(H - 20, Math.max(20, y0 + (Math.random() - 0.5) * 240));
    const santa = xmas() && Math.random() < 0.3;
    const plane = !santa && Math.random() < 0.35;
    const speed = santa ? 62 : plane ? 75 : 48;
    const [x0, x1] = ltr ? [-40, W + 40] : [W + 40, -40];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const [vx, vy] = [((x1 - x0) / len) * speed, ((y1 - y0) / len) * speed];
    if (santa) sky.list.push({ k: "santa", x: x0, y: y0, vx, vy, ph: 0 });
    else if (plane) sky.list.push({ k: "plane", x: x0, y: y0, vx, vy, ph: 0 });
    else
      for (let i = 0, n = 6 + Math.floor(Math.random() * 5); i < n; i++) {
        // a loose V behind the first
        const back = i * 12;
        const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9;
        const [ux, uy] = [vx / speed, vy / speed];
        sky.list.push({ k: "bird", x: x0 - ux * back - uy * side, y: y0 - uy * back + ux * side, vx, vy, ph: Math.random() * 6 });
      }
  }
  for (const f of sky.list) {
    f.x += f.vx * dt;
    f.y += f.vy * dt;
  }
  sky.list = sky.list.filter((f) => f.x > -120 && f.x < W + 120 && f.y > -120 && f.y < H + 120);
  for (const f of sky.list) {
    const a = Math.atan2(f.vy, f.vx);
    for (const shadow of [true, false]) {
      ctx.save();
      ctx.translate(f.x + (shadow ? (f.k === "bird" ? 10 : 18) : 0), f.y + (shadow ? (f.k === "bird" ? 14 : 26) : 0));
      ctx.rotate(a);
      if (shadow) ctx.globalAlpha = 0.18;
      if (f.k === "santa") drawSantaTop(ctx, now, shadow);
      else if (f.k === "plane") drawPlaneTop(ctx, now, shadow);
      else drawBirdTop(ctx, now + f.ph, shadow);
      ctx.restore();
    }
  }
}
/** The little plane from above, nose to +x: its white body and red stripe, the wings, the tail, the spinning propeller. */
function drawPlaneTop(ctx: CanvasRenderingContext2D, t: number, shadow: boolean) {
  const c = (col: string) => (shadow ? "#000" : col);
  ctx.fillStyle = c("#cbd5e1"); // the wings, and the tail's
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.lineTo(-2, -20);
  ctx.lineTo(-7, -20);
  ctx.lineTo(-5, -2);
  ctx.lineTo(-5, 2);
  ctx.lineTo(-7, 20);
  ctx.lineTo(-2, 20);
  ctx.lineTo(4, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, -1);
  ctx.lineTo(-19, -8);
  ctx.lineTo(-21, -8);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-21, 8);
  ctx.lineTo(-19, 8);
  ctx.lineTo(-15, 1);
  ctx.fill();
  ctx.fillStyle = c("#f8fafc"); // the body
  ctx.beginPath();
  ctx.ellipse(-3, 0, 17, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (shadow) return;
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = "#ef4444"; // the red stripe along it, and on the wing tips
  ctx.fillRect(-16, -0.8, 24, 1.6);
  ctx.fillRect(-6.5, -20, 4, 2.5);
  ctx.fillRect(-6.5, 17.5, 4, 2.5);
  ctx.fillStyle = "#38bdf8"; // the cockpit
  ctx.beginPath();
  ctx.ellipse(6, 0, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(31,41,55,0.8)"; // the propeller, a blur turning
  ctx.lineWidth = 1.6;
  const blade = Math.abs(Math.sin(t * 40)) * 6 + 1.5;
  ctx.beginPath();
  ctx.moveTo(14.5, -blade);
  ctx.lineTo(14.5, blade);
  ctx.stroke();
}
/**
 * Santa's sleigh from above, heading +x: two pairs of reindeer in front (antlers, legs running), the reins back to a red
 * sleigh on gold runners, Santa in it (hat, white trim) with his sack, and a trail of sparkles behind.
 */
function drawSantaTop(ctx: CanvasRenderingContext2D, t: number, shadow: boolean) {
  const c = (col: string) => (shadow ? "#000" : col);
  ctx.scale(1.6, 1.6); // (bigger than the plane: it's to be seen)
  if (!shadow)
    for (let k = 0; k < 6; k++) {
      // the sparkles left behind
      const x = -40 - k * 9 - ((t * 40) % 9);
      const y = Math.sin(t * 6 + k * 1.7) * 5;
      ctx.globalAlpha = 0.85 - k * 0.13;
      ctx.fillStyle = k % 2 ? "#fde68a" : "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, 1.6 - k * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.globalAlpha = shadow ? 0.18 : 1;
  // the reins
  ctx.strokeStyle = c("#78350f");
  ctx.lineWidth = 0.8;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-14, side * 4);
    ctx.lineTo(30, side * 4.5);
    ctx.stroke();
  }
  // the reindeer: two pairs, the first ahead
  for (const [rx, ry] of [
    [12, -5],
    [12, 5],
    [30, -5],
    [30, 5],
  ]) {
    const run = Math.sin(t * 14 + rx) * 2.2;
    ctx.strokeStyle = c("#5b3a1e");
    ctx.lineWidth = 1.2;
    ctx.beginPath(); // the legs, running
    ctx.moveTo(rx - 3, ry);
    ctx.lineTo(rx - 4 - run, ry + (ry > 0 ? 3 : -3));
    ctx.moveTo(rx + 3, ry);
    ctx.lineTo(rx + 4 + run, ry + (ry > 0 ? 3 : -3));
    ctx.stroke();
    ctx.fillStyle = c("#92400e");
    ctx.beginPath(); // the body, the head
    ctx.ellipse(rx, ry, 5.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rx + 6.5, ry, 2.2, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (shadow) continue;
    ctx.strokeStyle = "#d6b98c"; // the antlers
    ctx.lineWidth = 0.9;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(rx + 6, ry + s * 1.2);
      ctx.lineTo(rx + 4, ry + s * 4.5);
      ctx.moveTo(rx + 4.8, ry + s * 3.2);
      ctx.lineTo(rx + 6.5, ry + s * 4.6);
      ctx.stroke();
    }
    ctx.fillStyle = "#1f2937";
    ctx.beginPath();
    ctx.arc(rx + 8.4, ry, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // the sleigh: gold runners, a red body
  ctx.strokeStyle = c("#facc15");
  ctx.lineWidth = 1.4;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-32, s * 7);
    ctx.lineTo(-10, s * 7);
    ctx.quadraticCurveTo(-5, s * 7, -6, s * 3.5);
    ctx.stroke();
  }
  ctx.fillStyle = c("#dc2626");
  roundRect(ctx, -30, -6, 20, 12, 4);
  ctx.fill();
  if (shadow) return;
  ctx.strokeStyle = "#7f1d1d";
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // the sack, Santa (his coat, its trim, his face, the hat and its bobble)
  ctx.fillStyle = "#a16207";
  ctx.beginPath();
  ctx.arc(-26, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(-17, 0, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#fcd9b6";
  ctx.beginPath();
  ctx.arc(-14.5, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); // the beard
  ctx.arc(-12.8, 0, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.moveTo(-17, -2.2);
  ctx.lineTo(-17, 2.2);
  ctx.lineTo(-22, 1.5 + Math.sin(t * 5));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-22, 1.5 + Math.sin(t * 5), 1.1, 0, Math.PI * 2);
  ctx.fill();
}

/** A bird from above, head to +x: dark, outlined in white, its wings beating. */
function drawBirdTop(ctx: CanvasRenderingContext2D, t: number, shadow: boolean) {
  const flap = 0.45 + Math.abs(Math.sin(t * 9)) * 0.55; // how far the wings reach out
  const wings = () => {
    ctx.beginPath();
    ctx.moveTo(-6, -11 * flap);
    ctx.quadraticCurveTo(-1, -5 * flap, 1, 0);
    ctx.quadraticCurveTo(-1, 5 * flap, -6, 11 * flap);
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (!shadow) {
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 3.4;
    wings();
  }
  ctx.strokeStyle = shadow ? "#000" : "#1f2937";
  ctx.lineWidth = 1.8;
  wings();
  ctx.fillStyle = shadow ? "#000" : "#1f2937";
  ctx.beginPath();
  ctx.ellipse(-1, 0, 4.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (shadow) return;
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(3, -1);
  ctx.lineTo(6, 0);
  ctx.lineTo(3, 1);
  ctx.fill();
}

/** One thing that stands, drawn at (0, 0) (its foot), its shadow first. */
function drawThing(ctx: CanvasRenderingContext2D, k: ThingKind) {
  const tall =
    k === "tree" ||
    k === "peach" ||
    k === "plum" ||
    k === "palm" ||
    k === "karst" ||
    k === "house" ||
    k === "stilt" ||
    k === "stone" ||
    k === "fall" ||
    k === "gold" ||
    k === "bare";
  ctx.fillStyle = "rgba(0,0,0,0.25)"; // the shadow, to the lower right
  ctx.beginPath();
  ctx.ellipse(3, 2, tall ? 10 : k === "pine" ? 7 : 6, tall ? 4.5 : 3, 0, 0, Math.PI * 2);
  ctx.fill();
  const blobs = (list: readonly (readonly [number, number, number, string])[]) => {
    for (const [cx, cy, r, c] of list) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const roof = (w: number, h: number, wall: string, tile: string, ridge: string) => {
    ctx.fillStyle = wall;
    ctx.fillRect(-w, -h, w * 2, h);
    ctx.fillStyle = tile;
    ctx.beginPath();
    ctx.moveTo(-w - 2, -h);
    ctx.lineTo(-w + 3, -h - 7);
    ctx.lineTo(w - 3, -h - 7);
    ctx.lineTo(w + 2, -h);
    ctx.fill();
    ctx.fillStyle = ridge;
    ctx.fillRect(-w + 3, -h - 8, w * 2 - 6, 1.5);
  };
  if (k === "tree") {
    ctx.fillStyle = "#4a3222";
    ctx.fillRect(-1.5, -4, 3, 5);
    blobs([
      [0, -10, 9, "#166534"],
      [-5, -7, 6, "#15803d"],
      [5, -7, 6, "#15803d"],
      [-2, -13, 4.5, "#22c55e"],
    ]);
  } else if (k === "fall" || k === "gold") {
    // autumn's trees: red and orange, or gold
    ctx.fillStyle = "#4a3222";
    ctx.fillRect(-1.5, -4, 3, 5);
    blobs(
      k === "fall"
        ? [
            [0, -10, 9, "#9a3412"],
            [-5, -7, 6, "#c2410c"],
            [5, -7, 6, "#dc2626"],
            [-2, -13, 4.5, "#f97316"],
          ]
        : [
            [0, -10, 9, "#a16207"],
            [-5, -7, 6, "#ca8a04"],
            [5, -7, 6, "#d97706"],
            [-2, -13, 4.5, "#facc15"],
          ],
    );
  } else if (k === "bare") {
    // winter's bare tree: its branches, a little snow on them
    ctx.strokeStyle = "#57412f";
    ctx.lineCap = "round";
    for (const [w, x1, y1, x2, y2] of [
      [2.4, 0, 1, 0, -12],
      [1.4, 0, -5, -6, -11],
      [1.4, 0, -7, 6, -13],
      [1, 0, -11, -3, -16],
      [1, 0, -11, 3, -17],
    ] as const) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    blobs([
      [-6, -11.5, 1.3, "#f8fafc"],
      [6, -13.5, 1.3, "#f8fafc"],
      [0, -12.5, 1.4, "#f8fafc"],
    ]);
  } else if (k === "snowpine") {
    // a pine under snow
    ctx.fillStyle = "#3f2a1d";
    ctx.fillRect(-1, -2, 2, 3);
    for (const [w, top] of [
      [7, -9],
      [5.5, -13],
      [4, -16.5],
    ] as const) {
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.moveTo(0, top - 5);
      ctx.lineTo(-w, top + 6);
      ctx.lineTo(w, top + 6);
      ctx.fill();
      ctx.fillStyle = "#f1f5f9";
      ctx.beginPath();
      ctx.moveTo(0, top - 5);
      ctx.lineTo(-w * 0.55, top + 1);
      ctx.lineTo(w * 0.55, top + 1);
      ctx.fill();
    }
  } else if (k === "snowman") {
    // a snowman: two balls, coal eyes, a carrot nose, a red scarf
    blobs([
      [0, -4, 5, "#f8fafc"],
      [0, -11, 3.6, "#ffffff"],
    ]);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-3.5, -8.2, 7, 1.6);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-1.6, -12.4, 0.9, 0.9);
    ctx.fillRect(0.8, -12.4, 0.9, 0.9);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(-0.2, -11.2, 2.4, 0.9);
  } else if (k === "peach" || k === "plum") {
    // a tree in blossom: Nhật Tân's peach (pink), Mộc Châu's plum (white)
    const [a, b, c] = k === "peach" ? ["#db2777", "#f472b6", "#fbcfe8"] : ["#d6d3d1", "#f5f5f4", "#ffffff"];
    ctx.strokeStyle = "#4a3222";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, -6);
    ctx.lineTo(-4, -10);
    ctx.moveTo(0, -6);
    ctx.lineTo(4, -11);
    ctx.stroke();
    blobs([
      [0, -10, 7.5, a],
      [-5, -8, 5, b],
      [5, -9, 5, b],
      [-1, -13, 4, c],
      [3, -6, 2.5, c],
    ]);
  } else if (k === "pine") {
    ctx.fillStyle = "#3f2a1d";
    ctx.fillRect(-1, -2, 2, 3);
    for (const [w, top, c] of [
      [7, -9, "#14532d"],
      [5.5, -13, "#166534"],
      [4, -16.5, "#1d7a3e"],
    ] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, top - 5);
      ctx.lineTo(-w, top + 6);
      ctx.lineTo(w, top + 6);
      ctx.fill();
    }
  } else if (k === "bush" || k === "tea") {
    // a bush (with berries), or a round, clipped tea bush
    blobs(
      k === "tea"
        ? [
            [0, -3, 5, "#15803d"],
            [-1.5, -4.5, 2.5, "#4ade80"],
          ]
        : [
            [-3, -3, 3.5, "#166534"],
            [3, -3, 3.5, "#166534"],
            [0, -3, 4.5, "#166534"],
          ],
    );
    if (k === "bush") {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-2, -5, 1.2, 1.2);
      ctx.fillRect(2, -3, 1.2, 1.2);
    }
  } else if (k === "rock") {
    ctx.fillStyle = "#78716c";
    ctx.beginPath();
    ctx.ellipse(0, -2, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a8a29e";
    ctx.beginPath();
    ctx.ellipse(-1, -3, 2.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (k === "karst") {
    // a grey limestone peak, green in its cracks
    ctx.fillStyle = "#57534e";
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.quadraticCurveTo(-8, -9, -2, -18);
    ctx.quadraticCurveTo(1, -20, 3, -15);
    ctx.quadraticCurveTo(8, -8, 9, 2);
    ctx.fill();
    ctx.fillStyle = "#a8a29e";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(-5, -9, -1, -16);
    ctx.quadraticCurveTo(-1, -6, 0, 0);
    ctx.fill();
    blobs([
      [4, -8, 2, "#3f6212"],
      [-4, -4, 1.8, "#4d7c0f"],
      [1, -14, 1.4, "#4d7c0f"],
    ]);
  } else if (k === "house") {
    roof(7, 8, "#f5f5f4", "#b45309", "#7c2d12"); // a town house, its tiled roof
    ctx.fillStyle = "#60a5fa";
    ctx.fillRect(-4, -6, 2.5, 2.5);
    ctx.fillRect(1.5, -6, 2.5, 2.5);
  } else if (k === "stone") {
    roof(7, 7, "#a8a29e", "#44403c", "#1c1917"); // Đồng Văn: stone walls, dark yin-yang tiles
    ctx.fillStyle = "#292524";
    ctx.fillRect(-1.5, -5, 3, 5);
  } else if (k === "stilt") {
    // a stilt house: its posts, the floor, the thatch
    ctx.fillStyle = "#713f12";
    for (const x of [-6, -2, 2, 6]) ctx.fillRect(x - 0.6, -4, 1.2, 5);
    ctx.fillStyle = "#a16207";
    ctx.fillRect(-8, -8, 16, 4);
    ctx.fillStyle = "#ca8a04";
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-4, -16);
    ctx.lineTo(4, -16);
    ctx.lineTo(10, -8);
    ctx.fill();
  } else if (k === "bamboo") {
    // a clump of bamboo: thin canes, leaves at the top
    ctx.strokeStyle = "#65a30d";
    ctx.lineWidth = 1.2;
    for (const [x, h, lean] of [
      [-3, 18, -3],
      [-1, 21, -1],
      [1, 20, 1.5],
      [3, 17, 3],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x, 1);
      ctx.quadraticCurveTo(x, -h / 2, x + lean, -h);
      ctx.stroke();
      ctx.fillStyle = "#4d7c0f";
      ctx.beginPath();
      ctx.ellipse(x + lean, -h, 3.5, 1.4, lean / 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (k === "palm") {
    // a palm (an areca, a coconut): a thin trunk, its fronds spread round the top
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.quadraticCurveTo(2, -8, 1, -16);
    ctx.stroke();
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    for (let a = 0; a < 7; a++) {
      const ang = (a / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(1, -16);
      ctx.quadraticCurveTo(1 + Math.cos(ang) * 5, -19 + Math.sin(ang) * 3, 1 + Math.cos(ang) * 9, -15 + Math.sin(ang) * 5);
      ctx.stroke();
    }
  } else if (k === "lamp") {
    // a street lamp, lit
    ctx.fillStyle = "#475569";
    ctx.fillRect(-0.8, -16, 1.6, 17);
    ctx.fillRect(-0.8, -16, 5, 1.4);
    const glow = ctx.createRadialGradient(4, -14, 0, 4, -14, 7);
    glow.addColorStop(0, "rgba(254,240,138,0.9)");
    glow.addColorStop(1, "rgba(254,240,138,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(4, -14, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // corn on the hillside: green stalks, a yellow cob
    ctx.strokeStyle = "#65a30d";
    ctx.lineWidth = 1.2;
    for (const x of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(x, 1);
      ctx.lineTo(x, -9);
      ctx.moveTo(x, -5);
      ctx.lineTo(x + 3, -8);
      ctx.stroke();
    }
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0.5, -7, 1.6, 3);
  }
}

/**
 * The land round the road, by its scene: water first (under the road: a bridge), terraces, the grass (lighter patches,
 * tufts, little flowers), then what stands (placed, then drawn from the back, the top, to the front), clouds over it
 * all; nothing on the road, the parking spots or the water.
 */
function drawScene(ctx: CanvasRenderingContext2D, m: MapDef, rnd: () => number, sc: Scene, ground: CanvasGradient) {
  const pts: [number, number][] = [];
  for (let d = 0; d <= m.len; d += 8) pts.push(posAt(m, d));
  // the water: a river across (a chain of ellipses), or a lake
  const pools: [number, number, number, number][] = [];
  if (sc.water === "river") {
    const y0 = H * (0.3 + rnd() * 0.4);
    for (let x = -20; x <= W + 20; x += 14) pools.push([x, y0 + Math.sin(x / 50) * 26, 16, 13]);
  } else if (sc.water === "lake") {
    const [lx, ly] = [W * (0.3 + rnd() * 0.4), H * (0.3 + rnd() * 0.4)];
    for (let i = 0; i < 5; i++) pools.push([lx + (rnd() - 0.5) * 110, ly + (rnd() - 0.5) * 90, 36 + rnd() * 20, 26 + rnd() * 14]);
  }
  const wet = (x: number, y: number, r: number) =>
    pools.some(([px, py, rx, ry]) => ((x - px) / (rx + r)) ** 2 + ((y - py) / (ry + r)) ** 2 < 1);
  for (const [c, grow] of [
    ["#1e3a5f", 3],
    ["#2563eb", 0],
  ] as const) {
    ctx.fillStyle = c;
    for (const [px, py, rx, ry] of pools) {
      ctx.beginPath();
      ctx.ellipse(px, py, rx + grow, ry + grow, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // a parking spot in the water stands on a little landing of its own, a bank round it
  for (const sl of m.slots) {
    if (!wet(sl.x, sl.y, 30)) continue;
    roundRect(ctx, sl.x - 29, sl.y - 26, 58, 52, 12);
    ctx.fillStyle = "#1e3a5f";
    ctx.fill();
    roundRect(ctx, sl.x - 27, sl.y - 24, 54, 48, 11);
    ctx.fillStyle = ground;
    ctx.fill();
  }
  const pad = (x: number, y: number) => m.slots.some((sl) => Math.abs(sl.x - x) < 31 && Math.abs(sl.y - y) < 28);
  if (pools.length) {
    ctx.strokeStyle = "rgba(191,219,254,0.35)"; // ripples
    ctx.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      if (!wet(x, y, -6) || pad(x, y)) continue;
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.quadraticCurveTo(x, y - 2, x + 4, y);
      ctx.stroke();
    }
  }
  const clear = (x: number, y: number, r: number) =>
    !pts.some(([px, py]) => Math.hypot(px - x, py - y) < 17 + r) &&
    !m.slots.some((s) => Math.abs(s.x - x) < 25 + r && Math.abs(s.y - y) < 22 + r) &&
    !wet(x, y, r + 2);
  if (sc.terrace) {
    // rice terraces and tea rows: soft curved lines
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const y = (i / 26) * H + rnd() * 8;
      ctx.strokeStyle = i % 2 ? "rgba(163,230,53,0.16)" : "rgba(20,83,45,0.35)";
      ctx.beginPath();
      ctx.moveTo(-10, y);
      for (let x = 0; x <= W + 20; x += 40) ctx.quadraticCurveTo(x + 20, y + (rnd() - 0.5) * 16, x + 40, y + (rnd() - 0.5) * 6);
      ctx.stroke();
    }
  }
  // the grass: lighter patches, tufts, little flowers
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    if (wet(x, y, 0)) continue;
    ctx.fillStyle = sc.patch ?? "rgba(132,204,22,0.07)";
    ctx.beginPath();
    ctx.ellipse(x, y, 18 + rnd() * 26, 8 + rnd() * 12, rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const dots = sc.dots ?? ["#fde047", "#f9a8d4", "#f8fafc", "#c4b5fd"];
  for (let i = 0; i < (sc.dots ? 320 : 160); i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    if (!clear(x, y, 0)) continue;
    if (i % 4 === 0 || sc.dots) {
      ctx.fillStyle = dots[i % dots.length];
      ctx.beginPath();
      ctx.arc(x, y, sc.dots ? 1.6 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = sc.tuft ?? "rgba(163,230,53,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 2, y);
      ctx.lineTo(x - 3, y - 3);
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 4);
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x + 3, y - 3);
      ctx.stroke();
    }
  }
  // what stands
  const total = sc.things.reduce((a, [, w]) => a + w, 0);
  const things: { x: number; y: number; k: ThingKind; s: number }[] = [];
  for (let i = 0; i < 1500 && things.length < sc.n; i++) {
    const x = rnd() * W;
    const y = rnd() * (H + 10);
    let pick = rnd() * total;
    const k = sc.things.find(([, w]) => (pick -= w) < 0)?.[0] ?? sc.things[0][0];
    const s = 0.75 + rnd() * 0.6;
    if (!clear(x, y, (k === "tree" || k === "karst" || k === "house" || k === "stone" || k === "stilt" ? 4 : 2) * s)) continue;
    things.push({ x, y, k, s });
  }
  things.sort((a, b) => a.y - b.y);
  for (const { x, y, k, s } of things) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    drawThing(ctx, k);
    ctx.restore();
  }
  // clouds low over the pass (soft, see-through)
  for (let i = 0; i < (sc.clouds ?? 0); i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = "rgba(241,245,249,0.13)";
      ctx.beginPath();
      ctx.ellipse(x + (j - 1.5) * 14, y + (j % 2) * 5, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The bikers' camp (drawn once, on the map): a black tent with flames along its foot, lit inside, a skull flag on top, and a campfire by it. */
function drawCamp(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // (the fire on the side toward the middle: the tent sits by the map's edge, either one)
  const fireX = x > W / 2 ? -26 : 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const poly = (pts: number[][], fill: string | CanvasGradient) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  // its shadow, and the guy ropes
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(3, 13, 25, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(214,211,209,0.55)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(-25, 13);
  ctx.moveTo(10, -18);
  ctx.lineTo(31, 10);
  ctx.stroke();
  // the side, then the front
  poly(
    [
      [0, -15],
      [10, -18],
      [27, 9],
      [18, 12],
    ],
    "#18181b",
  );
  const front = ctx.createLinearGradient(0, -15, 0, 12);
  front.addColorStop(0, "#3f3f46");
  front.addColorStop(1, "#1c1917");
  poly(
    [
      [-18, 12],
      [0, -15],
      [18, 12],
    ],
    front,
  );
  // flames along its foot (red, then orange in them)
  const flames = (h: number, colour: string) => {
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    for (let fx = -18; fx < 18; fx += 6) {
      ctx.quadraticCurveTo(fx + 1, 12 - h * 0.4, fx + 2.5, 12 - h);
      ctx.quadraticCurveTo(fx + 3.5, 12 - h * 0.45, fx + 6, 12);
    }
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  };
  flames(8, "#dc2626");
  flames(4.5, "#f59e0b");
  // the ridge, the seams
  ctx.strokeStyle = "#71717a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(10, -18);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(18, 12);
  ctx.stroke();
  // the door, open: warm light inside, its flaps pulled back
  const door = ctx.createLinearGradient(0, -4, 0, 12);
  door.addColorStop(0, "#fbbf24");
  door.addColorStop(1, "#9a3412");
  poly(
    [
      [-6.5, 12],
      [0, -4],
      [6.5, 12],
    ],
    door,
  );
  poly(
    [
      [-6.5, 12],
      [0, -4],
      [-9, 12],
    ],
    "#52525b",
  );
  poly(
    [
      [6.5, 12],
      [0, -4],
      [9, 12],
    ],
    "#3f3f46",
  );
  // the pole and its flag: black, a skull on it
  ctx.strokeStyle = "#a1a1aa";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(0, -29);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -29);
  ctx.quadraticCurveTo(6, -30.5, 12, -28.5);
  ctx.lineTo(12, -21.5);
  ctx.quadraticCurveTo(6, -23.5, 0, -22);
  ctx.closePath();
  ctx.fillStyle = "#0a0a0a";
  ctx.fill();
  ctx.strokeStyle = "#dc2626";
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.fillStyle = "#f5f5f4";
  ctx.beginPath();
  ctx.arc(6, -26.3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(5, -24.8, 2, 1.3);
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(5, -26.8, 0.8, 0.8);
  ctx.fillRect(6.4, -26.8, 0.8, 0.8);
  ctx.strokeStyle = "#f5f5f4";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(3.5, -23.2);
  ctx.lineTo(8.5, -21.9);
  ctx.moveTo(8.5, -23.2);
  ctx.lineTo(3.5, -21.9);
  ctx.stroke();
  // the campfire: stones round it, two logs crossed, the fire
  ctx.translate(fireX, 16);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    ctx.fillStyle = k % 2 ? "#78716c" : "#a8a29e";
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 6.5, Math.sin(a) * 3, 1.8, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-4.5, 1.5);
  ctx.lineTo(4.5, -1.5);
  ctx.moveTo(-4.5, -1.5);
  ctx.lineTo(4.5, 1.5);
  ctx.stroke();
  const fire = (w: number, h: number, colour: string) => {
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.quadraticCurveTo(-w, -h * 0.5, 0, -h);
    ctx.quadraticCurveTo(w * 0.3, -h * 0.55, w * 0.6, -h * 0.7);
    ctx.quadraticCurveTo(w, -h * 0.3, w, 0);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  };
  fire(4.2, 11, "#dc2626");
  fire(3, 8, "#f97316");
  fire(1.7, 5, "#fde047");
  ctx.restore();
}

/** The map, drawn once: the land, the road, the parking spots, the tent. */
function drawMap(m: MapDef, scale: number, chapter: number, n: number, season = 1): HTMLCanvasElement {
  const endless = m === MAPS.C || m === MAP_C_TURNED;
  const land = endless ? SEASONS[season].land : (LANDS[chapter] ?? LANDS[1]);
  const scene = endless ? SEASONS[season].scene : (SCENES[n] ?? SCENES[1]);
  const c = document.createElement("canvas");
  c.width = W * scale;
  c.height = H * scale;
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, land.top);
  g.addColorStop(1, land.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // what grows there, the same every time
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  drawScene(ctx, m, rnd, scene, g);
  // the road
  const road = (w: number, color: string, dash: number[] = []) => {
    ctx.beginPath();
    m.path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  road(32, "#3f3226");
  road(27, land.road);
  road(2, "rgba(250,230,160,0.55)", [8, 9]);
  // the parking spots
  for (const s of m.slots) {
    roundRect(ctx, s.x - 25, s.y - 22, 50, 44, 9);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", s.x, s.y);
  }
  // the start and the camp
  const [sx, sy] = posAt(m, 18);
  ctx.font = "16px sans-serif";
  ctx.fillStyle = "#000";
  ctx.fillText("🚩", sx, sy - 14);
  const [tx, ty] = m.tent;
  // a lit clearing round the tent, so it stands out
  const glow = ctx.createRadialGradient(tx, ty, 4, tx, ty, 34);
  glow.addColorStop(0, "rgba(253,186,116,0.55)");
  glow.addColorStop(1, "rgba(253,186,116,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(tx, ty, 34, 0, Math.PI * 2);
  ctx.fill();
  drawCamp(ctx, tx, ty - 4);
  return c;
}

/** Kim Anh (her photo for a face): on foot, or (riding) on an Exciter; faint while she hides. */
function drawBossKA(
  ctx: CanvasRenderingContext2D,
  t: number,
  phase: number,
  visible: boolean,
  punching: boolean,
  right: boolean,
  face: HTMLImageElement | null,
) {
  ctx.save();
  ctx.globalAlpha = visible ? 1 : 0.22;
  ctx.translate(0, 14);
  if (phase === 3) {
    ctx.save();
    ctx.scale(right ? 0.4 : -0.4, 0.4);
    drawBike(ctx, "exciter", t * 14, false);
    ctx.restore();
    ctx.translate(0, -12);
  }
  ctx.scale(0.4, 0.4);
  drawKimAnh(ctx, punching ? 1 : 0, face);
  ctx.restore();
  if (!visible) {
    ctx.font = "bold 9px sans-serif";
    ctx.fillStyle = "#e5e7eb";
    ctx.fillText("Seen ✓✓", 0, -34);
  }
}

/** The fog: a little cloud of puffs, drifting, swelling and shrinking (its emoji draws as a grey square on some phones). */
function drawFog(ctx: CanvasRenderingContext2D, t: number, id: number) {
  ctx.fillStyle = "#e5e7eb";
  for (const [px, py, pr] of [
    [-8, 2, 7],
    [0, -3, 9],
    [8, 2, 7],
    [0, 4, 8],
  ]) {
    ctx.beginPath();
    ctx.arc(
      px + Math.sin(t * 2 + px + id) * 1.6,
      py + Math.cos(t * 1.7 + px) * 0.8,
      pr * (1 + Math.sin(t * 2.4 + id + px) * 0.08),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

/** A level's foes, all its waves together: how many of each, and its boss. */
const armies = new Map<number, { rows: (readonly [FoeKind, number])[]; boss?: FoeKind }>();
/**
 * A level's army, worked out once: how many of each kind over its waves (the endless road: its kinds only, as many as
 * it has no end; its waves are as full past wave 14, only tougher), and its boss.
 */
function armyOf(level: LevelDef) {
  const had = armies.get(level.n);
  if (had) return had;
  const count = new Map<FoeKind, number>();
  for (let w = 1; w <= (level.endless ? 20 : wavesOf(level)); w++)
    for (const sp of waveOf(level, w)) if (!FOES[sp.kind].boss) count.set(sp.kind, (count.get(sp.kind) ?? 0) + 1);
  const order: FoeKind[] = ["ga", "cho", "muoi", "cub", "trau", "lead", "suong", "xeben", "gio"];
  const army = {
    rows: order.filter((k) => count.has(k)).map((k) => [k, count.get(k)!] as const),
    boss: level.endless ? undefined : level.boss,
  };
  armies.set(level.n, army);
  return army;
}
/** A boss, standing (the army's). */
function drawBossAt(ctx: CanvasRenderingContext2D, boss: FoeKind, t: number, face: HTMLImageElement | null) {
  if (boss === "den") drawLight(ctx, 0, 0, t, ["green", "yellow", "red"][Math.floor(t / 1.2) % 3], false);
  else if (boss === "chet") drawDeath(ctx, 0, 0, t, false, false);
  else if (boss === "kimanh") drawBossKA(ctx, t, 1, true, false, false, face);
  else if (boss === "bo" || boss === "khunglong") drawBeast(ctx, boss, 40, t, t * 30, false, 9, false);
  else if (boss === "phone") drawPhone(ctx, t, t % 6, (t + 3) % 9, false, false);
  else drawCat(ctx, 0, 0, t, false, false, false);
}

/**
 * The phone boss (the biggest, the last): a black body in a pulsing blue aura, its screen a feed scrolling by (posts sliding
 * up, a heart popping), a red badge counting, the camera notch. `buzz`: s since it sent notifications (it shakes, buzz lines
 * either side, bubbles fly up out of it); `scroll`: s since it hooked rides (signal rings spread out); charging: a cable and
 * plug, a battery filling, a lightning bolt; stunned: the screen grey and still.
 */
function drawPhone(ctx: CanvasRenderingContext2D, t: number, buzz: number, scroll: number, charging: boolean, stunned: boolean) {
  ctx.save();
  const w = 28;
  const h = 50;
  // the aura
  if (!stunned) {
    const a = ctx.createRadialGradient(0, 0, 10, 0, 0, 40);
    a.addColorStop(0, `rgba(56,189,248,${charging ? 0.45 : 0.25 + 0.12 * Math.sin(t * 3)})`);
    a.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
  }
  // the signal rings, just after it hooked rides
  if (!stunned && scroll < 1.2) {
    for (let k = 0; k < 3; k++) {
      const p = scroll / 1.2 + k * 0.18;
      if (p > 1) continue;
      ctx.strokeStyle = `rgba(147,197,253,${0.7 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -h / 2, 10 + p * 60, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }
  // it buzzes: a hard shake just after sending notifications, a slight one always
  const hard = !stunned && buzz < 0.7;
  ctx.translate(hard ? Math.sin(t * 95) * 2 : stunned ? 0 : Math.sin(t * 40) * 0.35, 0);
  if (hard) {
    ctx.strokeStyle = "rgba(253,230,138,0.9)";
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1])
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.arc(side * (w / 2 + 3), 0, 5 + k * 4, side < 0 ? Math.PI * 0.75 : -Math.PI * 0.25, side < 0 ? Math.PI * 1.25 : Math.PI * 0.25);
        ctx.stroke();
      }
  }
  // the shadow, the body
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(3, h / 2 + 3, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, -w / 2, -h / 2, w, h, 6);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#475569"; // the side buttons
  ctx.fillRect(w / 2, -12, 1.5, 8);
  ctx.fillRect(-w / 2 - 1.5, -14, 1.5, 5);
  // the screen
  const sx = -w / 2 + 2.5;
  const sy = -h / 2 + 4;
  const sw = w - 5;
  const sh = h - 8;
  ctx.save();
  roundRect(ctx, sx, sy, sw, sh, 4);
  ctx.clip();
  const g = ctx.createLinearGradient(0, sy, 0, sy + sh);
  g.addColorStop(0, stunned ? "#475569" : charging ? "#1e293b" : "#38bdf8");
  g.addColorStop(1, stunned ? "#1e293b" : charging ? "#0f172a" : "#6366f1");
  ctx.fillStyle = g;
  ctx.fillRect(sx, sy, sw, sh);
  if (charging) {
    // a battery filling, a bolt on it
    const p = (t * 0.9) % 1;
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-6, -9, 12, 18);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-2.5, -11, 5, 2);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(-5, 8 - 16 * p, 10, 16 * p);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(1.5, -6);
    ctx.lineTo(-3, 1);
    ctx.lineTo(0, 1);
    ctx.lineTo(-1.5, 6);
    ctx.lineTo(3, -1);
    ctx.lineTo(0, -1);
    ctx.closePath();
    ctx.fill();
  } else {
    // the feed: posts sliding up (still when stunned), each a picture and two lines of text
    const off = stunned ? 0 : (t * 14) % 16;
    for (let k = -1; k < 4; k++) {
      const y = sy + 6 + k * 16 - off;
      ctx.fillStyle = ["#f472b6", "#facc15", "#4ade80", "#fb923c"][(k + 4 + Math.floor((t * 14) / 16)) % 4];
      if (stunned) ctx.fillStyle = "#64748b";
      roundRect(ctx, sx + 2, y, sw - 4, 8, 1.5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(sx + 2, y + 10, sw - 8, 1.3);
      ctx.fillRect(sx + 2, y + 12.5, sw - 12, 1.3);
    }
    // a heart popping on the post now and then
    if (!stunned) {
      const p = (t * 0.7) % 1;
      if (p < 0.4) {
        ctx.globalAlpha = 1 - p / 0.4;
        ctx.fillStyle = "#ef4444";
        ctx.font = `${7 + p * 10}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("❤", 4, 2 - p * 8);
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.restore();
  ctx.fillStyle = "#0f172a"; // the notch
  roundRect(ctx, -4.5, sy + 0.5, 9, 2.8, 1.4);
  ctx.fill();
  if (charging) {
    // the cable out of its foot, the plug
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.bezierCurveTo(0, h / 2 + 12, 14, h / 2 + 4, 20, h / 2 + 12 + Math.sin(t * 3) * 1.5);
    ctx.stroke();
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(-2.5, h / 2 - 1, 5, 3);
  }
  // the red badge, pulsing
  if (!stunned && !charging) {
    const k = 1 + 0.25 * Math.max(0, Math.sin(t * 6));
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(w / 2 - 1, -h / 2 + 1, 5 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 6px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("99+", w / 2 - 1, -h / 2 + 1.3);
  }
  // the notifications flying up out of it, just after it sent them
  if (!stunned && buzz < 1.6) {
    for (let k = 0; k < 4; k++) {
      const p = buzz / 1.6 - k * 0.08;
      if (p < 0 || p > 1) continue;
      ctx.globalAlpha = 1 - p;
      const bx = (k - 1.5) * 13 * p;
      const by = -h / 2 - 6 - p * 34 - k * 3;
      roundRect(ctx, bx - 8, by - 4, 16, 8, 3);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();
      ctx.font = "6px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#000";
      ctx.fillText(["🔔", "💬", "❤️", "📩"][k], bx, by + 0.3);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
/** A boss drawn as its emoji, big, facing the way it goes (the cow, the dinosaur). */
/**
 * The cow or the dinosaur, alive: a shadow, a bob and a sway with its steps (`d`: the road it has covered), facing its way.
 * `since`: s since its move (the cow's charge: leaning in, dust behind, speed lines; the dinosaur's roar: swelling, shaking,
 * rings of sound ahead of it). Dazed: no steps.
 */
function drawBeast(
  ctx: CanvasRenderingContext2D,
  kind: "bo" | "khunglong",
  size: number,
  t: number,
  d: number,
  right: boolean,
  since: number,
  dazed: boolean,
) {
  const dino = kind === "khunglong";
  const step = dazed ? 0 : d / (dino ? 9 : 6);
  const lift = Math.abs(Math.sin(step)) * (dino ? 4 : 3);
  const sway = Math.sin(step) * (dino ? 0.06 : 0.09);
  const dir = right ? 1 : -1;
  // the shadow, smaller as it lifts
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.42, size * 0.42 - lift, size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  if (dino && !dazed && lift < 0.6) ctx.translate(Math.sin(t * 60) * 0.8, 0); // (a stomp: the ground shakes)
  if (kind === "bo" && since < 0.45) {
    // the charge: leaning into it, dust behind, speed lines
    const k = 1 - since / 0.45;
    ctx.globalAlpha = 0.55 * k;
    ctx.fillStyle = "#d6d3d1";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-dir * (size * 0.5 + i * 7), size * 0.3 - i * 2, 4 + i * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-dir * size * 0.45, i * 8);
      ctx.lineTo(-dir * size * 0.95, i * 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.rotate(dir * 0.28 * k);
  }
  if (dino && since < 0.7) {
    // the roar: swelling and shaking, rings of sound ahead of it
    const k = 1 - since / 0.7;
    ctx.translate(Math.sin(t * 90) * 1.5 * k, 0);
    ctx.strokeStyle = "#bef264";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = size * 0.35 + ((since * 90 + i * 14) % 42);
      ctx.globalAlpha = 0.7 * k * (1 - ((since * 90 + i * 14) % 42) / 42);
      ctx.beginPath();
      ctx.arc(dir * size * 0.3, -size * 0.15, r, dir > 0 ? -0.6 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 0.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const swell = 1 + 0.14 * k;
    ctx.scale(swell, swell);
  }
  ctx.translate(0, -lift);
  ctx.rotate(sway);
  // (its legs: a step each quarter of the bob's swing)
  const sp = modelSprite(kind, size, dazed ? 1 : Math.floor(step / (Math.PI / 2)) % 4);
  const side = sp.width / 3;
  if (right) ctx.scale(-1, 1);
  ctx.drawImage(sp, -side / 2, -side / 2, side, side);
  ctx.restore();
}

/** This wave's rides by the harm they've done, every one that has done any (field and bench). */
function topDealers(g: Game) {
  return ([...g.bikes, ...g.bench].filter((b) => b && (b.dealt ?? 0) > 0) as NonNullable<Game["bikes"][number]>[]).sort(
    (a, b) => (b.dealt ?? 0) - (a.dealt ?? 0),
  );
}

/**
 * Before a level: its foes lined up on the darkened map, row by kind (a few of each, standing about, and how many),
 * the boss big in front (the last one shown too: level 19 already named her).
 */
function drawArmy(ctx: CanvasRenderingContext2D, bg: HTMLCanvasElement, level: LevelDef, t: number, face: HTMLImageElement | null) {
  ctx.drawImage(bg, 0, 0, W, H);
  ctx.fillStyle = "rgba(2,6,23,0.62)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText(level.endless ? "🛒 Chợ xe: quái tới mãi" : `Màn ${level.n}: ${level.name}`, W / 2, 24);
  ctx.fillStyle = "#e5e7eb";
  ctx.font = "11px sans-serif";
  ctx.fillText(
    level.endless
      ? `Mỗi đợt một trâu hơn, cứ 10 đợt một trùm, đợt ${ENDLESS_END} trùm cuối`
      : `Đội quân ${wavesOf(level)} đợt sắp kéo tới lều`,
    W / 2,
    42,
  );
  const { rows, boss } = armyOf(level);
  const top = 72;
  const step = Math.min(46, (boss || level.endless ? 268 : 370) / Math.max(1, rows.length)); // (the bottom: the boss, then the button)
  rows.forEach(([kind, n], r) => {
    const y = top + r * step + step / 2;
    const shown = Math.min(n, kind === "muoi" ? 10 : 8);
    const spec = FOES[kind];
    // the rank, a little out of line (an army of chickens isn't a tidy one)
    for (let i = 0; i < shown; i++) {
      const x = 34 + i * (kind === "muoi" ? 20 : 27) + Math.sin(i * 2.3 + r) * 3;
      const jy = Math.cos(i * 1.7 + r * 2) * 4;
      ctx.save();
      ctx.translate(x, y + jy);
      if (kind === "suong") drawFog(ctx, t, i + r * 10);
      // (marching on the spot: the "road covered" runs with the clock)
      else drawWalker(ctx, kind, spec.size * 0.95, t * 30 + i * 7, t, i + r * 10, [-1, 0], 9);
      ctx.restore();
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(level.endless ? spec.name : `${spec.name} ×${n}`, W - 10, y - 9);
    ctx.textAlign = "center";
  });
  if (boss) {
    const by = H - 118;
    const glow = ctx.createRadialGradient(W / 2, by, 6, W / 2, by, 70);
    glow.addColorStop(0, "rgba(239,68,68,0.35)");
    glow.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(W / 2 - 80, by - 80, 160, 160);
    ctx.save();
    ctx.translate(W / 2, by);
    ctx.scale(1.7, 1.7);
    drawBossAt(ctx, boss, t, face);
    ctx.restore();
    ctx.fillStyle = "#fecaca";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`⚠️ Trùm: ${FOES[boss].name}`, W / 2, H - 80);
  }
  // the endless road: its bosses, in turn, then the phone (the last wave's)
  if (level.endless) {
    const by = H - 122;
    const all = [...ENDLESS_BOSSES, "phone" as const];
    const n = ENDLESS_BOSSES.length;
    all.forEach((k, i) => {
      const x = W / 2 + (i - (all.length - 1) / 2) * ((W - 20) / all.length);
      const last = k === "phone";
      ctx.save();
      ctx.translate(x, by);
      const sc = k === "kimanh" ? 1.1 : last ? 0.7 : 0.56; // (she is drawn small: a rider)
      ctx.scale(sc, sc);
      drawBossAt(ctx, k, t, face);
      ctx.restore();
      ctx.fillStyle = last ? "#fde047" : "#fecaca";
      ctx.font = "bold 9px sans-serif";
      ctx.fillText(FOES[k].name, x, by + 42);
      ctx.fillStyle = "#e5e7eb";
      ctx.font = "8px sans-serif";
      ctx.fillText(last ? `đợt ${ENDLESS_END}` : `đợt ${(i + 1) * 10}…`, x, by + 54);
    });
    ctx.fillStyle = "#e5e7eb";
    ctx.font = "9px sans-serif";
    ctx.fillText(`Trùm lặp lại mỗi ${n * 10} đợt`, W / 2, by - 40);
  }
}

/**
 * A small foe on the move: its emoji, animated by the road it has covered (`d`), so it stops when it stops
 * (stunned, held up) and steps slower when slowed. `dir`: where it heads; `hitAgo`: s since it was last hit.
 */
/**
 * An emoji drawn once into a little picture, then that picture each frame: a phone draws a glyph that keeps turning and
 * scaling slowly (a crowd of them, late on the endless road, held the game up).
 */
const SPRITES = new Map<string, HTMLCanvasElement>();
function emojiSprite(icon: string, size: number) {
  const key = `${icon}|${Math.round(size)}`;
  let c = SPRITES.get(key);
  if (!c) {
    const k = 3; // (sharp on a 3× screen)
    const side = Math.ceil(size * 1.4);
    c = document.createElement("canvas");
    c.width = c.height = side * k;
    const x = c.getContext("2d")!;
    x.scale(k, k);
    x.font = `${size}px sans-serif`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#000";
    x.fillText(icon, side / 2, side / 2);
    SPRITES.set(key, c);
  }
  return c;
}

/**
 * A foe drawn by hand (see foe-draw), at one step of its walk, drawn once into a little picture with a dark rim (seen on
 * any map), then that picture each frame. Same frame as emojiSprite's: drawn at a third of its width.
 */
function modelSprite(kind: ModelKind, size: number, f: number) {
  const key = `@${kind}|${Math.round(size)}|${f}`;
  let c = SPRITES.get(key);
  if (!c) {
    const k = 3;
    const side = Math.ceil(size * 1.5);
    const px = side * k;
    const body = document.createElement("canvas");
    body.width = body.height = px;
    const b = body.getContext("2d")!;
    b.translate(px / 2, px / 2);
    b.scale((size / 32) * k, (size / 32) * k);
    drawFoeModel(b, kind, f);
    const rim = document.createElement("canvas");
    rim.width = rim.height = px;
    const r = rim.getContext("2d")!;
    r.drawImage(body, 0, 0);
    r.globalCompositeOperation = "source-in";
    r.fillStyle = "rgba(15,23,42,0.7)";
    r.fillRect(0, 0, px, px);
    c = document.createElement("canvas");
    c.width = c.height = px;
    const x = c.getContext("2d")!;
    const o = k * 0.8;
    for (let a = 0; a < 8; a++) x.drawImage(rim, Math.cos((a / 8) * Math.PI * 2) * o, Math.sin((a / 8) * Math.PI * 2) * o);
    x.drawImage(body, 0, 0);
    SPRITES.set(key, c);
  }
  return c;
}
/** How far down the road one step of a foe's walk is (its legs or wheels): the rest step with the clock. */
const STRIDE: Partial<Record<FoeKind, number>> = { ga: 9, cho: 10, trau: 14, xeben: 6, cub: 5, lead: 6 };

/** `lite`: a crowd on the road: no dust, smoke or shadows (the phone keeps up). */
function drawWalker(
  ctx: CanvasRenderingContext2D,
  kind: FoeKind,
  size: number,
  d: number,
  t: number,
  id: number,
  dir: [number, number],
  hitAgo: number,
  lite = false,
) {
  const icon = FOES[kind].icon;
  const model = FOE_MODEL.has(kind);
  const flip = dir[0] > 0.01 && (model || FLIPS.has(kind)); // (the drawn foes and these emoji face left)
  let lift = 0;
  let tilt = 0;
  let sx = 1;
  let sy = 1;
  let dx = 0;
  let alpha = 1;
  const step = (stride: number) => (d / stride) * Math.PI;
  switch (kind) {
    case "ga": {
      // little hops, pecking
      const p = step(9);
      lift = Math.abs(Math.sin(p)) * 4;
      tilt = Math.sin(p * 2) * 0.14;
      break;
    }
    case "cho": {
      // a trot, leaning in
      const p = step(10);
      lift = Math.abs(Math.sin(p)) * 3;
      tilt = -0.1 + Math.sin(p * 2) * 0.08;
      sx = 1 + Math.sin(p * 2) * 0.06;
      break;
    }
    case "trau": {
      // heavy steps: it sinks on each
      const k = Math.abs(Math.sin(step(14)));
      lift = k * 1.5;
      sy = 0.92 + k * 0.08;
      sx = 1.05 - k * 0.05;
      tilt = Math.sin(step(14) * 2) * 0.05;
      break;
    }
    case "muoi":
      // a buzzing, wandering flight
      lift = 6 + Math.sin(t * 9 + id) * 3;
      dx = Math.sin(t * 6.3 + id * 2) * 3;
      tilt = Math.sin(t * 12 + id) * 0.2;
      break;
    case "xeben":
      // the bumpy road, the engine's shake
      lift = Math.abs(Math.sin(step(6))) * 0.8 + Math.sin(t * 40 + id) * 0.4;
      break;
    case "gio":
      tilt = t * 9 + id;
      sx = sy = 1 + Math.sin(t * 6 + id) * 0.08;
      break;
    case "ma":
      lift = 4 + Math.sin(t * 3 + id) * 3;
      alpha = 0.65 + Math.sin(t * 5 + id) * 0.25;
      tilt = Math.sin(t * 2 + id) * 0.1;
      break;
  }
  const pop = hitAgo < 0.12 ? 1 + (0.12 - hitAgo) * 1.6 : 1; // a jolt when hit
  const foot = size * 0.4;
  const [bx, by] = [-dir[0], -dir[1]]; // behind it
  // its shadow, smaller the higher it is
  if (kind !== "gio" && !lite) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, foot, size * 0.36 * (1 - lift / 25), size * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // dust behind the runners and the buffalo; smoke from the truck
  if (!lite && (kind === "cho" || kind === "trau")) {
    const ph = (d / (kind === "cho" ? 10 : 14)) % 1;
    ctx.fillStyle = `rgba(214,195,160,${0.45 * (1 - ph)})`;
    for (const k of [0, 1]) {
      ctx.beginPath();
      ctx.arc(bx * (size * 0.4 + ph * 7 + k * 5), foot - ph * 3 + by * 4, 1.6 + ph * 2.4 - k * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (!lite && kind === "xeben")
    for (let k = 0; k < 3; k++) {
      const ph = (t * 1.4 + k / 3 + id * 0.17) % 1;
      ctx.fillStyle = `rgba(120,113,108,${0.45 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(bx * (size * 0.5 + ph * 6), -size * 0.25 - ph * 9, 1.8 + ph * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(dx, foot - lift);
  ctx.scale((flip ? -1 : 1) * sx * pop, sy * pop);
  ctx.rotate(tilt);
  const stride = STRIDE[kind];
  const sp = model
    ? modelSprite(kind as ModelKind, size, stride ? Math.floor((d / stride) * 4) % 4 : Math.floor(t * 8 + id) % 4)
    : emojiSprite(icon, size);
  const side = sp.width / 3;
  ctx.drawImage(sp, -side / 2, -foot - side / 2, side, side);
  ctx.restore();
  // the mosquito's wings, a blur; the whirlwind's leaves
  if (kind === "muoi" && !lite) {
    const w = Math.abs(Math.sin(t * 55 + id)) * 3 + 1;
    ctx.fillStyle = "rgba(226,232,240,0.55)";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dx + s * 3.5, -lift - 5, 3, w, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === "gio")
    for (let k = 0; k < 3; k++) {
      const a = t * 6 + k * 2.1 + id;
      ctx.fillStyle = k === 1 ? "#a3e635" : "#65a30d";
      ctx.save();
      ctx.translate(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.3 - 2);
      ctx.rotate(a * 2);
      ctx.fillRect(-1.8, -0.9, 3.6, 1.8);
      ctx.restore();
    }
}

const BOSS_COLOUR: Record<string, string> = {
  cat: "#f59e3b",
  bo: "#a16207",
  khunglong: "#65a30d",
  den: "#ef4444",
  chet: "#a78bfa",
  kimanh: "#f472b6",
  phone: "#38bdf8",
};
const FLIPS = new Set(["ga", "cho", "muoi", "trau", "xeben"]); // the emoji that face left

type Drag = { from: number; x: number; y: number; sx: number; sy: number; moved: boolean; overBin: boolean };

function drawGame(
  ctx: CanvasRenderingContext2D,
  g: Game,
  bg: HTMLCanvasElement,
  thumbs: (HTMLImageElement | null)[],
  drag: Drag | null,
  info: number | null,
  face: HTMLImageElement | null,
  fade?: { from: HTMLCanvasElement; a: number },
) {
  const t = g.t;
  // (the endless road's season turning: the old land, the new one coming in over it)
  if (fade) {
    ctx.drawImage(fade.from, 0, 0, W, H);
    ctx.globalAlpha = fade.a;
  }
  ctx.drawImage(bg, 0, 0, W, H);
  ctx.globalAlpha = 1;
  // the tent still has its tractor (the endless road's, once a run): a shield by it, softly glowing
  if (g.level.endless && !g.mowerUsed) {
    const [tx, ty] = g.map.tent;
    const sx = tx + (tx > W / 2 ? -24 : 24); // (on the side toward the middle: the map may be turned)
    const sy = ty - 22;
    const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 14);
    glow.addColorStop(0, `rgba(125,211,252,${0.45 + 0.2 * Math.sin(t * 3)})`);
    glow.addColorStop(1, "rgba(125,211,252,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000";
    ctx.fillText("🛡️", sx, sy);
  }
  const slots = g.map.slots;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // where a dragged ride can go
  const dragged = drag?.moved ? g.at(drag.from) : null;
  if (dragged)
    slots.forEach((s, i) => {
      if (i === drag!.from) return;
      const b = g.bikes[i];
      if (b && !g.level.shop && (b.lvl === TOP ? (b.star ?? 0) >= STAR_MAX : b.lvl !== dragged.lvl)) return; // (a 2 cẳng eats any ride, till it's full)
      roundRect(ctx, s.x - 25, s.y - 22, 50, 44, 9);
      ctx.fillStyle = b ? "rgba(74,222,128,0.45)" : "rgba(255,255,255,0.14)";
      ctx.fill();
    });

  // the Z1000's neighbours (they shoot 25% faster): lit, round each one on the field, and round where one being dragged would go
  const lit = new Set<number>();
  const around = (k: number) =>
    slots.forEach((o, j) => j !== k && Math.abs(o.r - slots[k].r) + Math.abs(o.c - slots[k].c) === 1 && lit.add(j));
  g.bikes.forEach((b, i) => b?.lvl === 9 && !b.ghost && !(dragged && drag!.from === i) && around(i));
  if (dragged?.lvl === 9) {
    const near = slots.reduce(
      (m, o, j) => (Math.hypot(o.x - drag!.x, o.y - drag!.y) < Math.hypot(slots[m].x - drag!.x, slots[m].y - drag!.y) ? j : m),
      0,
    );
    if (Math.hypot(slots[near].x - drag!.x, slots[near].y - drag!.y) < 45) around(near);
  }
  for (const j of lit) {
    const o = slots[j];
    roundRect(ctx, o.x - 26, o.y - 23, 52, 46, 10);
    ctx.fillStyle = "rgba(248,113,113,0.2)";
    ctx.fill();
    ctx.strokeStyle = "rgba(239,68,68,0.9)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // the GSs' lamps (foes in one take 20% more): a faint warm light round each
  g.bikes.forEach((b, i) => {
    if (b?.lvl !== 11 || !b.shop || b.ghost) return;
    const s = slots[i];
    const glow = ctx.createRadialGradient(s.x, s.y, 20, s.x, s.y, FAR);
    glow.addColorStop(0, "rgba(253,230,138,0.10)");
    glow.addColorStop(0.8, "rgba(253,230,138,0.05)");
    glow.addColorStop(1, "rgba(253,230,138,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.y, FAR, 0, Math.PI * 2);
    ctx.fill();
  });

  // the rides
  g.bikes.forEach((b, i) => {
    if (!b) return;
    const s = slots[i];
    const ride = rideOf(b);
    const lifted = dragged && drag!.from === i;
    const age = t - (b.isNew ?? -9);
    const k = age < 0.22 ? 0.55 + (age / 0.22) * 0.45 : 1;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(k, k);
    ctx.globalAlpha = lifted ? 0.35 : 1;
    // a dark pad ringed in the ride's colour, the ride on it seen from above (turned to its target), its name below
    roundRect(ctx, -24, -21, 48, 42, 8);
    ctx.fillStyle = "rgba(15,23,42,0.55)";
    ctx.fill();
    // (the top rides' rim glows gold: on the shop's way, the 5⛽ ones; else the story's top three)
    const top = b.shop ? SHOP_TIER[b.lvl - 1] === 5 : b.lvl >= 11 && b.lvl <= TOP;
    ctx.strokeStyle = top ? `rgba(250,204,21,${0.6 + 0.4 * Math.sin(t * 5)})` : b.shop ? TIER_COLOUR[SHOP_TIER[b.lvl - 1] - 1] : ride.bg; // (the rim: the ride's tier colour, its name card keeps its own)
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.translate(0, -3);
    ctx.rotate(b.face ?? UP);
    ctx.scale(0.86, 0.86);
    drawTopBike(ctx, ride.bike, t);
    ctx.restore();
    roundRect(ctx, -23, 11, 46, 9.5, 4);
    // (the name card: one colour for all of a maker's rides)
    const tag = ride !== TRACTOR && BRAND[b.lvl] ? BRAND_TAG[BRAND[b.lvl]] : [ride.bg, ride.fg];
    ctx.fillStyle = tag[0];
    ctx.globalAlpha *= 0.92;
    ctx.fill();
    ctx.globalAlpha = lifted ? 0.35 : 1;
    ctx.fillStyle = tag[1];
    ctx.font = "bold 7.5px sans-serif";
    ctx.fillText(!b.shop && b.star && ride !== TRACTOR ? `${ride.name} ★${b.star}` : ride.name, 0, 16, 44);
    if (b.shop && ride !== TRACTOR) {
      // the shop road: its stars (1–3), small, along the top
      const n = (b.star ?? 0) + 1;
      for (let k = 0; k < n; k++) starShape(ctx, (k - (n - 1) / 2) * 10, -18, 4.6, 2);
    }
    if (b.lvl === TOP && !b.shop) {
      // what it has eaten towards its next star: a thin bar along the top
      const k = (b.star ?? 0) >= STAR_MAX ? 1 : Math.min(1, (b.exp ?? 0) / starNeed(b.star ?? 0));
      roundRect(ctx, -20, -19, 40, 3, 1.5);
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fill();
      if (k > 0) {
        roundRect(ctx, -20, -19, Math.max(3, 40 * k), 3, 1.5);
        ctx.fillStyle = "#facc15";
        ctx.fill();
      }
    }
    if (b.star && !b.shop) {
      // a gold star badge on the corner, the count in it
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const rr = k % 2 ? 4 : 9;
        ctx.lineTo(18 + Math.cos(a) * rr, -15 + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#422006";
      ctx.font = "bold 7px sans-serif";
      ctx.fillText(String(b.star), 18, -14);
    }
    if (b.ghost) {
      ctx.fillStyle = "rgba(30,27,75,0.6)";
      roundRect(ctx, -24, -21, 48, 42, 8);
      ctx.fill();
      ctx.font = "20px sans-serif";
      ctx.fillStyle = "#000";
      ctx.fillText("👻", 0, -2 + Math.sin(t * 4) * 2);
    } else if (b.lock > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      roundRect(ctx, -24, -21, 48, 42, 8);
      ctx.fill();
      ctx.font = "13px sans-serif";
      ctx.fillStyle = "#000";
      ctx.fillText("🚶", 0, 0);
    }
    if ((b.dazed ?? 0) > t && !b.ghost) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      roundRect(ctx, -24, -21, 48, 42, 8);
      ctx.fill();
      ctx.font = "16px sans-serif";
      ctx.fillStyle = "#000";
      ctx.fillText("💫", 0, -4);
    }
    if (b.doom && !b.ghost) {
      // Death's mark: a red pulse, and the seconds left
      roundRect(ctx, -25, -22, 50, 44, 9);
      ctx.strokeStyle = `rgba(239,68,68,${0.55 + 0.45 * Math.sin(t * 12)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = "13px sans-serif";
      ctx.fillStyle = "#000";
      ctx.fillText("💀", -15, -14);
      ctx.font = "bold 11px sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.8)";
      const left = String(Math.max(0, Math.ceil(b.doom - t)));
      ctx.strokeText(left, 16, -14);
      ctx.fillStyle = "#fecaca";
      ctx.fillText(left, 16, -14);
    }
    ctx.restore();
  });

  // the range of the ride held or looked at
  const shown = dragged ? null : info;
  if (shown !== null && g.bikes[shown]) {
    const s = slots[shown];
    const r = g.reachAt(shown);
    if (r < 2000) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(250,204,21,0.08)";
      ctx.fill();
      ctx.strokeStyle = "rgba(250,204,21,0.7)";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // tộc hệ: Địa hình's mud pools on the road; Yamaha's rev bars, and the ones on their back wheel
  for (const p of g.pools) {
    ctx.fillStyle = "rgba(92,51,23,0.72)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(146,94,52,0.75)";
    ctx.beginPath();
    ctx.ellipse(p.x - 3, p.y - 2, 7, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  const ys = g.cl("yamaha");
  if (ys)
    g.bikes.forEach((b, i) => {
      if (!b?.shop || !CLAN.yamaha.lvls.includes(b.lvl)) return;
      const s = slots[i];
      if ((b.boost ?? 0) > t) {
        ctx.font = "11px sans-serif";
        ctx.fillText("🔥", s.x - 18, s.y + 14 + Math.sin(t * 20) * 1);
      } else if (b.rev) {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(s.x - 10, s.y + 15, 20, 2);
        ctx.fillStyle = "#60a5fa";
        ctx.fillRect(s.x - 10, s.y + 15, 20 * Math.min(1, b.rev / CLAN_TUNE.revFill[ys - 1]), 2);
      }
    });

  // fuel cans
  for (const c of g.cans) {
    ctx.font = "19px sans-serif";
    ctx.fillStyle = "#000";
    ctx.fillText("🛢️", c.x, c.y - 4 + Math.sin(t * 6) * 1.5);
  }

  // the foes
  let boss = null as (typeof g.foes)[number] | null;
  // (the boss last, on top of the crowd)
  for (const f of [...g.foes].sort((a, b) => Number(!!FOES[a.kind].boss) - Number(!!FOES[b.kind].boss))) {
    const spec = FOES[f.kind];
    const [ax, ay] = posAt(g.map, f.d + 2);
    const right = ax > f.x + 0.01;
    const len = Math.hypot(ax - f.x, ay - f.y) || 1;
    const dir: [number, number] = [(ax - f.x) / len, (ay - f.y) / len];
    if (spec.boss) {
      // (Kim Anh's helpers: small, and not the boss on the bar)
      if (!f.mini) boss = f;
      ctx.save();
      ctx.translate(f.x, f.y);
      const k = f.mini ? 0.75 : f.kind === "phone" ? 1.75 : 1.3; // (the phone: the biggest of them)
      if (f.kind === "cat" || f.kind === "kimanh") ctx.translate(0, -Math.abs(Math.sin(f.d / 8)) * 2.5);
      ctx.scale(k, k);
      if (f.kind === "den") drawLight(ctx, 0, 0, t, g.light, f.stun > t);
      else if (f.kind === "chet") drawDeath(ctx, 0, 0, t, right, f.stun > t);
      else if (f.kind === "kimanh")
        drawBossKA(ctx, t, f.phase ?? 1, (f.hide ?? 0) <= t || g.seenFog.has(f), f.phase === 2 && (f.punchT ?? 9) < 0.3, right, face);
      else if (f.kind === "phone") drawPhone(ctx, t, f.hop, f.nap, (f.charge ?? 0) > t, f.stun > t);
      else if (f.kind === "bo" || f.kind === "khunglong")
        // (its charge or roar: not the moment it comes in, while it can't be hurt yet)
        drawBeast(ctx, f.kind, FOES[f.kind].size, t, f.d, right, (f.safe ?? 0) > t - 0.5 ? 9 : f.kind === "bo" ? f.hop : f.nap, f.stun > t);
      else drawCat(ctx, 0, 0, t, f.sleep > t, right, f.stun > t);
      ctx.restore();
      if (f.mini && f.hp < f.max) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(f.x - 12, f.y - 30, 24, 1.75);
        ctx.fillStyle = BOSS_COLOUR[f.kind];
        ctx.fillRect(f.x - 12, f.y - 30, 24 * Math.max(0, f.hp / f.max), 1.75);
      }
    } else {
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.kind === "suong") {
        // fog: faint till it's seen (then it can be shot)
        const seen = g.seenFog.has(f);
        ctx.globalAlpha = seen ? 0.95 : 0.35;
        if (seen) {
          ctx.strokeStyle = "rgba(250,204,21,0.8)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      if (f.kind === "suong") {
        drawFog(ctx, t, f.id);
        ctx.restore();
      } else {
        drawWalker(ctx, f.kind, spec.size, f.d, t, f.id, dir, t - f.hit, g.foes.length > 35);
        ctx.restore();
      }
      if (f.kind === "xeben" && f.armourOff <= t) {
        ctx.font = "10px sans-serif";
        ctx.fillStyle = "#000";
        ctx.fillText("🛡️", f.x + 11, f.y - 9);
      }
      if (f.slow > t) {
        ctx.fillStyle = "rgba(146,64,14,0.6)";
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + 8, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // a health bar, once hurt
      if (f.hp < f.max) {
        const top = f.y - spec.size * 0.6 - 4;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(f.x - 11, top + 1.75, 22, 1.75);
        ctx.fillStyle = f.hp / f.max > 0.5 ? "#4ade80" : f.hp / f.max > 0.25 ? "#facc15" : "#ef4444";
        ctx.fillRect(f.x - 11, top + 1.75, 22 * Math.max(0, f.hp / f.max), 1.75);
      }
    }
    // Speed Triple's sickness: a green haze about the foe
    if ((f.sick ?? 0) > t) {
      ctx.fillStyle = `rgba(163,230,53,${0.22 + 0.1 * Math.sin(t * 8 + f.id)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, (FOES[f.kind].size ?? 20) * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.mark > t) {
      ctx.strokeStyle = "rgba(239,68,68,0.85)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, spec.size * 0.7, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (f.stun > t) {
      ctx.font = "10px sans-serif";
      ctx.fillStyle = "#000";
      ctx.fillText("💫", f.x, f.y - (spec.boss ? 36 : 17));
    }
  }

  // shots, rings, words
  for (const e of g.fx) {
    if (e.k === "bolt") {
      if (t < e.from) continue; // (a bounce not yet away)
      // homing: it flies to where its foe is now (or was, if it's gone)
      if (e.to && !e.to.dead) {
        e.x2 = e.to.x;
        e.y2 = e.to.y;
      }
      const p = Math.min(1, (t - e.from) / Math.max(0.001, e.until - e.from));
      const q = Math.max(0, p - 0.3);
      const x = e.x1 + (e.x2 - e.x1) * p;
      const y = e.y1 + (e.y2 - e.y1) * p;
      // a short fading tail, then the bolt
      ctx.strokeStyle = e.c;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = e.r;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(e.x1 + (e.x2 - e.x1) * q, e.y1 + (e.y2 - e.y1) * q);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (e.icon) {
        // (an emoji for a shot: the MT-09's skull, as big as the shot, turning as it flies)
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin((t - e.from) * 12) * 0.35);
        ctx.font = `${Math.max(8, e.r * 2.6)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#000";
        ctx.fillText(e.icon, 0, 0);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, e.r, 0, Math.PI * 2);
        ctx.fillStyle = e.c;
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.55)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    } else if (e.k === "missile") {
      drawMissile(ctx, e.x1, e.y1, e.x2, e.y2, (t - e.from) / (e.until - e.from), t, e.bend, e.wob, e.big ?? e.wob === undefined);
    } else if (e.k === "nuke") {
      drawNuke(ctx, e.x, e.y, (t - e.from) / (e.until - e.from));
    } else if (e.k === "raid") {
      drawRaid(ctx, (t - e.from) / (e.until - e.from), t);
    } else if (e.k === "ring") {
      const p = (t - e.from) / (e.until - e.from);
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = e.c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * (0.4 + 0.6 * p), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      const p = (t - e.from) / (e.until - e.from);
      ctx.globalAlpha = 1 - p * p;
      ctx.font = "bold 12px sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.strokeText(e.text, e.x, e.y - p * 14);
      ctx.fillStyle = e.c;
      ctx.fillText(e.text, e.x, e.y - p * 14);
      ctx.globalAlpha = 1;
    }
  }

  // a foe just come down the pass: a shield round it, can't be hurt yet
  for (const f of g.foes) {
    if ((f.safe ?? 0) <= t) continue;
    const r = FOES[f.kind].size * (FOES[f.kind].boss && !f.mini ? 0.95 : 0.7);
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 18);
    ctx.fillStyle = "rgba(125,211,252,0.25)";
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // the red light tints the whole road
  if (g.light === "red" || g.light === "green") {
    ctx.fillStyle = g.light === "green" ? "rgba(34,197,94,0.07)" : "rgba(239,68,68,0.16)";
    ctx.fillRect(0, 0, W, H);
  }

  // the boss's health, across the bottom (every road starts at the top, where the boss comes in)
  if (boss) {
    const spec = FOES[boss.kind];
    const by = H - 22;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    roundRect(ctx, 40, by, W - 80, 16, 8);
    ctx.fill();
    ctx.fillStyle = BOSS_COLOUR[boss.kind] ?? "#f59e3b";
    roundRect(ctx, 42, by + 2, (W - 84) * Math.max(0, boss.hp / boss.max), 12, 6);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 10px sans-serif";
    const note =
      boss.sleep > t
        ? " (đang ngủ, miễn sát thương)"
        : boss.kind === "den"
          ? g.light === "red"
            ? " · 🔴 đỏ: xe dừng bắn"
            : g.light === "green"
              ? " · 🟢 xanh: bắn ×2"
              : " · 🟡 vàng"
          : boss.kind === "kimanh"
            ? boss.phase === 3
              ? " · 🛵 lên xe: bắn dồn!"
              : boss.phase === 2
                ? " · 😤 dỗi: tàng hình, đấm xe"
                : " · gọi đồng bọn"
            : boss.kind === "phone"
              ? (boss.charge ?? 0) > t
                ? " · 🔋 đang sạc: không bắn được"
                : " · 🔔 gửi thông báo"
              : "";
    ctx.fillText(`${spec.icon} ${spec.name}${note}`, W / 2, by + 8.5);
  }

  // the tractor out of the tent (the shop road's, once a run): driving back down the road
  if (g.mower !== null) {
    const [mx, my] = posAt(g.map, g.mower);
    const [bx, by] = posAt(g.map, Math.max(0, g.mower - 4));
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(Math.atan2(by - my, bx - mx));
    ctx.scale(1.4, 1.4);
    drawTopBike(ctx, "tractor", t);
    ctx.restore();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#d6d3d1";
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(mx + Math.sin(t * 20 + k) * 8, my + Math.cos(t * 17 + k) * 8, 5 + k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // the health of the foe most rides aim at: over everything (rides and all)
  const f = g.focus;
  if (f && !f.dead && g.level.endless && !boss) {
    // (the endless road: numbers too long to sit over a foe, so they go where a boss's bar would, the same size)
    const text = `${FOES[f.kind].icon} ${Math.ceil(f.hp).toLocaleString("vi-VN")}`;
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = Math.min(W - 20, ctx.measureText(text).width + 16);
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    roundRect(ctx, W / 2 - w / 2, H - 22, w, 16, 8);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(text, W / 2, H - 14);
  } else if (f && !f.dead) {
    const spec = FOES[f.kind];
    // the one most rides aim at: its health, small, over its bar
    const top = spec.boss && !f.mini ? f.y - spec.size * 0.85 - 6 : f.mini ? f.y - 30 : f.y - spec.size * 0.6 - 4;
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    const text = Math.ceil(f.hp).toLocaleString("vi-VN");
    ctx.strokeText(text, f.x, top - 1);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, f.x, top - 1);
    ctx.textBaseline = "middle";
  }

  // Naked's points (tộc hệ, the endless road's): over the foe's (or the boss's) health, once there are any
  if (g.level.endless && (g.naked > 0 || g.cl("naked") > 0)) {
    const text = `🏍️ Naked ${g.naked.toLocaleString("vi-VN")} / ${g.nakedNeed().toLocaleString("vi-VN")}`;
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    roundRect(ctx, W / 2 - w / 2, H - 38, w, 13, 6.5);
    ctx.fill();
    ctx.fillStyle = "#fdba74";
    ctx.fillText(text, W / 2, H - 31.5);
  }

  // the ride being dragged, under the finger
  if (dragged) {
    ctx.save();
    ctx.translate(drag!.x, drag!.y - 18);
    ctx.globalAlpha = drag!.overBin ? 0.4 : 0.92;
    roundRect(ctx, -26, -23, 52, 46, 9);
    ctx.fillStyle = "rgba(15,23,42,0.7)";
    ctx.fill();
    ctx.strokeStyle = rideOf(dragged).bg;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.rotate(dragged.face ?? UP);
    ctx.scale(0.85, 0.85);
    drawTopBike(ctx, rideOf(dragged).bike, t);
    ctx.restore();
  }
}

// ---------- the page ----------

/**
 * `bestStory`: the levels I've won, as the server knows (it keeps that, unshown: for the map and the bosses' bá khí);
 * `bestCho`: my endless road best (0 as a guest), to send what was played offline. `climbers`: the others, and `me`
 * my avatar, shown on the map at the level each one is on.
 */
/** The shop's rides, weakest to strongest (in each tier), as the menu lists them. */
/** The wave's progress, a thin bar along the bottom of the roll (or summon) button: the foes dealt with of all it has had. */
function WaveBar({ done }: { done: number }) {
  if (done < 0) return null;
  return (
    <span className="pointer-events-none absolute inset-x-2 bottom-1 h-1 overflow-hidden rounded-full bg-black/35">
      <span className="block h-full rounded-full bg-green-300 transition-[width] duration-150" style={{ width: `${done * 100}%` }} />
    </span>
  );
}

/** A ride's bar on the damage board: its colour, or its rider's when that is too dark to see on the board's black. */
const barColour = (r: { bg: string; fg: string }) => {
  const n = parseInt(r.bg.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum < 0.25 ? r.fg : r.bg;
};
const RIDE_RANK = [1, 24, 14, 15, 16, 2, 25, 3, 7, 4, 17, 26, 27, 5, 6, 20, 21, 8, 29, 28, 19, 18, 11, 22, 10, 30, 9, 12, 23, 13];

export default function ThuDeoGame({
  guest,
  bestStory = 0,
  bestCho = 0,
  climbers = [],
  me,
}: {
  guest: boolean;
  bestStory?: number;
  bestCho?: number;
  climbers?: Climber[];
  me?: string;
}) {
  const sentStory = useRef(bestStory);
  const sound = useSounds();
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [screen, setScreen] = useState<Screen>("menu");
  const [levelN, setLevelN] = useState(1);
  const [lines, setLines] = useState<{ list: [Speaker, string][]; i: number; then: Screen }>({ list: [], i: 0, then: "play" });
  const [hud, setHud] = useState<Hud>({
    fuel: 0,
    hp: TENT_HP,
    wave: 0,
    cost: 10,
    can: false,
    merge: false,
    bench: "",
    score: 0,
    shop: "",
    top: "",
    next: 0,
    light: null,
    done: -1,
  });
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState("");
  const [info, setInfo] = useState<number | null>(null);
  /** "Thành tựu nông dân" on the screen (a tractor just made, on the shop road). */
  const [farmer, setFarmer] = useState(false);
  /** The system ("Hệ thống mê đi phượt"): its banner up; its wheel (the prize it stopped on, null: not spun yet; how far it turned). */
  const [sysBanner, setSysBanner] = useState(false);
  const [wheel, setWheel] = useState<{ kind: "sys" | "luck"; spun: number | null; turn: number } | null>(null);
  /** "Cơ duyên phượt thủ": its banner up. */
  const [luckBanner, setLuckBanner] = useState(false);
  const wheelRef = useRef(false);
  // a run kept with the system's wheel not yet spun: the wheel again, as play starts
  useEffect(() => {
    const g = game.current;
    if (screen !== "play" || wheel || !(g?.sysDue || g?.luckDue)) return;
    wheelRef.current = true;
    const t = setTimeout(() => setWheel({ kind: g.luckDue ? "luck" : "sys", spun: null, turn: 0 }), 0);
    return () => clearTimeout(t);
  }, [screen, wheel]);
  /** The shop's odds shown (tapped on its level). */
  const [odds, setOdds] = useState(false);
  /** The clan (tộc hệ) whose board is open ("all": every one's), or null. */
  const [clanOpen, setClanOpen] = useState<ClanId | "all" | null>(null);
  /** The damage board open (this wave's top five rides, live). */
  const [meter, setMeter] = useState(false);
  const meterRef = useRef(false);
  useEffect(() => {
    meterRef.current = meter;
  }, [meter]);
  const [dragging, setDragging] = useState(false);
  const [overBin, setOverBin] = useState(false);
  /** `raid`: the endless road done (past its last wave): the kills the bombed rides paid. */
  const [end, setEnd] = useState<{
    win: boolean;
    hp: number;
    wave: number;
    best: boolean;
    score?: number;
    bk?: number;
    raid?: number;
    shield?: number;
    /** The shop road: a tractor made ("Thành tựu nông dân"). */
    farmer?: boolean;
  } | null>(null);
  const [result, setResult] = useState<SoloResult | null>(null);
  /** Bá khí just paid for a boss (on the end card), or for bosses beaten earlier (on the map). */
  const [reward, setReward] = useState<{ gained: number; coins: number } | null>(null);
  const [backPay, setBackPay] = useState(0);
  const [saving, setSaving] = useState(false);
  const [thumbUrls, setThumbUrls] = useState<string[]>([]);

  const game = useRef<Game | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bin = useRef<HTMLButtonElement>(null);
  const thumbs = useRef<(HTMLImageElement | null)[]>([]);
  const face = useRef<HTMLImageElement | null>(null);
  const bgs = useRef(new Map<string, HTMLCanvasElement>());
  const drag = useRef<Drag | null>(null);
  /** The planes and birds (and Santa, at Christmas) crossing the road now and then (looks only). */
  const flyers = useRef<{ list: Flyer[]; next: number }>({ list: [], next: 0 });
  /** A ride let go on a 2 cẳng, waiting for "eat or swap?" (the game stands still meanwhile). */
  const [ask, setAsk] = useState<{ from: number; to: number } | null>(null);
  const askRef = useRef<{ from: number; to: number } | null>(null);
  const answer = (eat: boolean | null) => {
    const q = askRef.current;
    askRef.current = null;
    setAsk(null);
    const g = game.current;
    if (q && g && eat !== null) g.drop(q.from, q.to, eat);
  };
  const ghost = useRef<HTMLDivElement>(null);
  const benchCells = useRef<(HTMLDivElement | null)[]>([]);
  const [ghostLvl, setGhostLvl] = useState(0);
  const infoRef = useRef<number | null>(null);
  const speedRef = useRef(1);
  const pausedRef = useRef(false);
  const playMs = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
    infoRef.current = info;
    speedRef.current = SPEED_REAL[Math.min(speed, maxSpeed)] ?? 1;
    pausedRef.current = paused;
  });

  // this phone's progress, and the rides' pictures
  useEffect(() => {
    let p = emptyProgress();
    try {
      const s = JSON.parse(localStorage.getItem(LOCAL) ?? "null") as Progress | null;
      if (s?.stars?.length === TOTAL_LEVELS) p = s;
      // (the old endless road is gone: a run of it left half-played is dropped; one of the shop road kept at 22 is at 21 now)
      if (p.snap && p.snap.level > TOTAL_LEVELS) {
        if (p.snap.shop) p.snap = { ...p.snap, level: SHOP_LEVEL.n };
        else p.snap = undefined;
      }
    } catch {
      /* none */
    }
    const urls = [...RIDES, TRACTOR, ...SHOP_RIDES].map((r) => bikeThumb(r.bike)); // (see thumbIx)
    const ka = new Image();
    ka.src = "/game/kim-anh.jpg";
    face.current = ka;
    thumbs.current = urls.map((u) => {
      const img = new Image();
      img.src = u;
      return img;
    });
    setTimeout(() => {
      setProgress(p);
      progressRef.current = p;
      setThumbUrls(urls);
    }, 0);
    if (guest || !navigator.onLine) return;
    sendBk(); // (bá khí picked up while offline)
    void (async () => {
      const won = wonOf(p);
      if (won > sentStory.current) {
        const r = await submitSoloScore(
          "thudeo",
          won,
          p.ms.reduce((a, b) => a + b, 0),
          STORY,
        ).catch(() => null);
        if (r && !("error" in r)) sentStory.current = won;
      }
      if ((p.killsCho ?? 0) > bestCho) await submitSoloScore("thudeo", p.killsCho!, p.killsChoMs ?? 0, SHOP_BOARD).catch(() => null);
      let gained = 0;
      for (const l of LEVELS)
        if (l.boss && !l.endless && p.stars[l.n - 1] > 0 && !p.claimed?.includes(l.boss)) gained += (await claim(l.boss))?.gained ?? 0;
      if (gained) setBackPay(gained);
    })();
    // (once, on opening)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A boss's bá khí (once; the server says no again after). */
  const claim = useCallback(async (boss: string) => {
    const r = await thudeoBossReward(boss).catch(() => ({ error: "mất mạng" }));
    if ("error" in r && !/Đã nhận/.test(r.error)) return null;
    const p = progressRef.current;
    if (!p.claimed?.includes(boss)) {
      const next = { ...p, claimed: [...(p.claimed ?? []), boss] };
      progressRef.current = next;
      setProgress(next);
      localStorage.setItem(LOCAL, JSON.stringify(next));
    }
    return "error" in r ? null : r;
  }, []);

  const store = (p: Progress) => {
    setProgress(p);
    progressRef.current = p;
    localStorage.setItem(LOCAL, JSON.stringify(p));
  };

  // the 2 cẳng's bá khí: kept on the phone as it's picked up (at each wave, and at the end), then sent to the wallet
  const bkTaken = useRef(0); // of this run's, already kept
  const msTaken = useRef(0); // the play time it was kept at
  const bkSending = useRef(false);
  const sendBk = useCallback(() => {
    const p = progressRef.current;
    if (guest || bkSending.current || !p.bk || !navigator.onLine) return;
    const amount = p.bk;
    const ms = p.bkMs ?? 0;
    bkSending.current = true;
    motoBank(amount, ms)
      .then((r) => {
        if ("error" in r) return;
        const q = progressRef.current;
        const left = { ...q, bk: Math.max(0, (q.bk ?? 0) - amount), bkMs: Math.max(0, (q.bkMs ?? 0) - ms) };
        setProgress(left);
        progressRef.current = left;
        localStorage.setItem(LOCAL, JSON.stringify(left));
      })
      .catch(() => null)
      .finally(() => (bkSending.current = false));
  }, [guest]);
  const keepBk = useCallback(() => {
    const g = game.current;
    if (!g || guest) return;
    const more = g.bk - bkTaken.current;
    const ms = playMs.current - msTaken.current;
    bkTaken.current = g.bk;
    msTaken.current = playMs.current;
    if (more > 0) {
      const p = progressRef.current;
      const next = { ...p, bk: (p.bk ?? 0) + more, bkMs: (p.bkMs ?? 0) + Math.max(0, ms) };
      setProgress(next);
      progressRef.current = next;
      localStorage.setItem(LOCAL, JSON.stringify(next));
    }
    sendBk();
  }, [guest, sendBk]);

  const flash = (text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1700);
  };

  // (the endless road is always open)
  const unlocked = (n: number) => n === 1 || n === SHOP_LEVEL.n || progress.stars[n - 2] > 0;
  /** Who is on level n (the one after the last they won; all 20 won: on the endless road), me first. */
  const at = (n: number) => {
    const on = (won: number) => Math.min(won + 1, SHOP_LEVEL.n) === n;
    const mine = !guest && on(wonOf(progress)) ? [{ id: "me", name: "Bạn", avatarUrl: me ?? "", won: 0 }] : [];
    return [...mine, ...climbers.filter((c) => on(c.won))];
  };

  /** A level, from its start (or from the wave it was left at). */
  const open = (n: number, resume?: Snapshot & { ms: number }) => {
    const lvl = LEVELS[n - 1];
    wheelRef.current = false;
    setWheel(null);
    setSysBanner(false);
    game.current = new Game(lvl, Math.random, resume);
    game.current.lootBk = !guest;
    playMs.current = resume?.ms ?? 0;
    bkTaken.current = 0;
    msTaken.current = playMs.current;
    setLevelN(n);
    setEnd(null);
    setResult(null);
    askRef.current = null;
    setAsk(null);
    setReward(null);
    setInfo(null);
    setToast("");
    setPaused(false);
    drag.current = null;
    if (resume) {
      setScreen("play");
      flash(`▶ Chơi tiếp từ đợt ${resume.wave}`);
    } else {
      // a new try wipes the one left half-played
      if (progressRef.current.snap) store({ ...progressRef.current, snap: undefined });
      setLines({ list: lvl.intro, i: 0, then: "army" });
      setScreen("story");
    }
  };

  const nextLine = () => {
    if (lines.i + 1 < lines.list.length) setLines({ ...lines, i: lines.i + 1 });
    else setScreen(lines.then);
  };

  const finish = useCallback(
    (win: boolean) => {
      const g = game.current!;
      const n = g.level.n;
      const p = { ...progressRef.current, snap: undefined };
      let best = false;
      if (g.level.endless) {
        const held = Math.min(POINTS_MAX, g.score);
        best = held > (p.killsCho ?? 0);
        if (best) {
          p.killsCho = held;
          p.killsChoMs = Math.round(playMs.current);
        }
        store(p);
        keepBk();
        setEnd({
          win,
          hp: g.hp,
          wave: g.wave,
          best,
          score: held,
          bk: g.bk,
          raid: win ? g.raidBonus : undefined,
          shield: win ? g.shieldBonus : undefined,
          farmer: g.farmer,
        });
        sound(win ? "win" : "lose");
        setScreen("end");
        if (best && held > 0 && !guest) {
          setSaving(true);
          submitSoloScore("thudeo", held, Math.round(playMs.current), SHOP_BOARD)
            .then(setResult)
            .catch((e: unknown) => setResult({ error: `Không lưu được (${e instanceof Error ? e.message : "mất mạng?"})` }))
            .finally(() => setSaving(false));
        }
        return;
      }
      if (win) {
        const sc = levelScore(g.hp);
        p.stars = p.stars.map((s, i) => (i === n - 1 ? Math.max(s, starsFor(g.hp)) : s));
        if (sc > p.scores[n - 1]) {
          best = true;
          p.scores = p.scores.map((s, i) => (i === n - 1 ? sc : s));
          p.ms = p.ms.map((s, i) => (i === n - 1 ? Math.round(playMs.current) : s));
        }
      }
      store(p);
      keepBk();
      setEnd({ win, hp: g.hp, wave: g.wave, best, bk: g.bk });
      sound(win ? "win" : "lose");
      if (win) {
        setLines({ list: g.level.outro, i: 0, then: "end" });
        setScreen("story");
      } else setScreen("end");
      // how far I've got, to the server (unshown: the map, and the bosses' bá khí); then a boss's first fall pays bá khí
      const boss = win && !guest ? g.level.boss : undefined;
      const payBoss = () => {
        if (boss && !progressRef.current.claimed?.includes(boss)) void claim(boss).then((r) => r && setReward(r));
      };
      const won = wonOf(p);
      if (win && !guest && won > sentStory.current)
        submitSoloScore(
          "thudeo",
          won,
          p.ms.reduce((a, b) => a + b, 0),
          STORY,
        )
          .then((r) => {
            if (!("error" in r)) sentStory.current = won;
            payBoss();
          })
          .catch(() => null);
      else payBoss();
    },
    [guest, sound, claim, keepBk],
  );

  // the loop: the rules at a fixed step (×1 or ×2), drawn every frame
  useEffect(() => {
    if (screen === "menu") return;
    const playing = screen === "play";
    const army = screen === "army";
    const cv = canvas.current;
    const g = game.current;
    if (!cv || !g) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    // the land (the endless road's: one by the season, all four drawn now, so a turn doesn't stutter)
    const seasonal = g.level.map === "C";
    const bgOf = (season: number) => {
      const key = `${g.level.map}${g.turned ? "-turned" : ""}-${g.level.n}${seasonal ? `-${season}` : ""}`;
      if (!bgs.current.has(key)) bgs.current.set(key, drawMap(g.map, 2, g.level.chapter, g.level.n, season));
      return bgs.current.get(key)!;
    };
    if (seasonal) SEASONS.forEach((_, k) => bgOf(k));
    let season = seasonal ? seasonOf(g.wave) : 0;
    let bg = bgOf(season);
    /** The land turning to the next season: the old one, and when the turn began (real ms). */
    let turn: { from: HTMLCanvasElement; at: number } | null = null;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let lastHud = 0;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(((w * H) / W) * dpr);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playing && !pausedRef.current && !askRef.current && !wheelRef.current && g.status === "play") {
        playMs.current += dt * 1000;
        acc += dt * speedRef.current * PACE;
        let n = 0;
        while (acc >= STEP && n++ < 10) {
          g.step(STEP);
          acc -= STEP;
        }
        // (a slow phone: the time it couldn't catch up is let go, so the game slows a little rather than freezing)
        if (acc > STEP * 2) acc = 0;
        for (const e of g.events.splice(0)) {
          if (e.type === "toast") flash(e.text);
          else if (e.type === "sound") sound(e.s);
          else if (e.type === "wave") {
            // kept at the start of each wave: closing the page goes on from here
            if (e.w > 1) store({ ...progressRef.current, snap: { ...g.snapshot(), ms: Math.round(playMs.current) } });
            keepBk();
            if (!(g.level.boss && e.w === g.waves)) flash(g.level.endless ? `Đợt ${e.w}` : `Đợt ${e.w}/${g.waves}`);
          } else if (e.type === "system") {
            // the system switched on: its banner, then its wheel (the game waits)
            wheelRef.current = true;
            setSysBanner(true);
            setTimeout(() => {
              setSysBanner(false);
              setWheel({ kind: "sys", spun: null, turn: 0 });
            }, 2600);
          } else if (e.type === "luck") {
            // "Cơ duyên phượt thủ": its banner, then its wheel (the game waits)
            wheelRef.current = true;
            setLuckBanner(true);
            setTimeout(() => {
              setLuckBanner(false);
              setWheel({ kind: "luck", spun: null, turn: 0 });
            }, 2600);
          } else if (e.type === "farmer") {
            setFarmer(true);
            setTimeout(() => setFarmer(false), 3700);
          } else if (e.type === "end") {
            finish(e.win);
            return;
          }
        }
      }
      const k = cv.width / W;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      if (army) {
        drawArmy(ctx, bg, g.level, now / 1000, face.current);
        raf = requestAnimationFrame(frame);
        return;
      }
      if (seasonal && seasonOf(g.wave) !== season) {
        season = seasonOf(g.wave);
        turn = { from: bg, at: now };
        bg = bgOf(season);
        flash(SEASONS[season].name);
      }
      // (the turn: over SEASON_FADE ms, eased)
      const p = turn ? Math.min(1, (now - turn.at) / SEASON_FADE) : 1;
      if (p >= 1) turn = null;
      drawGame(
        ctx,
        g,
        bg,
        thumbs.current,
        drag.current,
        infoRef.current,
        face.current,
        turn ? { from: turn.from, a: p * p * (3 - 2 * p) } : undefined,
      );
      flyBy(ctx, flyers.current, now / 1000, playing && !pausedRef.current ? dt : 0);
      if (now - lastHud > 120) {
        lastHud = now;
        // (the rest left, in real seconds: the game runs at PACE × the speed)
        const next =
          g.nextAt !== null && !g.foes.length && g.wave < g.waves
            ? Math.max(0, Math.ceil((g.nextAt - g.t) / (PACE * speedRef.current)))
            : 0;
        const h: Hud = {
          fuel: Math.floor(g.fuel),
          hp: g.hp,
          wave: g.wave,
          cost: g.cost(),
          can: g.canSummon(),
          merge: g.hasPair(),
          bench: g.bench.map((b) => (b ? `${b.id}${b.ghost ? "g" : b.doom ? "d" : ""}` : "")).join(","),
          score: g.score,
          shop: g.level.shop
            ? `${g.cards.join(",")}|${g.shopLv}.${g.upStep}.${g.upOff}|${g.shopLocked}|${g.fieldCount()}|${g.cloners}.${g.miniCloners}.${g.freeRolls}|${g.rateBuff}|${(g.clans(), CLANS.map((c) => g.clanN[c.id]).join(""))}.${g.naked}.${g.cheap}`
            : "",
          top: meterRef.current
            ? topDealers(g)
                .map((b) => `${b.id}:${Math.round(b.dealt ?? 0)}`)
                .join(",")
            : "",
          next,
          light: g.light,
          done: g.status === "play" ? Math.round((g.waveDone() ?? -0.01) * 100) / 100 : -1,
        };
        setHud((o) =>
          o.fuel === h.fuel &&
          o.hp === h.hp &&
          o.wave === h.wave &&
          o.can === h.can &&
          o.merge === h.merge &&
          o.bench === h.bench &&
          o.score === h.score &&
          o.shop === h.shop &&
          o.top === h.top &&
          o.next === h.next &&
          o.light === h.light &&
          o.done === h.done
            ? o
            : h,
        );
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // away from the page: paused
    const onHide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [screen, finish, sound, keepBk]);

  // ---- touch: drag a ride to move, swap, merge or sell it; tap it to see it; tap a fuel can to pick it up
  const toLogical = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const slotAt = (x: number, y: number) => game.current!.map.slots.findIndex((s) => Math.abs(s.x - x) <= 27 && Math.abs(s.y - y) <= 24);
  const overTheBin = (e: React.PointerEvent) => {
    const r = bin.current?.getBoundingClientRect();
    return !!r && e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8;
  };
  /** The spot under a point on the screen: the field's (on the map) or the bench's, or -1. */
  const spotAt = (cx: number, cy: number) => {
    const g = game.current!;
    const r = canvas.current!.getBoundingClientRect();
    if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom)
      return slotAt(((cx - r.left) / r.width) * W, ((cy - r.top) / r.height) * H);
    const k = benchCells.current.findIndex((el) => {
      const b = el?.getBoundingClientRect();
      return !!b && cx >= b.left - 4 && cx <= b.right + 4 && cy >= b.top - 6 && cy <= b.bottom + 6;
    });
    return k >= 0 ? g.bikes.length + k : -1;
  };
  /** The ride under the finger, when off the map (on the map it is drawn there). */
  const moveGhost = (d: Drag, cx: number, cy: number) => {
    const el = ghost.current;
    const r = canvas.current?.getBoundingClientRect();
    if (!el || !r) return;
    const off = !d.moved || cx < r.left || cx > r.right || cy < r.top || cy > r.bottom;
    el.style.display = d.moved && off ? "block" : "none";
    el.style.transform = `translate(${cx - 26}px, ${cy - 46}px)`;
  };
  // (on the whole screen: a drag may start on the bench and end on the map, or the other way)
  const onDown = (e: React.PointerEvent) => {
    const g = game.current;
    if (!g || paused || g.status !== "play") return;
    const el = e.target as HTMLElement;
    let i = -1;
    if (el === canvas.current) {
      const { x, y } = toLogical(e);
      if (g.tapCan(x, y)) return;
      i = slotAt(x, y);
      if (i < 0 || !g.at(i)) return setInfo(null);
    } else {
      const cell = el.closest<HTMLElement>("[data-bench]");
      if (!cell) return;
      i = g.bikes.length + Number(cell.dataset.bench);
      if (!g.at(i)) return setInfo(null);
    }
    const { x, y } = toLogical(e);
    drag.current = { from: i, x, y, sx: e.clientX, sy: e.clientY, moved: false, overBin: false };
    setGhostLvl(thumbIx(g.at(i)!) + 1);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const { x, y } = toLogical(e);
    d.x = x;
    d.y = y;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) {
      d.moved = true;
      setDragging(true);
      setInfo(null);
    }
    moveGhost(d, e.clientX, e.clientY);
    if (d.moved) {
      const o = overTheBin(e);
      if (o !== d.overBin) setOverBin((d.overBin = o));
    }
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
    setOverBin(false);
    if (ghost.current) ghost.current.style.display = "none";
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    endDrag();
    const g = game.current;
    if (!d || !g) return;
    if (!d.moved) {
      setInfo((v) => (v === d.from ? null : d.from));
      return;
    }
    if (overTheBin(e)) {
      const p = g.sell(d.from);
      if (p) flash(`💰 Bán được ${p} ⛽`);
      return;
    }
    const to = spotAt(e.clientX, e.clientY);
    if (to < 0) return;
    // a ride let go on a 2 cẳng: eat it, or swap? (the game waits for the answer)
    if (g.wouldEat(d.from, to)) {
      askRef.current = { from: d.from, to };
      setAsk(askRef.current);
    } else g.drop(d.from, to);
  };

  const summon = () => {
    const g = game.current;
    if (!g || paused) return;
    // as many as the fuel pays for: every free spot, the field's then the bench's
    let n = 0;
    while (g.summon() >= 0) n++;
    if (!n) flash(g.freeSlots().length || g.freeBench().length ? "Không đủ xăng ⛽" : "Bãi và hàng chờ đã kín: ghép hoặc bán bớt xe");
    else if (n > 1) flash(`🏍️ Triệu hồi ${n} xe`);
  };

  // the shop (the shop road)
  const rollShop = () => {
    const g = game.current;
    if (!g || paused) return;
    if (!g.roll()) flash(`Không đủ xăng ⛽ (cần ${g.rollCost()})`);
  };
  const upShop = () => {
    const g = game.current;
    if (!g || paused) return;
    const c = g.upCost();
    if (c !== null && !g.shopUp()) flash(`Không đủ xăng ⛽ (cần ${c})`);
  };
  /** A card held down (see HOLD_MS): its timer, and whether it fired (the click that follows is then not a buy). */
  const hold = useRef<{ timer?: ReturnType<typeof setTimeout>; done: boolean }>({ done: false });
  const buyAllCard = (k: number) => {
    const g = game.current;
    const c = g?.cards[k];
    if (!g || !c || paused) return;
    const n = g.buyAll(k);
    if (n > 1) flash(`🛒 Mua ${n} chiếc ${rideInfo(c).name}`);
    else if (!n) flash(g.fuel < g.price(k) ? `Không đủ xăng ⛽ (cần ${g.price(k)})` : "Bãi và hàng chờ đã kín: bán bớt hoặc nâng chợ");
    setHud((o) => ({ ...o, shop: `${o.shop}*` }));
  };
  const buyCard = (k: number) => {
    const g = game.current;
    const c = g?.cards[k];
    if (!g || !c || paused) return;
    if (g.fuel < g.price(k)) return flash(`Không đủ xăng ⛽ (cần ${g.price(k)})`);
    if (!g.buy(k)) flash("Bãi và hàng chờ đã kín: bán bớt hoặc nâng chợ");
  };

  const mergeAll = () => {
    const g = game.current;
    if (!g || paused) return;
    if (g.mergeAll()) setInfo(null);
  };

  const sellInfo = () => {
    const g = game.current;
    if (!g || info === null) return;
    const p = g.sell(info);
    if (p) flash(`💰 Bán được ${p} ⛽`);
    setInfo(null);
  };

  /** The endless road ended here, by choice: its kills kept (the record, the board), as if the tent fell now. */
  const stopRun = () => {
    const g = game.current;
    if (!g || g.status !== "play") return;
    g.stop();
    setPaused(false);
    finish(false);
  };

  const quit = () => {
    keepBk();
    setPaused(false);
    askRef.current = null;
    setAsk(null);
    setScreen("menu");
    game.current = null;
  };

  // the game's own music (8-bit, looped): on while a level is played (and its army looked at), not when paused; set on this device
  const [music, setMusic] = useState(true);
  const tune = useRef<Chiptune | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setMusic(localStorage.getItem(MUSIC_KEY) !== "0"), 0);
    return () => {
      clearTimeout(t);
      tune.current?.close();
    };
  }, []);
  const toggleMusic = () => {
    localStorage.setItem(MUSIC_KEY, music ? "0" : "1");
    setMusic(!music);
  };
  const tuneOn = music && (screen === "play" || screen === "army") && !paused;
  useEffect(() => {
    if (tuneOn) (tune.current ??= chiptune()).start();
    else tune.current?.stop();
  }, [tuneOn]);
  // (the app's music waits while a level is on: the game has its own)
  const inLevel = screen !== "menu";
  useEffect(() => {
    if (!inLevel) return;
    holdMusic(true);
    return () => holdMusic(false);
  }, [inLevel]);

  // while a level is on, it takes the whole screen and the page doesn't scroll
  const full = screen !== "menu";
  useEffect(() => {
    if (!full) return;
    const els = [document.documentElement, document.body];
    const was = els.map((e) => [e.style.overflow, e.style.overscrollBehavior]);
    els.forEach((e) => {
      e.style.overflow = "hidden";
      e.style.overscrollBehavior = "none";
    });
    return () => els.forEach((e, i) => ([e.style.overflow, e.style.overscrollBehavior] = was[i]));
  }, [full]);

  const level = LEVELS[levelN - 1];
  // the speeds the button goes through (see SPEED_REAL)
  const speeds = [1, 2];
  const maxSpeed = speeds[speeds.length - 1];
  const shownSpeed = Math.min(speed, maxSpeed);
  const g = game.current;
  const infoBike = info !== null && g ? g.at(info) : null;
  const total = totalOf(progress);
  const starsAll = progress.stars.reduce((a, b) => a + b, 0);
  // the map as wide as fits: the rest of the screen (the header, the controls, the bench; the shop's line and cards; the
  // phone's notch and its home bar) above and under it
  const around = level.shop ? 18.25 : 11.75;
  const width = {
    maxWidth: `min(28rem, calc((100dvh - ${around}rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * ${W} / ${H}))`,
  };

  // ---------- the map of levels ----------
  if (screen === "menu")
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-line">
          <div className="flex-1">
            <p className="font-mono text-2xl font-black tabular-nums text-gold">{total.toLocaleString("vi-VN")}</p>
            <p className="text-xs text-dim">
              Tổng điểm · ⭐ {starsAll}/{TOTAL_LEVELS * 3}
            </p>
          </div>
          {thumbUrls[0] && (
            <span className="block h-10 w-12 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${thumbUrls[12]})` }} />
          )}
        </div>

        {backPay > 0 && (
          <p className="rounded-2xl bg-gold/15 px-3 py-2.5 text-center text-sm font-bold text-gold ring-1 ring-gold/40">
            🎁 Nhận {backPay.toLocaleString("vi-VN")} bá khí thưởng hạ trùm!
          </p>
        )}

        {progress.snap && LEVELS[progress.snap.level - 1] && (
          <Button className="w-full" onClick={() => open(progress.snap!.level, progress.snap)}>
            ▶ Chơi tiếp {LEVELS[progress.snap.level - 1].endless ? "Chợ xe" : `màn ${progress.snap.level}`} · đợt {progress.snap.wave}
            {LEVELS[progress.snap.level - 1].endless ? "" : `/${wavesOf(LEVELS[progress.snap.level - 1])}`}
          </Button>
        )}

        {CHAPTERS.map((ch) => {
          const levels = LEVELS.filter((l) => l.chapter === ch.n && !l.endless);
          return (
            <section key={ch.n} className={`space-y-2 rounded-2xl bg-surface p-3 ring-1 ring-line ${levels.length ? "" : "opacity-55"}`}>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Chương {ch.n}: {ch.name}
                </p>
                <p className="text-xs text-dim">{ch.where}</p>
              </div>
              {levels.length ? (
                <div className="grid grid-cols-5 gap-x-1.5 gap-y-3 pb-1">
                  {levels.map((l) => {
                    const ok = unlocked(l.n);
                    const st = progress.stars[l.n - 1];
                    return (
                      <button
                        key={l.n}
                        disabled={!ok || !thumbUrls.length}
                        onClick={() => open(l.n)}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-center ring-1 ${
                          ok ? "bg-bg ring-gold/40 active:scale-95" : "bg-bg/40 ring-line"
                        }`}
                      >
                        <span className="text-lg font-black leading-none text-ink">{ok ? l.n : "🔒"}</span>
                        <span className="text-[9px] leading-tight text-dim">{l.boss ? `${FOES[l.boss].icon} Trùm` : ""}</span>
                        <span className="text-[10px] leading-none">{ok ? "⭐".repeat(st) + "☆".repeat(3 - st) : ""}</span>
                        <Faces people={at(l.n)} />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-dim">🔒 Sắp ra mắt</p>
              )}
            </section>
          );
        })}

        <button
          disabled={!unlocked(SHOP_LEVEL.n) || !thumbUrls.length}
          onClick={() => open(SHOP_LEVEL.n)}
          className="flex w-full items-center gap-3 rounded-2xl bg-surface p-3 text-left ring-1 ring-gold/40 disabled:opacity-55 disabled:ring-line"
        >
          <span className="relative text-3xl">
            {unlocked(SHOP_LEVEL.n) ? "🛒" : "🔒"}
            <Faces people={at(SHOP_LEVEL.n)} />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-bold text-gold">♾️ Đèo vô tận: Chợ xe</span>
            <span className="block text-xs text-dim">
              {unlocked(SHOP_LEVEL.n)
                ? `Mua xe ở chợ, 3 chiếc giống nhau lên 1 sao. Lều 1 máu, hạ quái tính điểm. Kỷ lục: ${progress.killsCho ? `${progress.killsCho.toLocaleString("vi-VN")} điểm` : "chưa có"}`
                : "Mở sau khi qua màn 20"}
            </span>
          </span>
        </button>

        <details className="rounded-2xl bg-surface p-3 ring-1 ring-line">
          <summary className="cursor-pointer text-sm font-semibold text-gold">📖 Cách chơi</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/85">
            <li>
              Quái đi theo đường đèo tới lều ⛺. Quái vừa đổ đèo được miễn nhiễm sát thương 1 giây (vòng khiên xanh). Lọt 1 con mất 1 máu
              lều (trùm thì nhiều hơn). Lều có {TENT_HP} máu; còn từ 18 máu: ⭐⭐⭐, từ 10 máu: ⭐⭐. Màn 1 có 10 đợt, mỗi màn sau thêm 1
              đợt (màn 20 có 29 đợt), trùm ra ở đợt cuối. Dọn sạch một đợt thì được nghỉ 5 giây (bấm ⏩ Vào luôn để bỏ qua).
            </li>
            <li>
              <b>🛒 Chợ</b>: mọi xe đều mua ở chợ. Mỗi màn bắt đầu với {SHOP.start}⛽, chợ cấp 1 và 1 Xe lăn miễn phí. Chợ có {SHOP.cards}{" "}
              thẻ (chạm để mua 1 chiếc, bấm giữ để mua hết các thẻ cùng loại), roll {SHOP.roll}⛽, 70% có 1 thẻ đắt gấp đôi (nhãn đỏ ×2). Xe
              chia 5 bậc giá 1–5⛽ (xem mục {ALL_LVLS} xe ở chợ bên dưới); chạm vào xe để xem đúng tầm bắn và kỹ năng của nó.
            </li>
            <li>
              Mua đủ 3 chiếc giống nhau là tự lên 1 sao (cả xe đang trên bãi), tối đa ★3 = 9 chiếc (thẻ sắp lên ★2 có nền vàng nhạt, chiếc
              thứ 9 nhấp nháy ★3!; xe đã ★3 thì chợ ra ít đi một nửa); xe ★3 loại 1–4⛽ mạnh thêm 5% / 10% / 15% / 20%. Tầm bắn: ★1 tới
              đường sát ô, ★2 qua 2 đường, ★3 cả bản đồ (xe 5⛽ và MT-09 luôn cả bản đồ; Harley 48, R 1250 GS và WR155: ★1 đã qua 2 đường,
              ★2 cả bản đồ; xe ★1/★2 đứng cạnh Z1000 bắn xa thêm 20%). Kho có giới hạn số chiếc mỗi xe (xe 5⛽: 9 chiếc; MT-09 cũng chỉ 9);
              2 cẳng ★3 hoá 🚜 Máy cày (🏆 Thành tựu nông dân).
            </li>
            <li>
              Bấm ⏫ Chợ để lên 1 cấp (lên cấp 6 phải bấm 2 lần, cấp 7 bấm 3 lần, cấp 8 bấm 5 lần, cấp 9 bấm 6 lần, giá chia đều mỗi lần;
              mỗi khi qua đợt, giá lần bấm kế tiếp tự giảm 2⛽, giảm hết thì tự lên): tỉ lệ ra xe xịn cao hơn (xe 5⛽ chỉ ra từ cấp 7: 0,1%,
              cấp 8: 0,5%, cấp 9: 1,75%) và bãi chứa thêm xe (Đèo vô tận: chợ cấp 1–9 cho 3, 5, 7, 8, 9, 10, 11, 13, 15 xe, đủ 15 ô ở cấp
              9). Xăng có khi qua đợt (6⛽, tăng dần tới 15⛽, cộng lãi mỗi {SHOP.interestPer}⛽ đang giữ thêm 1⛽, tối đa{" "}
              {SHOP.interestMax}⛽), hạ trùm (+
              {SHOP.boss}⛽), can xăng 🛢️ (+{SHOP.can}
              ⛽, chạm để nhặt); bán xe hoàn đủ tiền. Hàng chờ {SHOP.bench} ô (xe ở đó không đánh). Kéo xe vào ô trống để dời chỗ, vào xe
              khác để đổi chỗ, vào 🗑️ để bán. Bấm 📊 để xem sát thương từng xe trong đợt (kèm % trên tổng).
            </li>
            <li>
              Lần đầu hạ mỗi trùm (đã đăng nhập) được thưởng bá khí, dùng ở cửa hàng Bốc Đầu: Mèo {BOSS_REWARD.cat?.toLocaleString("vi-VN")}
              , Đèn Đỏ {BOSS_REWARD.den?.toLocaleString("vi-VN")}, Thần Chết {BOSS_REWARD.chet?.toLocaleString("vi-VN")}, trùm cuối{" "}
              {BOSS_REWARD.kimanh?.toLocaleString("vi-VN")}.
            </li>
            <li>
              <b>♾️ Đèo vô tận: Chợ xe</b> (luôn mở): {ENDLESS_END} đợt (thêm Honda Cub, Honda Lead), cứ 10 đợt một trùm, đợt {ENDLESS_END}{" "}
              là trùm cuối 📱 Điện thoại, bãi 15 ô, lều 1 máu. Hạ trùm đợt {LUCK_WAVE}: 🍀 Cơ duyên phượt thủ, quay 1 lần nhận 1 trong 6 quà
              (3 máy nhân bản mini cho xe từ 3⛽ trở xuống, 10 lần roll miễn phí, 1 xe 4⛽, +20⛽, 1 xe 2⛽ ★2, hoặc mỗi lần bấm nâng chợ
              đều làm mới chợ). Qua đợt {SYSTEM_WAVE}: ⚙️ kích hoạt hệ thống mê đi phượt, quay 1 lần nhận ngẫu nhiên +150⛽, 1 máy nhân bản
              🔧 (tạo thêm 1 bản ★1 của xe bất kỳ, nút trong thẻ xe), 1 xe 4⛽ ★3, mọi xe bắn nhanh +10% tới hết ván, hoặc 1 xe 5⛽ ★2. Qua
              đợt {ENDLESS_END} thì phi đội ✈️ máy bay ném bom nổ tung mọi xe, mỗi xe cộng điểm bằng giá trị của nó (giá × số chiếc) × 300,
              rồi ván kết thúc. Lần đầu có quái chạm lều, 🚜 máy cày chui ra từ lều chạy ngược cả con đường, cán chết mọi quái (kể cả trùm,
              vẫn tính điểm); chỉ 1 lần mỗi ván. Lều còn máy cày thì có khiên 🛡️ bên cạnh: tới lúc phi đội tới mà khiên còn nguyên thì
              +100.000 điểm. Điểm: muỗi 25, gà 50, chó 75, Honda Cub 100, sương mù 200, gió lốc và hồn ma 250, Honda Lead 250, trâu 300, xe
              ben 400, trùm con của Kim Anh 500; trùm Mèo 10.000, Bò 12.000, Đèn Đỏ và Thần Chết 15.000, Khủng long 20.000, Kim Anh 30.000;
              🔔 thông báo 50, 📱 Điện thoại 50.000.
            </li>
          </ul>
        </details>

        <details className="rounded-2xl bg-surface p-3 ring-1 ring-line">
          <summary className="cursor-pointer text-sm font-semibold text-gold">👾 Quái và trùm</summary>
          <ul className="mt-2 space-y-1 text-sm text-ink/85">
            {FOE_INFO.map(([k, text]) => (
              <li key={k}>
                {/* (the last boss stays a secret till she's beaten) */}
                {FOES[k].icon} <b>{k === "kimanh" && !progress.stars[19] ? "???" : FOES[k].name}:</b> {text}
              </li>
            ))}
          </ul>
        </details>

        <details className="rounded-2xl bg-surface p-3 ring-1 ring-line">
          <summary className="cursor-pointer text-sm font-semibold text-gold">🪜 {ALL_LVLS} xe ở chợ và kỹ năng</summary>
          {[1, 2, 3, 4, 5].map((tier) => (
            <div key={tier} className="mt-2">
              <p className="text-xs font-bold" style={{ color: TIER_COLOUR[tier - 1] }}>
                {tier}⛽{tier === GROW_TIER && <span className="font-normal text-dim"> · cả nhóm: {GROW_RULE}</span>}
              </p>
              <ol className="mt-1 space-y-1.5">
                {RIDE_RANK.filter((lvl) => SHOP_TIER[lvl - 1] === tier).map((lvl) => {
                  const r = rideInfo(lvl);
                  const b = { lvl, star: 0, shop: true };
                  return (
                    <li key={r.bike} className="flex items-center gap-2 rounded-lg p-1.5" style={{ background: r.bg, color: r.fg }}>
                      {thumbUrls[thumbIx(b)] && (
                        <span
                          className="block h-8 w-10 shrink-0 bg-contain bg-center bg-no-repeat"
                          style={{ backgroundImage: `url(${thumbUrls[thumbIx(b)]})` }}
                        />
                      )}
                      <div className="min-w-0 text-xs leading-snug">
                        <p className="font-bold">
                          {r.name} · ★1: {bikeDamage(b).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} sát thương/phát ·{" "}
                          {bikeRate(b).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} phát/giây
                        </p>
                        <p>
                          <b>{skillOf(b)}:</b> {infoOf(b)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </details>
      </div>
    );

  // ---------- a level: the story, the game, the end ----------
  const line = lines.list[lines.i];
  const who = line ? SPEAKERS[line[0]] : null;
  return (
    <div
      className="fixed inset-0 z-[60] flex touch-none select-none flex-col items-center justify-center-safe gap-2 overflow-y-auto bg-bg px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={endDrag}
    >
      {/* the ride under the finger, off the map */}
      <div
        ref={ghost}
        className="pointer-events-none fixed left-0 top-0 z-30 hidden h-11 w-[52px] rounded-xl bg-surface/90 ring-2 ring-gold"
      >
        {ghostLvl > 0 && thumbUrls[ghostLvl - 1] && (
          <span
            className="block h-full w-full bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${thumbUrls[ghostLvl - 1]})` }}
          />
        )}
      </div>
      <div className="flex w-full items-center gap-2 text-sm" style={width}>
        <p className="flex-1 truncate font-semibold text-ink">{level.endless ? `♾️ ${level.name}` : `Màn ${level.n}: ${level.name}`}</p>
        {screen === "play" && (
          <>
            <span className="font-bold tabular-nums text-ember">❤️ {hud.hp}</span>
            {level.endless && <span className="font-bold tabular-nums text-gold">🏆 {hud.score.toLocaleString("vi-VN")}</span>}
            {level.shop && (
              <button
                onClick={() => setMeter((v) => !v)}
                className={`rounded-lg px-2 py-1 ring-1 ${meter ? "bg-gold/25 ring-gold" : "ring-line"}`}
                aria-label="Sát thương đợt"
              >
                📊
              </button>
            )}
            <span className="tabular-nums text-dim">
              Đợt {Math.max(1, hud.wave)}
              {level.endless ? "" : `/${wavesOf(level)}`}
            </span>
            <button onClick={() => setPaused(true)} className="rounded-lg px-2 py-1 ring-1 ring-line" aria-label="Tạm dừng">
              ⏸
            </button>
          </>
        )}
      </div>

      <div className="relative w-full" style={width}>
        <canvas
          ref={canvas}
          className="block w-full touch-none rounded-2xl ring-1 ring-line"
          style={{ aspectRatio: `${W} / ${H}`, background: "#1e3b2c" }}
        />

        {ask && screen === "play" && g && g.at(ask.from) && g.at(ask.to) && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/55 p-4">
            <div className="w-full max-w-xs space-y-2 rounded-2xl bg-surface p-4 text-center ring-1 ring-line">
              <p className="font-bold text-ink">
                {rideInfo(g.at(ask.from)!.lvl).name}
                {g.at(ask.from)!.star ? ` ★${g.at(ask.from)!.star}` : ""} → 2 cẳng{g.at(ask.to)!.star ? ` ★${g.at(ask.to)!.star}` : ""}
              </p>
              <Button className="w-full" onClick={() => answer(true)}>
                🍽️ Thôn phệ · +{Math.max(1, Math.round((worthOf(g.at(ask.from)!) / starNeed(g.at(ask.to)!.star ?? 0)) * 100))}% tiến độ nâng
                cấp
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => answer(false)}>
                🔄 Đổi chỗ
              </Button>
              <button className="w-full py-1 text-sm text-dim" onClick={() => answer(null)}>
                Huỷ
              </button>
            </div>
          </div>
        )}
        {toast && screen === "play" && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] z-10 whitespace-pre-line text-center text-lg font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
            {toast}
          </p>
        )}
        {screen === "play" && hud.next > 0 && !paused && (
          <button
            onClick={() => game.current?.callNow()}
            className="absolute left-1/2 top-2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/20"
          >
            ☕ Nghỉ {hud.next}s rồi tới đợt {hud.wave + 1} · <span className="text-gold">⏩ Vào luôn</span>
          </button>
        )}

        {sysBanner && (
          <div className="pointer-events-none absolute inset-x-4 top-1/3 z-20 animate-bounce rounded-2xl bg-sky-400/95 p-4 text-center shadow-xl ring-2 ring-white/70">
            <p className="text-3xl">⚙️🏍️</p>
            <p className="text-lg font-black text-bg">Kích hoạt hệ thống mê đi phượt!</p>
            <p className="text-xs font-semibold text-bg/80">Quay vòng quay nhận thưởng</p>
          </div>
        )}
        {luckBanner && (
          <div className="pointer-events-none absolute inset-x-4 top-1/3 z-20 animate-bounce rounded-2xl bg-emerald-400/95 p-4 text-center shadow-xl ring-2 ring-white/70">
            <p className="text-3xl">🍀🏍️</p>
            <p className="text-lg font-black text-bg">Cơ duyên phượt thủ!</p>
            <p className="text-xs font-semibold text-bg/80">Hạ trùm đầu tiên: quay vòng quay nhận quà</p>
          </div>
        )}
        {wheel && screen === "play" && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 rounded-2xl bg-black/75 p-4">
            <p className={`text-center text-base font-black ${wheel.kind === "luck" ? "text-emerald-300" : "text-sky-300"}`}>
              {wheel.kind === "luck" ? "🍀 Cơ duyên phượt thủ" : "⚙️ Hệ thống mê đi phượt"}
            </p>
            <div className="relative h-64 w-64">
              {/* the pointer, at the top */}
              <div className="absolute left-1/2 top-[-6px] z-10 h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-gold" />
              <svg
                viewBox="-100 -100 200 200"
                className="h-full w-full"
                style={{
                  transform: `rotate(${wheel.turn}deg)`,
                  transition: wheel.spun === null ? "none" : "transform 3.2s cubic-bezier(0.15, 0.8, 0.2, 1)",
                }}
              >
                {wheelPrizes(wheel.kind).map((prize, k) => {
                  const n = wheelPrizes(wheel.kind).length;
                  const a0 = ((k / n) * 360 - 90) * (Math.PI / 180);
                  const a1 = (((k + 1) / n) * 360 - 90) * (Math.PI / 180);
                  const mid = ((k + 0.5) / n) * 360;
                  return (
                    <g key={k}>
                      <path
                        d={`M0 0 L${Math.cos(a0) * 96} ${Math.sin(a0) * 96} A96 96 0 0 1 ${Math.cos(a1) * 96} ${Math.sin(a1) * 96} Z`}
                        fill={["#f59e0b", "#22c55e", "#a855f7", "#0ea5e9", "#ef4444", "#14b8a6"][k]}
                        stroke="#0f172a"
                        strokeWidth="2"
                      />
                      <text
                        transform={`rotate(${mid}) translate(0 -62) rotate(0)`}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#fff"
                      >
                        {prize.split(" ")[0]}
                      </text>
                      <text transform={`rotate(${mid}) translate(0 -48)`} textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">
                        {wrapWords(prize.split(" ").slice(1), 9).map((line, i) => (
                          <tspan key={i} x="0" dy={i ? 8 : 0}>
                            {line}
                          </tspan>
                        ))}
                      </text>
                    </g>
                  );
                })}
                <circle r="12" fill="#0f172a" stroke="#facc15" strokeWidth="3" />
              </svg>
            </div>
            {wheel.spun === null ? (
              <Button
                className="w-2/3"
                onClick={() => {
                  const g = game.current;
                  if (!g) return;
                  const k = wheel.kind === "luck" ? g.spinLuck() : g.spinSystem();
                  if (k < 0) return setWheel(null);
                  // five turns, then the prize's slice under the pointer
                  const n = wheelPrizes(wheel.kind).length;
                  setWheel({ kind: wheel.kind, spun: k, turn: 360 * 5 + (360 - ((k + 0.5) / n) * 360) });
                }}
              >
                🎰 Quay!
              </Button>
            ) : (
              <div className="text-center">
                <p className="text-lg font-black text-gold">{wheelPrizes(wheel.kind)[wheel.spun]}</p>
                {wheel.kind === "luck" && <p className="mt-1 max-w-xs text-sm text-ink">{LUCK_PRIZES[wheel.spun][1]}</p>}
                <Button
                  className="mt-2 px-6"
                  onClick={() => {
                    setWheel(null);
                    wheelRef.current = false;
                  }}
                >
                  Nhận ✓
                </Button>
              </div>
            )}
          </div>
        )}
        {farmer && (
          <div className="pointer-events-none absolute inset-x-4 top-1/3 z-20 animate-bounce rounded-2xl bg-gold/95 p-4 text-center shadow-xl ring-2 ring-white/70">
            <p className="text-3xl">🏆🚜</p>
            <p className="text-lg font-black text-bg">Thành tựu nông dân!</p>
            <p className="text-xs font-semibold text-bg/80">2 cẳng ★3 hoá Máy cày</p>
          </div>
        )}

        {/* the cloners in hand: a little spanner in the corner */}
        {screen === "play" && g && g.cloners + g.miniCloners > 0 && (
          <button
            onClick={() =>
              flash(
                g.miniCloners
                  ? `🔧 Có ${g.cloners} máy nhân bản và ${g.miniCloners} máy cỡ nhỏ (xe từ 3⛽ trở xuống): chạm vào một xe, bấm 🧬 Nhân bản`
                  : "🔧 Có máy nhân bản: chạm vào một xe, bấm 🧬 Nhân bản để có thêm 1 chiếc ★1",
              )
            }
            className="absolute right-2 top-2 z-10 rounded-full bg-black/60 px-2 py-1 text-sm ring-1 ring-sky-400/70"
            aria-label="Máy nhân bản"
          >
            🔧{g.cloners + g.miniCloners > 1 ? <b className="text-xs text-sky-300">×{g.cloners + g.miniCloners}</b> : null}
          </button>
        )}

        {/* the damage board: this wave's rides, every one that has done harm, and its share of it all */}
        {meter && screen === "play" && g && (
          <div className="pointer-events-none absolute left-2 top-2 z-10 w-48 rounded-xl bg-black/75 p-2 text-[10px] leading-tight text-white ring-1 ring-white/15">
            <p className="mb-1 font-bold text-gold">📊 Sát thương đợt {Math.max(1, hud.wave)}</p>
            {(() => {
              const rows = topDealers(g);
              if (!rows.length) return <p className="text-white/60">Chưa có sát thương</p>;
              const sum = rows.reduce((a, b) => a + (b.dealt ?? 0), 0) || 1;
              const most = rows[0].dealt ?? 1;
              return rows.map((b, k) => (
                <div key={b.id} className="mb-0.5">
                  <div className="flex justify-between gap-1">
                    <span className="truncate">
                      {k + 1}. {rideOf(b).name}
                      {b.shop && rideOf(b) !== TRACTOR ? ` ${"★".repeat((b.star ?? 0) + 1)}` : ""}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      <span className="text-gold">{Math.round(b.dealt ?? 0).toLocaleString("vi-VN")}</span>{" "}
                      <span className="text-white/70">{(((b.dealt ?? 0) / sum) * 100).toFixed(0)}%</span>
                    </span>
                  </div>
                  <div className="h-1 rounded bg-white/10">
                    <div className="h-1 rounded" style={{ width: `${((b.dealt ?? 0) / most) * 100}%`, background: barColour(rideOf(b)) }} />
                  </div>
                </div>
              ));
            })()}
          </div>
        )}

        {/* a ride looked at (a tall one scrolls: never the whole map) */}
        {infoBike && screen === "play" && !paused && (
          <div
            className={`absolute inset-x-2 z-10 flex max-h-[calc(100%-1rem)] touch-pan-y items-center-safe gap-2 overflow-y-auto overscroll-contain rounded-xl bg-surface/95 p-2 ring-1 ring-line ${
              g && info !== null && (g.onBench(info) || g.map.slots[info].y > H / 2) ? "top-2" : "bottom-2"
            }`}
          >
            <div className="min-w-0 flex-1 text-xs leading-snug">
              <p className="font-bold text-ink">
                {rideOf(infoBike).name}
                {infoBike.shop
                  ? `${rideOf(infoBike) !== TRACTOR ? ` ${"★".repeat((infoBike.star ?? 0) + 1)}` : ""} · ${SHOP_TIER[infoBike.lvl - 1]}⛽`
                  : ` · bậc ${infoBike.lvl}`}
                {info !== null && g?.onBench(info) && <span className="font-normal text-gold"> · đang chờ, chưa đánh</span>}
                {!infoBike.shop && infoBike.star ? ` · ${infoBike.star} sao` : ""}
                {!infoBike.shop &&
                  infoBike.lvl === TOP &&
                  ((infoBike.star ?? 0) >= STAR_MAX
                    ? " · tối đa"
                    : ` · tiến độ nâng cấp ${Math.floor(((infoBike.exp ?? 0) / starNeed(infoBike.star ?? 0)) * 100)}%`)}
              </p>
              {/* (the top 2 cẳng: its power said in place of the shots; the tractor's is its skill below) */}
              {infoBike.shop && rideOf(infoBike) === TRACTOR ? null : !infoBike.shop &&
                infoBike.lvl === TOP &&
                (infoBike.star ?? 0) >= SNIPE_STAR ? (
                (infoBike.star ?? 0) < STAR_MAX && (
                  <p className="font-semibold text-gold">
                    🎯 Mỗi {SNIPE_EVERY.toLocaleString("vi-VN")} giây 1 phát hạ gục ngay (trùm 18 phát) · tầm cả bản đồ · quái bị hạ 5% rơi
                    ra 1 xe 2 cẳng
                  </p>
                )
              ) : (
                <p className="text-dim">
                  {(
                    (bikeDamage(infoBike) +
                      (info !== null && g?.zFull(info) ? Z_FULL[infoBike.star ?? 0] : 0) +
                      (g && info !== null && !g.onBench(info) ? g.feedOf(infoBike) : 0)) *
                    (g && info !== null && !g.onBench(info) ? g.harmAt(info) : 1)
                  ).toLocaleString("vi-VN", {
                    maximumFractionDigits: 1,
                  })}{" "}
                  sát thương/phát ·{" "}
                  {(g && info !== null ? g.rateParts(info).total : bikeRate(infoBike)).toLocaleString("vi-VN", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  phát/giây · tầm{" "}
                  {info !== null && g?.zFull(info)
                    ? "cả bản đồ (đủ 4 xe quanh)"
                    : infoBike.shop && g && g.reach(infoBike) < 2000
                      ? `${rangeStar(infoBike) ? "qua 2 đường" : "sát đường"}${info !== null && g.byZ(info) ? " (cạnh Z1000: +20%)" : ""}`
                      : rangeLabel(g ? g.reach(infoBike) : rangeOf(infoBike))}
                </p>
              )}
              {/* its clans (tộc hệ), the endless road's: each one's count on the field, lit when a step is reached */}
              {level.endless && infoBike.shop && clansOf(infoBike.lvl).length > 0 && g && (
                <p className="flex flex-wrap gap-1 py-0.5 text-[10px]">
                  {clansOf(infoBike.lvl).map((c) => (
                    <span
                      key={c.id}
                      className={`rounded px-1 ring-1 ${g.clanStep[c.id] ? "bg-gold/20 font-bold text-gold ring-gold/60" : "text-dim ring-line"}`}
                    >
                      {c.icon} {c.name} {g.clanN[c.id] ?? 0}
                      {c.steps[g.clanStep[c.id] ?? 0] ? `/${c.steps[g.clanStep[c.id] ?? 0]}` : ""}
                    </span>
                  ))}
                </p>
              )}
              <p className="text-ink/85">
                <b>{skillOf(infoBike)}:</b> {infoOf(infoBike)}
                {infoBike.shop && SHOP_TIER[infoBike.lvl - 1] === GROW_TIER && (
                  <span className="block text-[11px] text-dim">
                    Xe {GROW_TIER}⛽: {GROW_RULE}
                  </span>
                )}
                {!!infoBike.bonus && (
                  <b className="text-gold">
                    {" "}
                    · Đã tích +{infoBike.bonus.toLocaleString("vi-VN")}
                    {Number.isFinite(bonusCap(infoBike, !level.endless)) ? `/${bonusCap(infoBike, !level.endless)}` : ""} sát thương.
                  </b>
                )}
                {/* its shots a second, piece by piece: its own, and what makes it faster or slower now (a Z1000 next door…) */}
                {g &&
                  info !== null &&
                  (() => {
                    const { base, parts, total } = g.rateParts(info);
                    const pct = (k: number) => `${k >= 1 ? "+" : "−"}${Math.round(Math.abs(k - 1) * 100)}%`;
                    return (
                      <span className="mt-1 block text-[11px] leading-snug">
                        ⚡ Tốc bắn: gốc {base.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}
                        {parts.map(([label, k]) => (
                          <span key={label} className={k >= 1 ? "text-green-300" : "text-danger"}>
                            {" "}
                            · {label} {pct(k)}
                          </span>
                        ))}
                        {parts.length > 0 && (
                          <b className="text-ink"> = {total.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} phát/giây</b>
                        )}
                        {g.onBench(info) && <span className="text-dim"> (đang ở hàng chờ: không bắn)</span>}
                      </span>
                    );
                  })()}
                {/* the MT-09 on the field: its shot's harm, piece by piece (its own, grown, fed, the Z1000's), and its rate */}
                {g &&
                  info !== null &&
                  infoBike.shop &&
                  infoBike.lvl === LV.mt09 &&
                  !g.onBench(info) &&
                  (() => {
                    const fed = g.bench[g.bench.length - 1];
                    const own = bikeDamage(infoBike) - (infoBike.bonus ?? 0);
                    const z = g.zFull(info) ? Z_FULL[infoBike.star ?? 0] : 0;
                    const n = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
                    return (
                      <span className="mt-1 block rounded-lg bg-black/25 p-1.5 text-[11px] leading-snug">
                        💥 Mỗi phát: gốc {n(own)} + tích (chung) {n(infoBike.bonus ?? 0)}
                        {z ? ` + Z1000 ${n(z)}` : ""} +{" "}
                        <b className="text-green-300">
                          nạp {n(g.feedOf(infoBike))}
                          {fed
                            ? ` (${rideOf(fed).name} ${"★".repeat((fed.star ?? 0) + 1)} × ${MT09_FEED[infoBike.star ?? 0] * 100}%)`
                            : " (ô nạp trống)"}
                        </b>
                        <br />
                        🩸 Thêm {(mt09Pct(g.mtBonus) * 100).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}% máu tối đa của quái mỗi
                        phát (trùm 1/5)
                        <br />
                        💀 Kết liễu ngay quái:{" "}
                        <b className="text-red-500">
                          {(mt09Exec(infoBike) * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%
                        </b>{" "}
                        mỗi phát (+0,2% mỗi 300 sát thương đã tích)
                        <br />
                        <span className="text-dim">
                          💡 Gợi ý ô nạp (xe ★3 từ 3⛽ trở xuống): Duke 790 hoặc CB650R tốt nhất; Rebel 300 ★3 đã tích đầy +160 còn nhỉnh
                          hơn Monster 821, Trident 660.
                        </span>
                      </span>
                    );
                  })()}
              </p>
            </div>
            {info !== null && !level.shop && (
              <button
                onClick={mergeAll}
                disabled={!hud.merge}
                className="shrink-0 rounded-lg px-2 py-1.5 text-xs font-bold text-ink ring-1 ring-gold/60 disabled:opacity-40"
              >
                ⏫ Ghép
                <br />
                hết
              </button>
            )}
            {/* the ride's picture, under it sell, and under that the cloner (when there is one) */}
            <div className="flex shrink-0 flex-col items-center gap-1.5 self-start">
              {thumbUrls[thumbIx(infoBike)] && (
                <span
                  className="block h-10 w-12 rounded-md bg-contain bg-center bg-no-repeat"
                  style={{ backgroundImage: `url(${thumbUrls[thumbIx(infoBike)]})` }}
                />
              )}
              <button onClick={sellInfo} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-gold ring-1 ring-gold/40">
                Bán
                <br />+{g?.sellPrice(info!) ?? 0}⛽
              </button>
              {info !== null && g && g.canClone(info) && (
                <button
                  onClick={() => {
                    if (g.clone(info)) setHud((o) => ({ ...o, shop: `${o.shop}+` }));
                  }}
                  className="rounded-lg px-2 py-1.5 text-xs font-bold text-sky-300 ring-1 ring-sky-400/60"
                >
                  🧬 Nhân bản
                  <br />
                  còn {g.cloners + (SHOP_TIER[infoBike.lvl - 1] <= MINI_CLONE_TIER ? g.miniCloners : 0)}
                </button>
              )}
            </div>
          </div>
        )}

        {/* the foes to come */}
        {screen === "army" && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center p-3">
            <Button className="w-2/3 shadow-lg" onClick={() => setScreen("play")}>
              ⚔️ Vào trận!
            </Button>
          </div>
        )}

        {/* the story */}
        {screen === "story" && line && who && (
          <div className="absolute inset-0 z-20 flex flex-col justify-end rounded-2xl bg-black/55 p-3" onClick={nextLine}>
            <div className="space-y-2 rounded-2xl bg-surface/95 p-4 ring-1 ring-line">
              <div className="flex items-center gap-3">
                {who.img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={who.img} alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-gold/60" />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-xl font-black text-white/70 ring-2 ring-white/20">
                    ?
                  </span>
                )}
                <p className="font-bold text-gold">{who.name}</p>
              </div>
              <p className="min-h-12 text-sm text-ink">{line[1]}</p>
              <div className="flex items-center gap-2">
                <button
                  className="text-xs text-dim"
                  onClick={(e) => {
                    e.stopPropagation();
                    setScreen(lines.then);
                  }}
                >
                  Bỏ qua ⏭
                </button>
                <span className="flex-1 text-center text-[10px] text-dim">
                  {lines.i + 1}/{lines.list.length}
                </span>
                <Button className="px-4 py-1.5 text-sm">Tiếp ›</Button>
              </div>
            </div>
          </div>
        )}

        {/* paused */}
        {paused && screen === "play" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/60 p-6">
            <div className="w-full space-y-2 rounded-2xl bg-surface p-5 text-center ring-1 ring-line">
              <p className="text-xl font-black text-gold">⏸ Tạm dừng</p>
              <Button className="w-full" onClick={() => setPaused(false)}>
                ▶ Chơi tiếp
              </Button>
              <Button variant="secondary" className="w-full" onClick={toggleMusic}>
                {music ? "🎵 Nhạc nền: bật" : "🔇 Nhạc nền: tắt"}
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => open(levelN)}>
                🔁 Chơi lại màn
              </Button>
              <Button variant="secondary" className="w-full" onClick={quit}>
                🗺️ Về bản đồ {hud.wave > 1 ? `(lưu ở đầu đợt ${hud.wave})` : ""}
              </Button>
              {level.endless && (
                <Button variant="secondary" className="w-full" onClick={stopRun}>
                  🏁 Dừng và lưu kết quả ({hud.score.toLocaleString("vi-VN")} điểm)
                </Button>
              )}
            </div>
          </div>
        )}

        {/* the end */}
        {screen === "end" && end && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/60 p-4">
            <div className="w-full space-y-3 rounded-2xl bg-surface p-5 text-center ring-1 ring-line">
              {level.endless ? (
                <>
                  {end.raid !== undefined ? (
                    <div className="flex items-start gap-3 rounded-xl bg-black/30 p-3 text-left ring-1 ring-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={SPEAKERS.kimanh.img} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-gold/60" />
                      <div className="text-sm">
                        <p className="font-bold text-gold">{SPEAKERS.kimanh.name}</p>
                        <p className="text-ink">
                          Ơ kìa, đèo này cứ vòng đi vòng lại mãi, cả đoàn rơi vào vòng lặp vô hạn rồi! 🌀 Thôi, gọi máy bay dọn sạch bãi xe,
                          ai về nhà nấy nhé 😤
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-3xl">♾️⛺</p>
                  )}
                  <p className="text-xl font-black text-gold">{(end.score ?? 0).toLocaleString("vi-VN")} điểm</p>
                  {end.raid !== undefined && (
                    <p className="text-sm text-dim">
                      Đánh quái {((end.score ?? 0) - end.raid - (end.shield ?? 0)).toLocaleString("vi-VN")} · ✈️ bom nổ xe +
                      {end.raid.toLocaleString("vi-VN")}
                      {end.shield ? ` · 🛡️ khiên còn nguyên +${end.shield.toLocaleString("vi-VN")}` : ""}
                    </p>
                  )}
                  <p className="text-sm text-dim">
                    {end.raid !== undefined ? `🏁 Vượt qua cả ${ENDLESS_END} đợt!` : `Tới đợt ${end.wave}`}
                  </p>
                  <p className="text-sm text-dim">
                    {end.best ? "🎉 Kỷ lục mới của bạn!" : `Kỷ lục: ${(progress.killsCho ?? 0).toLocaleString("vi-VN")} điểm`}
                    {guest && " (lưu trên máy này)"}
                  </p>
                </>
              ) : end.win ? (
                <>
                  <p className="text-sm font-semibold uppercase tracking-wider text-dim">Qua màn {level.n}!</p>
                  <p className="text-4xl">{"⭐".repeat(starsFor(end.hp)) + "☆".repeat(3 - starsFor(end.hp))}</p>
                  <p className="text-sm text-dim">
                    Lều còn <b className="text-ink">{end.hp}</b>/{TENT_HP} máu ·{" "}
                    <b className="text-gold">{levelScore(end.hp).toLocaleString("vi-VN")}</b> điểm{end.best && " (kỷ lục màn!)"}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-3xl">💥⛺</p>
                  <p className="text-xl font-black text-danger">Lều sập rồi!</p>
                  <p className="text-sm text-dim">
                    Trụ được tới đợt {end.wave}/{wavesOf(level)}. Thử nâng chợ, gom sao sớm hơn và đặt xe ở khúc cua nhé.
                  </p>
                </>
              )}
              {!level.endless && (
                <p className="text-sm text-dim">
                  Tổng điểm: <b className="text-ink">{total.toLocaleString("vi-VN")}</b> · ⭐ {starsAll}
                </p>
              )}
              {saving ? (
                <p className="text-sm text-dim">Đang lưu…</p>
              ) : result && "error" in result ? (
                <p className="text-sm text-danger">{result.error}</p>
              ) : result ? (
                <p className="text-sm text-dim">
                  {result.record && <b className="text-ember">🎉 Kỷ lục mới! </b>}
                  Tuần này:{" "}
                  <b className="text-ink">
                    {level.endless ? showScore("thudeo", result.weekBest, SHOP_BOARD) : result.weekBest.toLocaleString("vi-VN")}
                  </b>
                  {result.rank && <> · hạng {result.rank}</>}
                </p>
              ) : null}
              {end.farmer && <p className="text-sm font-bold text-gold">🏆 Thành tựu nông dân: lên được Máy cày!</p>}
              {!!end.bk && (
                <p className="text-sm text-gold">🚶 2 cẳng nhặt được +{end.bk.toLocaleString("vi-VN")} bá khí (vào ví Bốc Đầu)</p>
              )}
              {reward ? (
                <p className="rounded-xl bg-gold/15 px-3 py-2 text-sm font-bold text-gold ring-1 ring-gold/40">
                  🎁 +{reward.gained.toLocaleString("vi-VN")} bá khí vì lần đầu hạ {level.boss && FOES[level.boss].name}! (ví:{" "}
                  {reward.coins.toLocaleString("vi-VN")})
                </p>
              ) : (
                end.win &&
                level.boss &&
                guest && (
                  <p className="text-sm text-gold">
                    🔑 Đăng nhập để nhận {BOSS_REWARD[level.boss]?.toLocaleString("vi-VN")} bá khí khi lần đầu hạ trùm này.
                  </p>
                )
              )}
              {end.win && level.boss === "kimanh" && (
                <p className="text-sm font-semibold text-gold">
                  🏁 Hoàn thành hành trình! Cả đoàn dắt bộ về đích an toàn. Còn sức thì vào 🛒 Chợ xe đua điểm với cả đoàn!
                </p>
              )}
              {end.win && !level.endless && !LEVELS[level.n]?.endless && LEVELS[level.n]?.chapter !== level.chapter && (
                <p className="text-sm font-semibold text-gold">
                  🏁 Hết chương {level.chapter}!{LEVELS[level.n] ? ` Mở chương ${level.chapter + 1}.` : " Chương tiếp theo sắp ra mắt."}
                </p>
              )}
              <div className="flex flex-col gap-2">
                {end.win && !level.endless && LEVELS[level.n] && (
                  <Button onClick={() => open(level.n + 1)}>{LEVELS[level.n].endless ? "🛒 Chợ xe ›" : `Màn ${level.n + 1} ›`}</Button>
                )}
                <Button variant={end.win ? "secondary" : "primary"} onClick={() => open(level.n)}>
                  🔁 {level.endless ? "Chơi lại" : end.win ? "Chơi lại lấy thêm sao" : "Thử lại"}
                </Button>
                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={quit}>
                    {end.raid !== undefined ? "💾 Thoát · lưu điểm" : "🗺️ Bản đồ"}
                  </Button>
                  {!guest && (
                    <Link
                      href={rankingUrl("thudeo")}
                      className="flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold text-gold ring-1 ring-gold/40"
                    >
                      🏆 Xếp hạng
                    </Link>
                  )}
                </div>
              </div>
              {end.win && !level.endless && total > 0 && <InviteButton game="thudeo" score={total} className="w-full" />}
              {guest && <GuestNote url={SOLO_GAMES.thudeo.url} />}
            </div>
          </div>
        )}
      </div>

      {/* the controls */}
      {screen === "play" && (
        <div className="flex w-full items-center gap-2" style={width}>
          <p className="w-20 font-mono text-lg font-black tabular-nums text-gold">⛽ {hud.fuel}</p>
          {dragging ? (
            <button
              ref={bin}
              className={`flex-1 rounded-xl py-3 text-sm font-bold ring-2 transition ${overBin ? "bg-danger text-white ring-danger" : "bg-surface text-danger ring-danger/50"}`}
            >
              🗑️ Thả vào đây để bán
            </button>
          ) : level.shop && g ? (
            <>
              <Button
                className="relative h-12 flex-1 overflow-hidden whitespace-nowrap px-2 text-sm"
                onClick={rollShop}
                disabled={paused || (g.fuel < g.rollCost() && !g.freeRolls)}
              >
                {g.freeRolls ? `Roll free ×${g.freeRolls}` : `Roll ${g.rollCost()}⛽`}
                <WaveBar done={hud.done} />
              </Button>
              <button
                onClick={upShop}
                disabled={paused || g.upCost() === null || g.fuel < (g.upCost() ?? 0)}
                className="flex h-12 w-[4.6rem] shrink-0 flex-col items-center justify-center whitespace-nowrap rounded-xl text-[11px] font-bold leading-tight text-ink ring-1 ring-gold/60 disabled:opacity-40"
              >
                ⏫ Chợ {g.shopLv + (g.upCost() === null ? 0 : 1)}
                {/* (the levels bought in presses: a bar of them, one lit a press; the top level, all lit) */}
                {((g.upSteps() ?? 1) > 1 || (g.upCost() === null && SHOP_UP_STEPS[SHOP_UP_STEPS.length - 1] > 1)) && (
                  <span className="mx-auto my-0.5 flex w-12 gap-0.5">
                    {Array.from({ length: g.upSteps() ?? SHOP_UP_STEPS[SHOP_UP_STEPS.length - 1] }, (_, k) => (
                      <span
                        key={k}
                        className={`h-1.5 flex-1 rounded-sm ring-1 ring-gold/70 ${g.upCost() === null || k < g.upStep ? "bg-gold" : ""}`}
                      />
                    ))}
                  </span>
                )}
                {(g.upSteps() ?? 1) <= 1 && g.upCost() !== null && <br />}
                {g.upCost() === null ? "tối đa" : `${g.upCost()}⛽`}
              </button>
              <button
                onClick={() => {
                  game.current?.toggleLock();
                  setHud((o) => ({ ...o, shop: `${o.shop}!` }));
                }}
                aria-label={g.shopLocked ? "Mở khoá chợ" : "Khoá chợ"}
                className={`h-12 w-10 shrink-0 rounded-xl text-lg ring-1 ${g.shopLocked ? "bg-gold/25 ring-gold" : "ring-line"}`}
              >
                {g.shopLocked ? "🔒" : "🔓"}
              </button>
            </>
          ) : (
            <Button className="relative h-12 flex-1 overflow-hidden" onClick={summon} disabled={!hud.can || paused}>
              🏍️ Triệu hồi · {hud.cost}⛽
              <WaveBar done={hud.done} />
            </Button>
          )}
          <button
            onClick={() => setSpeed(speeds.find((v) => v > shownSpeed) ?? 1)}
            className={`w-12 rounded-xl py-3 text-sm font-bold ring-1 ${shownSpeed > 1 ? "bg-gold text-bg ring-gold" : "text-ink ring-line"}`}
          >
            ×{shownSpeed}
          </button>
        </div>
      )}
      {/* the way out of the ride's card or the odds: pinned to the screen's corner, over all of it */}
      {screen === "play" && ((infoBike && !paused) || odds || clanOpen !== null) && (
        <button
          onClick={() => {
            setInfo(null);
            setOdds(false);
            setClanOpen(null);
          }}
          aria-label="Đóng"
          className="fixed right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.5rem,env(safe-area-inset-top))] z-[70] flex h-9 w-9 items-center justify-center rounded-full bg-black/80 text-lg font-bold text-white shadow-lg ring-1 ring-white/40"
        >
          ✕
        </button>
      )}
      {/* the shop: its level (tap: the odds), the rides on the field, its five cards */}
      {screen === "play" && g && level.shop && (
        <div className="relative w-full space-y-1.5" style={width}>
          <button onClick={() => setOdds((v) => !v)} className="flex w-full items-center justify-between px-1 text-xs text-dim">
            <span>
              🛒 Chợ cấp <b className="text-gold">{g.shopLv}</b>
              {g.rateBuff > 1 && <b className="text-sky-300"> · ⚡+{Math.round((g.rateBuff - 1) * 100)}%</b>}· tỉ lệ{" "}
              {SHOP_ODDS[g.shopLv - 1]
                .map((o, t) => [o, t] as const)
                .filter(([o]) => o > 0)
                .map(([o, t]) => (
                  <span key={t} style={{ color: TIER_COLOUR[t] }}>
                    {" "}
                    {o.toLocaleString("vi-VN")}%
                  </span>
                ))}
            </span>
            <span>
              🏍️ Bãi <b className={g.fieldCount() >= g.cap() ? "text-gold" : "text-ink"}>{g.fieldCount()}</b>/{g.cap()}
            </span>
          </button>
          {odds && (
            // (over the map's lower part, not pushing the shop off the screen: it scrolls by itself)
            <div className="absolute inset-x-0 bottom-full z-30 mb-1 max-h-[60dvh] touch-pan-y overflow-y-auto overscroll-contain rounded-lg bg-surface p-2 text-[10px] leading-snug text-dim shadow-[0_-4px_16px_rgba(0,0,0,0.5)] ring-1 ring-line">
              {SHOP_ODDS.map((row, i) => (
                <p key={i} className={i + 1 === g.shopLv ? "font-bold text-ink" : ""}>
                  Cấp {i + 1}:{" "}
                  {row.map((o, t) => (
                    <span key={t} style={{ color: TIER_COLOUR[t] }}>
                      {o.toLocaleString("vi-VN")}%{t < 4 ? " · " : ""}
                    </span>
                  ))}
                </p>
              ))}
              {/* the interest the fuel kept now earns at the wave's end, and what is left in the pool, ride by ride */}
              <p className="mt-1.5 border-t border-line pt-1.5">
                💰 Lợi tức hiện tại: <b className="text-gold">+{Math.min(SHOP.interestMax, Math.floor(g.fuel / SHOP.interestPer))}⛽</b>{" "}
                cuối đợt (mỗi {SHOP.interestPer}⛽ đang giữ +1⛽, tối đa {SHOP.interestMax}⛽)
              </p>
              <p className="mt-1.5 border-t border-line pt-1.5">🏍️ Bể xe còn lại:</p>
              <div className="mt-1 grid grid-cols-5 gap-0.5 text-[7.5px]">
                {[1, 2, 3, 4, 5].map((tier) => {
                  const lvls = RIDE_RANK.filter((l) => SHOP_TIER[l - 1] === tier);
                  // (what's left: the pool, and the cards out in the shop now, not bought: only bought ones are gone)
                  const avail = (l: number) => g.pool[l - 1] + g.cards.filter((c) => c === l).length;
                  const left = lvls.reduce((n, l) => n + avail(l), 0);
                  const all = lvls.reduce((n, l) => n + poolOf(l), 0);
                  return (
                    <div key={tier} className="min-w-0 rounded bg-black/25 px-0.5 py-1">
                      <p
                        className="whitespace-nowrap border-b border-line pb-0.5 text-center font-bold"
                        style={{ color: TIER_COLOUR[tier - 1] }}
                      >
                        {tier}⛽ {left}/{all}
                      </p>
                      {lvls.map((l) => (
                        <p
                          key={l}
                          className={`flex justify-between gap-0.5 ${avail(l) ? "" : "text-danger"}`}
                          style={avail(l) ? { color: TIER_COLOUR[tier - 1] } : undefined}
                        >
                          <span className="whitespace-nowrap">{rideInfo(l).name}</span>
                          <b className="shrink-0">{avail(l)}</b>
                        </p>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {/* tộc hệ (the endless road's): the clans on the field, their counts to the next step; a tap on one: its board */}
          {level.endless && (
            <div
              className="flex w-full touch-pan-x [scrollbar-width:none] items-center gap-1 overflow-x-auto px-1 text-left text-[9px] leading-tight"
              aria-label="Tộc hệ"
            >
              {CLANS.some((c) => g.clanN[c.id]) ? (
                // (the clans with a step reached first, the highest step first; then the rest, the most rides first)
                CLANS.filter((c) => g.clanN[c.id])
                  .sort(
                    (a, b) =>
                      g.clanStep[b.id] - g.clanStep[a.id] ||
                      (b.steps[g.clanStep[b.id] - 1] ?? 0) - (a.steps[g.clanStep[a.id] - 1] ?? 0) ||
                      g.clanN[b.id] - g.clanN[a.id],
                  )
                  .map((c) => {
                    const st = g.clanStep[c.id];
                    const next = c.steps[st];
                    return (
                      <button
                        key={c.id}
                        onClick={() => setClanOpen((o) => (o === c.id ? null : c.id))}
                        className={`shrink-0 whitespace-nowrap rounded px-1 py-0.5 ring-1 ${st ? "bg-gold/20 font-bold text-gold" : "text-dim"} ${
                          clanOpen === c.id ? "ring-2 ring-ink" : st ? "ring-gold/60" : "ring-line"
                        }`}
                      >
                        {c.icon} {c.name} {g.clanN[c.id]}
                        {next ? `/${next}` : ""}
                      </button>
                    );
                  })
              ) : (
                <button onClick={() => setClanOpen((o) => (o === "all" ? null : "all"))} className="text-dim">
                  🧩 Tộc hệ: chưa có (chạm để xem)
                </button>
              )}
            </div>
          )}
          {clanOpen !== null && level.endless && (
            <div className="absolute inset-x-0 bottom-full z-30 mb-1 max-h-[60dvh] touch-pan-y overflow-y-auto overscroll-contain rounded-lg bg-surface p-2 text-[10px] leading-snug text-dim shadow-[0_-4px_16px_rgba(0,0,0,0.5)] ring-1 ring-line">
              <p className="mb-1 text-[11px] font-bold text-ink">
                🧩 Tộc hệ: đếm số mẫu xe khác nhau đang ở trên bãi (hàng chờ không tính)
              </p>
              {CLANS.filter((c) => clanOpen === "all" || c.id === clanOpen).map((c) => {
                const st = g.clanStep[c.id] ?? 0;
                const on = new Set(g.bikes.flatMap((b) => (b?.shop ? [b.lvl] : [])));
                return (
                  <div key={c.id} className="border-t border-line py-1">
                    <p className={st ? "font-bold text-gold" : "font-bold text-ink"}>
                      {c.icon} {c.name} · {g.clanN[c.id] ?? 0} xe{" "}
                      <span className="font-normal text-dim">
                        (
                        {c.lvls.map((l, j) => (
                          <span key={l} className={on.has(l) ? "font-bold text-green-300" : ""}>
                            {rideInfo(l).name}
                            {j < c.lvls.length - 1 ? ", " : ""}
                          </span>
                        ))}
                        )
                      </span>
                    </p>
                    {c.steps.map((k, j) => (
                      <p key={k} className={j < st ? "text-green-300" : ""}>
                        {j < st ? "✅" : "▫️"} <b>{k} xe:</b> {c.info[j]}
                      </p>
                    ))}
                    {c.id === "naked" && (
                      <p className="mt-0.5">
                        🏍️ Điểm Naked: <b className="text-orange-300">{g.naked.toLocaleString("vi-VN")}</b> ·{" "}
                        {NAKED_GOALS.map(([pts, what], j) => (
                          <span key={pts} className={j < g.nakedGot ? "text-green-300" : ""}>
                            {pts.toLocaleString("vi-VN")}: {what}
                            {" · "}
                          </span>
                        ))}
                        sau 100.000 cứ thêm 10.000 điểm: +100.000 điểm xếp hạng
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex gap-1.5">
            {g.cards.map((c, k) => {
              if (!c) return <div key={k} className="h-[4.25rem] flex-1 rounded-lg bg-black/25 ring-1 ring-line" aria-hidden />;
              const tier = SHOP_TIER[c - 1];
              const price = g.price(k);
              const dear = price > tier;
              const mine = [...g.bikes, ...g.bench].filter((b) => b && b.lvl === c && rideOf(b) !== TRACTOR);
              const have = mine.filter((b) => !b!.star).length;
              // the 9th: bought, it makes a ★3 (two ★2 and two ★1 already) — it flashes, not to be missed
              const ninth = have >= 2 && mine.filter((b) => b!.star === 1).length >= 2;
              // the third: bought, it makes a ★2 — a softer hint, the same way
              const third = !ninth && have >= 2;
              // already at ★3 on the field or the bench (the tractor too): a little red O, not to buy it by mistake
              const done = [...g.bikes, ...g.bench].some((b) => b && b.lvl === c && (b.star ?? 0) >= SHOP_STAR_MAX);
              // (pieces of it owned below ★3, beside any ★3 too: the same soft glow as the ★2 hint, without its label)
              const some = !ninth && !third && mine.some((b) => (b!.star ?? 0) < SHOP_STAR_MAX);
              return (
                <button
                  key={k}
                  // (held down: every card like it bought at once; a tap: this one)
                  onPointerDown={() => {
                    clearTimeout(hold.current.timer);
                    hold.current.done = false;
                    hold.current.timer = setTimeout(() => {
                      hold.current.done = true;
                      buyAllCard(k);
                    }, HOLD_MS);
                  }}
                  onPointerUp={() => clearTimeout(hold.current.timer)}
                  onPointerLeave={() => clearTimeout(hold.current.timer)}
                  onPointerCancel={() => clearTimeout(hold.current.timer)}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={() => {
                    if (hold.current.done) hold.current.done = false;
                    else buyCard(k);
                  }}
                  className={`relative flex h-[4.25rem] flex-1 flex-col items-center justify-end overflow-hidden rounded-lg ring-2 ${
                    ninth
                      ? "animate-pulse bg-gold/35 shadow-[0_0_14px_rgba(250,204,21,0.9)]"
                      : third || some
                        ? "bg-gold/15 shadow-[0_0_6px_rgba(250,204,21,0.45)]"
                        : "bg-surface"
                  } ${g.fuel < price && !ninth ? "opacity-45" : ""}`}
                  style={{ ["--tw-ring-color" as string]: TIER_COLOUR[tier - 1] }}
                >
                  {thumbUrls[thumbIx({ lvl: c })] && (
                    <span
                      className="pointer-events-none absolute inset-x-1 top-1 bottom-5 bg-contain bg-center bg-no-repeat"
                      style={{ backgroundImage: `url(${thumbUrls[thumbIx({ lvl: c })]})` }}
                    />
                  )}
                  {ninth ? (
                    <span className="absolute inset-x-0 top-0 bg-gold text-center text-[8px] font-black text-bg">★3!</span>
                  ) : third ? (
                    <span className="absolute inset-x-0 top-0 bg-gold/40 text-center text-[8px] font-bold text-ink">★2</span>
                  ) : (
                    have > 0 && (
                      <span className="absolute left-0.5 top-0.5 rounded bg-black/70 px-1 text-[8px] font-bold text-gold">{have}/3</span>
                    )
                  )}
                  {done && (
                    <span
                      className="absolute right-1.5 top-1.5 z-10 h-2 w-2 rounded-full ring-[1.5px] ring-red-500"
                      aria-label="Đã có ★3"
                      title="Đã có ★3"
                    />
                  )}
                  <span className="relative w-full truncate px-0.5 text-center text-[9px] font-bold leading-tight text-ink">
                    {rideInfo(c).name}
                  </span>
                  <span
                    className="relative w-full text-center text-[9px] font-black leading-tight"
                    style={{ color: TIER_COLOUR[tier - 1] }}
                  >
                    {dear ? (
                      <span className="rounded bg-danger px-0.5 text-white">×2 {price}⛽</span>
                    ) : k === g.cheap ? (
                      <span className="rounded bg-green-600 px-0.5 text-white">½ {price}⛽</span>
                    ) : (
                      `${price}⛽`
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {screen === "play" && g && (
        <div className="flex w-full max-w-md justify-center gap-1" aria-label="Hàng chờ">
          {g.bench.map((b, k) => {
            const lifted = dragging && drag.current?.from === g.bikes.length + k;
            // (the last spot feeds the MT-09s while one is on the field: lit green)
            const feed = k === g.bench.length - 1 && g.feedOn();
            return (
              <div
                key={k}
                data-bench={k}
                ref={(el) => {
                  benchCells.current[k] = el;
                }}
                className={`relative flex h-11 min-w-0 max-w-12 flex-1 flex-col items-center justify-end overflow-hidden rounded-lg ring-1 ${
                  info === g.bikes.length + k ? "ring-2 ring-gold" : dragging ? "ring-white/40" : b?.shop ? "ring-2" : "ring-line"
                } ${feed ? "bg-green-600/35" : b ? "bg-surface" : "bg-surface/40"} ${lifted ? "opacity-40" : ""}`}
                // (a ride's rim, as on the field: its tier's colour)
                style={
                  b?.shop && info !== g.bikes.length + k && !dragging
                    ? ({ "--tw-ring-color": TIER_COLOUR[SHOP_TIER[b.lvl - 1] - 1] } as CSSProperties)
                    : feed && info !== g.bikes.length + k && !dragging
                      ? ({ "--tw-ring-color": "#22c55e" } as CSSProperties)
                      : undefined
                }
              >
                {b ? (
                  <>
                    {thumbUrls[thumbIx(b)] && (
                      <span
                        className="pointer-events-none absolute inset-x-1 top-0.5 bottom-3 bg-contain bg-center bg-no-repeat"
                        style={{ backgroundImage: `url(${thumbUrls[thumbIx(b)]})` }}
                      />
                    )}
                    <span
                      className="pointer-events-none relative w-full truncate px-0.5 text-center text-[8px] font-bold leading-tight"
                      style={
                        rideOf(b) !== TRACTOR && BRAND[b.lvl]
                          ? { color: BRAND_TAG[BRAND[b.lvl]][1], background: BRAND_TAG[BRAND[b.lvl]][0] }
                          : { color: rideOf(b).fg, background: rideOf(b).bg }
                      }
                    >
                      {rideOf(b).name}
                      {b.shop
                        ? rideOf(b) !== TRACTOR
                          ? ` ${"★".repeat((b.star ?? 0) + 1)}`
                          : ""
                        : b.star && rideOf(b) !== TRACTOR
                          ? ` ★${b.star}`
                          : ""}
                    </span>
                    {(b.doom || b.ghost) && (
                      <span className="pointer-events-none absolute right-0.5 top-0 text-xs">{b.ghost ? "👻" : "💀"}</span>
                    )}
                  </>
                ) : (
                  <span className={`pointer-events-none mb-3 text-[9px] ${feed ? "font-bold text-green-300" : "text-dim"}`}>
                    {feed ? "nạp" : "chờ"}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
