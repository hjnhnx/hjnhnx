// What a member builds on their plot: a tent, a house of one to three floors, or a villa, and the name on its sign. Small,
// at the back of the plot (a front yard left between it and the plot's sign), facing the way the plot's sign does. Pure:
// shared by the page, the game and the server's check.

import type { Box, Plot } from "./world";
import { DEV_FREE } from "./rules";

export type HomeKind = "tent" | "h1" | "h2" | "h3" | "villa";
/** The paint: the walls', the roof's (a tent: its canvas) and the door's colours, from the lists below. */
export type Home = { kind: HomeKind; sign: string; wall?: string; roof?: string; door?: string };

/** House paints, kept sensible: soft walls (ivory, cream, pastels), roof tiles, door woods and plain paints. */
export const HOME_WALLS_PAINT = ["#f5f5f4", "#fef3c7", "#fde68a", "#fed7aa", "#fecaca", "#bfdbfe", "#d9f99d", "#e7e5e4"];
export const HOME_ROOFS_PAINT = ["#b91c1c", "#c2410c", "#78350f", "#374151", "#1e3a8a", "#166534"];
export const HOME_DOORS_PAINT = ["#78350f", "#451a03", "#f8fafc", "#111827", "#991b1b", "#14532d", "#1e3a5f"];

/** Each kind: what it's called, its footprint (w across the plot's front, d front to back, m) and floors. */
export const HOME_KINDS: { id: HomeKind; name: string; icon: string; w: number; d: number; floors: number }[] = [
  { id: "tent", name: "Lều dã ngoại", icon: "⛺", w: 3.6, d: 3.6, floors: 0 },
  { id: "h1", name: "Nhà 1 tầng", icon: "🏠", w: 6, d: 5, floors: 1 },
  { id: "h2", name: "Nhà 2 tầng", icon: "🏡", w: 6, d: 5.5, floors: 2 },
  { id: "h3", name: "Nhà 3 tầng", icon: "🏘️", w: 6.4, d: 6, floors: 3 },
  { id: "villa", name: "Biệt thự", icon: "🏰", w: 8, d: 6.5, floors: 4 },
];
export const kindOf = (k: HomeKind) => HOME_KINDS.find((h) => h.id === k)!;

/** What building costs (bá khí): a new home (or a different kind), and a change to the one there (paint, sign). */
export const BUILD_PRICE: Record<HomeKind, number> = { tent: 100, h1: 200, h2: 500, h3: 800, villa: 1500 };
export const EDIT_PRICE: Record<HomeKind, number> = { tent: 5, h1: 10, h2: 15, h3: 20, villa: 40 };
// (what's charged: nothing while DEV_FREE, the prices above after)
const free = (c: Record<HomeKind, number>) =>
  DEV_FREE ? (Object.fromEntries(Object.keys(c).map((k) => [k, 0])) as Record<HomeKind, number>) : c;
export const BUILD_COST = free(BUILD_PRICE);
export const EDIT_COST = free(EDIT_PRICE);
/** What putting up `next` costs, with `now` standing there (0: nothing changes). */
/** Whether `next` differs from the home there now (none there: it does). */
export function homeChanged(now: Home | null, next: Home) {
  if (!now) return true;
  return !(now.kind === next.kind && now.sign === next.sign && now.wall === next.wall && now.roof === next.roof && now.door === next.door);
}
export function costOf(now: Home | null, next: Home) {
  if (!now || now.kind !== next.kind) return BUILD_COST[next.kind];
  return homeChanged(now, next) ? EDIT_COST[next.kind] : 0;
}
/** The longest name a sign takes. */
export const SIGN_MAX = 20;
/** A metre clear behind the house, at the plot's back. */
export const HOME_BACK = 1;

