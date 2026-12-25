// Ride or Die City's motorbikes: the race track's rental (a lap timed, the best on the podium's board), the showroom's
// bikes to own (Thủ Đèo's rides; a licence needed, from the driving school), their paint (the garage). Pure: shared by
// the game, the panels and the server's checks.

import { TRACK, TRACK_W } from "./world";

import type { ArtBike } from "../moto-draw";
import { RIDES, SHOP_RIDES } from "../thu-deo";
import { DEV_FREE, RUN_SPEED } from "./rules";

/** What a bike is: its art (Thủ Đèo's rides, drawn in the showroom), name, price (bá khí), top speed (m/s), pull (m/s²). */
export type BikeSpec = { id: ArtBike; name: string; price: number; max: number; accel: number; colour: string };

/** The race track's rental: paid each time, a lap timed. */
export const RENTAL: BikeSpec = { id: "r15", name: "Mô tô đua (thuê)", price: 3, max: 17, accel: 9, colour: "#dc2626" };

/**
 * The showroom: every ride Thủ Đèo has (its ladder, then its shop road), all but "2 cẳng" (on foot). Each one's speed set
 * here (a wheelchair and a bicycle slow, the big bikes quick), and its price from its speed alone (see priceFor).
 */
const SPECS: Omit<BikeSpec, "price">[] = [
  ...RIDES.filter((r) => r.bike !== "dibo").map((r, i) => {
    // (a wheelchair: 0.7 of a run; a bicycle: as quick as running)
    const slow = r.bike === "wheelchair" ? RUN_SPEED * 0.7 : r.bike === "bicycle" ? RUN_SPEED : 0;
    return {
      id: r.bike,
      name: r.name,
      max: slow || Math.min(21, 11 + i * 0.8),
      accel: slow ? 4 : Math.min(11, 6 + i * 0.4),
      colour: r.bg,
    };
  }),
  ...SHOP_RIDES.map((r, i) => ({
    id: r.bike,
    name: r.name,
    // (evenly from 13 m/s up to the last, the quickest of all: 2.5 times a run)
    max: 13 + (i / (SHOP_RIDES.length - 1)) * (RUN_SPEED * 2.5 - 13),
    accel: Math.min(11, 7 + i * 0.25),
    colour: r.bg,
  })),
];

/**
 * A bike's price (bá khí) from how fast it goes: the quicker, the dearer, on a curve through two marks (Monster 821 at
 * PRICE_MARKS[0], the quickest of all at PRICE_MARKS[1]); to the nearest 10.
 */
const PRICE_MARKS: [string, number][] = [
  ["Monster 821", 1000],
  ["Speed Triple", 2500],
];
const markMax = (name: string) => SPECS.find((b) => b.name === name)?.max ?? 1;
const PRICE_POW = Math.log(PRICE_MARKS[1][1] / PRICE_MARKS[0][1]) / Math.log(markMax(PRICE_MARKS[1][0]) / markMax(PRICE_MARKS[0][0]));
const priceFor = (max: number) =>
  Math.max(10, Math.round((PRICE_MARKS[0][1] * Math.pow(max / markMax(PRICE_MARKS[0][0]), PRICE_POW)) / 10) * 10);

/** Every bike for sale, cheapest (slowest) first. */
// (free while DEV_FREE: sold back for nothing too, half of nothing)
export const SHOWROOM: BikeSpec[] = SPECS.map((b) => ({ ...b, price: DEV_FREE ? 0 : priceFor(b.max) })).sort((a, b) => a.max - b.max);
export const bikeOf = (id: string) => SHOWROOM.find((b) => b.id === id) ?? null;

/** The garage's paints, and what a respray costs (bá khí). */
export const BIKE_COLOURS = ["#dc2626", "#ea580c", "#facc15", "#16a34a", "#0ea5e9", "#1d4ed8", "#7c3aed", "#db2777", "#f8fafc", "#111827"];
export const PAINT_COST = 10;

/** The track's length round its middle (m). */
export const TRACK_LEN = TRACK.mid.reduce((s, p, i) => {
  const q = TRACK.mid[(i + 1) % TRACK.mid.length];
  return s + Math.hypot(q.x - p.x, q.z - p.z);
}, 0);
/** The fastest a lap could honestly be (the rental flat out all the way, less a little): anything quicker is refused. */
export const MIN_LAP_MS = Math.floor((TRACK_LEN / RENTAL.max) * 1000 * 0.85);
/** A rental lasts this long (ms): a lap must be finished within it. */
export const RENTAL_MS = 15 * 60_000;
/** How far off the line (m) still counts as crossing it. */
export const LINE_HALF = TRACK_W / 2 + 1.5;

/** The driving school's test: three questions, all to be right. */
export const LICENSE_QUIZ: { q: string; options: string[]; answer: number }[] = [
  { q: "Đèn giao thông chuyển đỏ, bạn phải làm gì?", options: ["Tăng tốc qua nhanh", "Dừng trước vạch", "Bấm còi rồi đi"], answer: 1 },
  { q: "Trước khi rẽ, bạn cần làm gì?", options: ["Bật xi nhan", "Rẽ luôn", "Nhìn điện thoại"], answer: 0 },
  { q: "Đi mô tô, bắt buộc phải có gì?", options: ["Kính râm", "Mũ bảo hiểm", "Găng tay"], answer: 1 },
];