/** A home as stored (or sent), checked: a known kind, a sign of 1 to SIGN_MAX characters (no control characters). */
export function parseHome(raw: unknown): Home | null {
  if (!raw || typeof raw !== "object") return null;
  const v = raw as Record<string, unknown>;
  const kind = HOME_KINDS.some((h) => h.id === v.kind) ? (v.kind as HomeKind) : null;
  const sign = typeof v.sign === "string" ? v.sign.replace(/[\u0000-\u001f\u007f]/g, "").trim() : "";
  if (!kind || !sign || [...sign].length > SIGN_MAX) return null;
  const out: Home = { kind, sign };
  if (HOME_WALLS_PAINT.includes(v.wall as string)) out.wall = v.wall as string;
  if (HOME_ROOFS_PAINT.includes(v.roof as string)) out.roof = v.roof as string;
  if (HOME_DOORS_PAINT.includes(v.door as string)) out.door = v.door as string;
  return out;
}

/** Where a home stands on its plot: its middle, and which way its front faces (+1: +z, −1: −z, the plot's sign side). */
export function homeSpot(plot: Plot, kind: HomeKind) {
  const k = kindOf(kind);
  return { x: plot.x, z: plot.z - plot.face * (plot.d / 2 - HOME_BACK - k.d / 2), face: plot.face, w: k.w, d: k.d };
}
/** A home's walls (nobody walks through it). */
export function homeBox(plot: Plot, kind: HomeKind): Box {
  const s = homeSpot(plot, kind);
  return { x0: s.x - s.w / 2, x1: s.x + s.w / 2, z0: s.z - s.d / 2, z1: s.z + s.d / 2 };
}

/** The wooden fence round a built plot: FENCE_IN m inside its edges, a GATE_W m gate in the middle of its front. */
export const FENCE_IN = 0.4;
export const GATE_W = 2.76; // (2.4, then 15% wider)
/** The fence's walls: the back and sides whole, the front either side of the gate. */
export function fenceBoxes(plot: Plot): Box[] {
  const t = 0.12;
  const x0 = plot.x - plot.w / 2 + FENCE_IN;
  const x1 = plot.x + plot.w / 2 - FENCE_IN;
  const z0 = plot.z - plot.d / 2 + FENCE_IN;
  const z1 = plot.z + plot.d / 2 - FENCE_IN;
  const front = plot.face === 1 ? z1 : z0;
  const back = plot.face === 1 ? z0 : z1;
  return [
    { x0, x1, z0: back - t, z1: back + t },
    { x0: x0 - t, x1: x0 + t, z0, z1 },
    { x0: x1 - t, x1: x1 + t, z0, z1 },
    { x0, x1: plot.x - GATE_W / 2, z0: front - t, z1: front + t },
    { x0: plot.x + GATE_W / 2, x1, z0: front - t, z1: front + t },
  ];
}

/** The walls of every home built, kept up to date by the game (the player bumps into these as into the town's). */
export const HOME_WALLS: Box[] = [];

/** A plot's ground (m up: the homes stand on it). */
export const PLOT_GROUND = 0.17;
/** A villa's landing at its door, this high over the plot's ground (and its step down to the yard, half of it). */
export const STEP_UP = 0.3;
/** Ground that's higher, stood on: its box, the height of its top. */
export type Raised = Box & { y: number };
/** A villa's landing and step, in front of its door (as Villa draws them: 2.8 m wide, 1.2 m and 0.5 m deep). */
export function homeSteps(plot: Plot, kind: HomeKind): Raised[] {
  if (kind !== "villa") return [];
  const s = homeSpot(plot, kind);
  const at = (a: number, b: number, y: number): Raised => {
    const z0 = s.z + s.face * a;
    const z1 = s.z + s.face * b;
    return { x0: s.x - 1.4, x1: s.x + 1.4, z0: Math.min(z0, z1), z1: Math.max(z0, z1), y };
  };
  return [at(s.d / 2, s.d / 2 + 1.2, PLOT_GROUND + STEP_UP), at(s.d / 2 + 1.2, s.d / 2 + 1.7, PLOT_GROUND + STEP_UP / 2)];
}
/** The raised ground of every home built (kept up to date by the game, like HOME_WALLS). */
export const HOME_STEPS: Raised[] = [];
/** How high the ground is at a spot on a home's landing or step (null: not on one). */
export function stepAt(x: number, z: number): number | null {
  for (const r of HOME_STEPS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.y;
  return null;
}