/* ------------------------------------------------------------------ petrol ------------------------------------------------------------------ */

/** Every bike's tank (litres), and how much it burns a kilometre (a full tank: 50 km). */
export const TANK_L = 5;
export const FUEL_PER_KM = TANK_L / 50;
/** The filling station's board (bá khí a litre); the one pumped (no choosing): E10 95-III. */
export const FUEL_PRICES = [
  { name: "E10 95-V", price: 5 },
  { name: "E10 95-III", price: 4 },
];
export const FUEL = FUEL_PRICES[1];
/** Pedalled, wheeled or electric: no petrol. */
const NO_FUEL = new Set(["wheelchair", "bicycle", "ebike"]);
export const needsFuel = (model: string) => !NO_FUEL.has(model);
/** What's in a bike's tank (litres; never filled in yet: full). */
export const fuelOf = (b: { fuel?: number }) => (Number.isFinite(b.fuel) ? Math.max(0, Math.min(TANK_L, b.fuel!)) : TANK_L);
/** Filling up from `left` litres: how many litres, and what it costs (bá khí, rounded down: the player's way). */
export function fillUp(left: number) {
  const litres = Math.max(0, TANK_L - left);
  return { litres, cost: Math.floor(litres * FUEL.price + 1e-9) };
}
/** Litres as said (two places, a comma). */
export const fmtLitres = (l: number) => l.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

/* ------------------------------------------------------------------ upkeep: washing, oil ------------------------------------------------------------------ */

/** Ridden this far (km) since its last wash, a bike's dirty (to the car wash: WASH_PRICE); dirty, DIRTY_SLOW of its top speed. */
export const DIRTY_KM = 25;
export const WASH_PRICE = 5;
export const DIRTY_SLOW = 0.8;
/** Ridden this far (km) since its last oil change, it's due one (the garage: OIL_PRICE), and won't go till it's had it. */
export const OIL_KM = 200;
export const OIL_PRICE = 20;
/** A bike as kept: its km since a wash and since an oil change. */
export const dirtOf = (b: { dirt?: number }) => (Number.isFinite(b.dirt) ? Math.max(0, b.dirt!) : 0);
export const oilOf = (b: { oil?: number }) => (Number.isFinite(b.oil) ? Math.max(0, b.oil!) : 0);
export const odoOf = (b: { odo?: number }) => (Number.isFinite(b.odo) ? Math.max(0, b.odo!) : 0);
export const isDirty = (b: { dirt?: number }) => dirtOf(b) >= DIRTY_KM;
/** How dirty, said three ways: clean (under 40% of the way to dirty), a bit dirty, dirty (and slower). */
export function dirtWord(b: { dirt?: number }) {
  const k = dirtOf(b) / DIRTY_KM;
  return k >= 1 ? "Bẩn" : k >= 0.4 ? "Hơi bẩn" : "Sạch";
}
/** Pedalled, wheeled or electric: no oil to change either. */
export const needsOil = (model: string) => needsFuel(model);
export const oilDue = (b: { model: string; oil?: number }) => needsOil(b.model) && oilOf(b) >= OIL_KM;
/** A dirty bike's paint as seen: dulled towards mud. */
export function muddy(colour: string) {
  const n = parseInt(colour.slice(1), 16);
  const mix = (c: number, m: number) => Math.round(c * 0.5 + m * 0.5);
  const r = mix((n >> 16) & 255, 0x6b);
  const g = mix((n >> 8) & 255, 0x4f);
  const b = mix(n & 255, 0x2a);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
/** Km as said (one place, a comma). */
export const fmtKm = (k: number) => k.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

/* ------------------------------------------------------------------ protective gear ------------------------------------------------------------------ */

/** The gear shop's four pieces, each in three grades: points for each (all Pro: 100), every point a little off a lap. */
export const GEAR_SLOTS = [
  { id: "helmet", icon: "🪖", name: "Mũ bảo hiểm" },
  { id: "jacket", icon: "🧥", name: "Áo giáp" },
  { id: "gloves", icon: "🧤", name: "Găng tay" },
  { id: "boots", icon: "🥾", name: "Giày bảo hộ" },
] as const;
export type GearSlot = (typeof GEAR_SLOTS)[number]["id"];
export const GEAR_GRADES = [
  { grade: 1, name: "Thường", price: 50, points: 5 },
  { grade: 2, name: "Xịn", price: 200, points: 12 },
  { grade: 3, name: "Pro", price: 600, points: 25 },
] as const;
/** What one's wearing: a piece's grade (none: 0). */
export type Gear = Partial<Record<GearSlot, 1 | 2 | 3>>;
/** Off a lap of the race track (ms) for each point of gear. */
export const GEAR_LAP_MS = 30;
export const gearPoints = (g: Gear | undefined) =>
  GEAR_SLOTS.reduce((t, s) => t + (GEAR_GRADES.find((x) => x.grade === g?.[s.id])?.points ?? 0), 0);
export const gearLapMs = (g: Gear | undefined) => gearPoints(g) * GEAR_LAP_MS;
