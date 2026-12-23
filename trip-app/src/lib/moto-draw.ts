// Drawing the "Bốc Đầu" rides on a canvas, from simple shapes (no brand art).
// Local space: x to the right (the ride faces right), y up is negative, the ground is y = 0,
// the middle of the wheelbase is x = 0. About 80 × 65 units.

import type { MotoBike } from "./solo-games";

type Kind =
  "sport" | "underbone" | "naked" | "scrambler" | "cruiser" | "adv" | "dirt" | "bobber" | "bicycle" | "tractor" | "wheelchair" | "walk";
/** `jacket`: the rider's (bright, to stand out from the dusk sky and the dark road). */
type Spec = { kind: Kind; main: string; accent: string; rim: string; helmet: string; jacket: string; extra?: string };

/** Rides drawn but not in Bốc Đầu's garage: Thủ Đèo's shop road has them too. */
export type ExtraBike =
  | "ebike"
  | "cbr150"
  | "r150"
  | "xsr155"
  | "duke790"
  | "cb650r"
  | "trident660"
  | "monster821"
  | "mt09"
  | "hayabusa"
  | "goldwing"
  | "wr155"
  | "z300"
  | "rc390"
  | "ninja650"
  | "cb500x"
  | "speedtriple";
/** Any ride that can be drawn. */
export type ArtBike = MotoBike | ExtraBike;

export const BIKE_SPECS: Record<ArtBike, Spec> = {
  r15: { kind: "sport", main: "#1d4ed8", accent: "#e5e7eb", rim: "#60a5fa", helmet: "#3b82f6", jacket: "#38bdf8" },
  mt15: { kind: "naked", main: "#334155", accent: "#22d3ee", rim: "#22d3ee", helmet: "#94a3b8", jacket: "#a3e635" },
  exciter: {
    kind: "underbone",
    main: "#1d4ed8",
    accent: "#f8fafc",
    rim: "#facc15",
    helmet: "#f8fafc",
    extra: "#dc2626",
    jacket: "#fbbf24",
  },
  tfx: { kind: "naked", main: "#111827", accent: "#ef4444", rim: "#ef4444", helmet: "#ef4444", jacket: "#f87171" },
  cl500: { kind: "scrambler", main: "#7c7c4a", accent: "#f1ead4", rim: "#d1d5db", helmet: "#a16207", jacket: "#fcd34d" },
  rebel300: { kind: "cruiser", main: "#1c1c1c", accent: "#b45309", rim: "#6b7280", helmet: "#a8a29e", jacket: "#c4b5fd" },
  z1000: { kind: "naked", main: "#16a34a", accent: "#0b0f0c", rim: "#22c55e", helmet: "#22c55e", extra: "z", jacket: "#4ade80" },
  gs1250: { kind: "adv", main: "#f3f4f6", accent: "#1d4ed8", rim: "#9ca3af", helmet: "#f8fafc", extra: "#dc2626", jacket: "#e2e8f0" },
  xr190l: { kind: "dirt", main: "#dc2626", accent: "#f8fafc", rim: "#d4d4d8", helmet: "#f8fafc", jacket: "#fb923c" },
  h48: { kind: "bobber", main: "#0a0a0a", accent: "#d4d4d8", rim: "#a1a1aa", helmet: "#d6d3d1", extra: "#ea580c", jacket: "#fdba74" },
  bicycle: { kind: "bicycle", main: "#0ea5e9", accent: "#f8fafc", rim: "#cbd5e1", helmet: "#facc15", jacket: "#f472b6" },
  tractor: { kind: "tractor", main: "#b91c1c", accent: "#fde047", rim: "#facc15", helmet: "#a16207", jacket: "#60a5fa" },
  wheelchair: { kind: "wheelchair", main: "#64748b", accent: "#f59e0b", rim: "#cbd5e1", helmet: "#f59e0b", jacket: "#fbbf24" },
  dibo: { kind: "walk", main: "#22c55e", accent: "#f8fafc", rim: "#e5e7eb", helmet: "#fde68a", jacket: "#34d399" },
  // the shop road's own
  ebike: { kind: "underbone", main: "#f8fafc", accent: "#14b8a6", rim: "#94a3b8", helmet: "#2dd4bf", extra: "#14b8a6", jacket: "#5eead4" },
  cbr150: { kind: "sport", main: "#dc2626", accent: "#1d4ed8", rim: "#f8fafc", helmet: "#f8fafc", jacket: "#ef4444" },
  r150: { kind: "sport", main: "#1e3a8a", accent: "#f8fafc", rim: "#93c5fd", helmet: "#60a5fa", jacket: "#93c5fd" },
  xsr155: { kind: "scrambler", main: "#9ca3af", accent: "#111827", rim: "#e5e7eb", helmet: "#4b5563", jacket: "#d6d3d1" },
  duke790: { kind: "naked", main: "#f97316", accent: "#111827", rim: "#fb923c", helmet: "#fdba74", jacket: "#fb923c" },
  cb650r: { kind: "naked", main: "#b91c1c", accent: "#1f2937", rim: "#fca5a5", helmet: "#f87171", jacket: "#fecaca" },
  trident660: { kind: "naked", main: "#e5e7eb", accent: "#dc2626", rim: "#d1d5db", helmet: "#f8fafc", jacket: "#e2e8f0" },
  monster821: { kind: "naked", main: "#ef4444", accent: "#fde047", rim: "#fca5a5", helmet: "#fde047", jacket: "#fca5a5" },
  mt09: { kind: "naked", main: "#1f2937", accent: "#06b6d4", rim: "#06b6d4", helmet: "#0e7490", jacket: "#67e8f9" },
  hayabusa: { kind: "sport", main: "#57534e", accent: "#d4af37", rim: "#a8a29e", helmet: "#d4af37", jacket: "#fcd34d" },
  goldwing: { kind: "cruiser", main: "#7f1d1d", accent: "#e5e7eb", rim: "#d1d5db", helmet: "#f8fafc", jacket: "#facc15" },
  wr155: { kind: "dirt", main: "#1d4ed8", accent: "#f8fafc", rim: "#d4d4d8", helmet: "#f8fafc", jacket: "#60a5fa" },
  z300: { kind: "naked", main: "#65a30d", accent: "#111827", rim: "#84cc16", helmet: "#a3e635", jacket: "#bef264" },
  rc390: { kind: "sport", main: "#f97316", accent: "#f8fafc", rim: "#fb923c", helmet: "#111827", jacket: "#fdba74" },
  ninja650: { kind: "sport", main: "#16a34a", accent: "#111827", rim: "#22c55e", helmet: "#4ade80", jacket: "#86efac" },
  cb500x: { kind: "adv", main: "#b91c1c", accent: "#f8fafc", rim: "#9ca3af", helmet: "#f8fafc", extra: "#1d4ed8", jacket: "#fca5a5" },
  speedtriple: { kind: "naked", main: "#111827", accent: "#facc15", rim: "#facc15", helmet: "#fde047", jacket: "#fef08a" },
};

/** The rider's head centre (local drawing units, before scaling), for things worn over it. */
const HEADS: Record<Kind, [number, number]> = {
  sport: [13, -51],
  underbone: [6, -57],
  naked: [-1, -60],
  scrambler: [-5, -62],
  cruiser: [-18, -53],
  adv: [-6, -70],
  dirt: [-3, -71],
  bobber: [-13, -55],
  bicycle: [8, -63],
  tractor: [-11, -65],
  wheelchair: [-11, -59],
  walk: [3, -63],
};
export const headOf = (bike: ArtBike): [number, number] => HEADS[BIKE_SPECS[bike].kind];

/** Wheels: centre x, radius (the centre sits at y = -r). */
export function wheelsOf(bike: ArtBike): { x: number; r: number }[] {
  switch (BIKE_SPECS[bike].kind) {
    case "cruiser":
      return [
        { x: -27, r: 12 },
        { x: 29, r: 12 },
      ];
    case "adv":
      return [
        { x: -25, r: 13 },
        { x: 26, r: 14 },
      ];
    case "wheelchair":
      return [
        { x: -8, r: 17 },
        { x: 20, r: 5 },
      ];
    case "dirt":
      return [
        { x: -26, r: 13 },
        { x: 27, r: 14 },
      ];
    case "bobber":
      return [
        { x: -26, r: 12 },
        { x: 27, r: 13 },
      ];
    case "bicycle":
      return [
        { x: -22, r: 13 },
        { x: 22, r: 13 },
      ];
    case "tractor":
      return [
        { x: -14, r: 20 },
        { x: 28, r: 10 },
      ];
    case "underbone":
      return [
        { x: -22, r: 11 },
        { x: 23, r: 11 },
      ];
    case "walk":
      // the feet
      return [
        { x: -4, r: 0 },
        { x: 4, r: 0 },
      ];
    default:
      return [
        { x: -25, r: 12 },
        { x: 25, r: 12 },
      ];
  }
}

const poly = (ctx: CanvasRenderingContext2D, pts: number[], fill: string) => {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
};
const line = (ctx: CanvasRenderingContext2D, pts: number[], color: string, width: number) => {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
};
const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
};

function wheel(ctx: CanvasRenderingContext2D, x: number, r: number, rim: string, spin: number, knobby = false, thin = false) {
  const y = -r;
  if (thin) {
    // a bicycle wheel: a thin tyre and many spokes
    ctx.beginPath();
    ctx.arc(x, y, r - 1.2, 0, Math.PI * 2);
    ctx.strokeStyle = "#0b0b0b";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = spin + (i * Math.PI) / 4;
      line(ctx, [x, y, x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)], rim, 0.7);
    }
    circle(ctx, x, y, 1.6, "#9ca3af");
    return;
  }
  circle(ctx, x, y, r, "#0b0b0b");
  if (knobby) {
    for (let i = 0; i < 12; i++) {
      const a = spin + (i * Math.PI) / 6;
      circle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.6, "#0b0b0b");
    }
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.66, 0, Math.PI * 2);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  const n = r > 8 ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const a = spin + (i * 2 * Math.PI) / n;
    line(ctx, [x, y, x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64], rim, 1.4);
  }
  circle(ctx, x, y, 2, "#9ca3af");
}

/** A rider: hip, shoulder, head, hand, knee, foot (local points). */
let noRider = false; // set while drawBike draws an empty ride
function rider(ctx: CanvasRenderingContext2D, p: Record<"hip" | "sh" | "head" | "hand" | "knee" | "foot", [number, number]>, s: Spec) {
  if (noRider) return;
  const edge = "rgba(255,255,255,0.85)"; // a thin light outline: the rider never melts into the dark
  const pants = "#64748b";
  // outlines first, then the colours on top
  line(ctx, [...p.hip, ...p.knee, ...p.foot], edge, 7);
  line(ctx, [...p.hip, ...p.sh], edge, 10);
  line(ctx, [...p.sh, ...p.hand], edge, 6);
  circle(ctx, p.head[0], p.head[1], 7.8, edge);
  line(ctx, [...p.hip, ...p.knee, ...p.foot], pants, 5); // leg
  circle(ctx, p.foot[0] + 1, p.foot[1], 2.6, "#292524"); // boot
  line(ctx, [...p.hip, ...p.sh], s.jacket, 8); // torso
  line(ctx, [...p.sh, ...p.hand], s.jacket, 4); // arm
  circle(ctx, p.hand[0], p.hand[1], 2, "#57534e"); // glove
  circle(ctx, p.head[0], p.head[1], 6.5, s.helmet); // helmet
  // visor, facing forward
  ctx.beginPath();
  ctx.arc(p.head[0] + 1.5, p.head[1] + 0.5, 4.2, -0.6, 0.9);
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineWidth = 3;
  ctx.stroke();
}

/**
 * Draw a ride at the current transform (origin on the ground, centre of the wheelbase).
 * `spin`: wheel angle (rad). `withRider: false`: the ride alone (its rider was knocked off).
 */
export function drawBike(ctx: CanvasRenderingContext2D, bike: ArtBike, spin: number, withRider = true) {
  noRider = !withRider;
  const s = BIKE_SPECS[bike];
  const [rw, fw] = wheelsOf(bike);
  ctx.save();
  // a faint light halo round every part: dark bikes (TFX, Rebel, Harley) still read on the road
  ctx.shadowColor = "rgba(255,255,255,0.45)";
  ctx.shadowBlur = 3;

  switch (s.kind) {
    case "sport": {
      line(ctx, [rw.x, -rw.r, -4, -16], "#52525b", 3.5); // swingarm
      line(ctx, [fw.x, -fw.r, 18, -34], "#a1a1aa", 3); // fork
      wheel(ctx, rw.x, rw.r, s.rim, spin);
      wheel(ctx, fw.x, fw.r, s.rim, spin);
      poly(ctx, [-6, -12, 12, -12, 14, -22, -4, -24], "#27272a"); // engine
      line(ctx, [-6, -13, -26, -20, -33, -24], "#71717a", 3); // exhaust
      poly(ctx, [-31, -33, -12, -29, 0, -36, 12, -38, 28, -31, 31, -22, 22, -14, -2, -13, -14, -20, -24, -25], s.main); // fairing
      poly(ctx, [-31, -33, -20, -30, -22, -27, -29, -29], s.accent); // tail
      poly(ctx, [6, -25, 24, -27, 28, -22, 8, -19], s.accent); // stripe
      poly(ctx, [19, -39, 27, -35, 24, -32, 18, -35], "#93c5fd"); // screen
      circle(ctx, 30, -27, 2, "#fef9c3"); // light
      rider(ctx, { hip: [-12, -33], sh: [6, -45], head: [13, -51], hand: [19, -38], knee: [2, -26], foot: [-6, -18] }, s);
      break;
    }
    case "underbone": {
      // a Vietnamese street racer: small wheels, low step-through frame, sharp front cowl
      line(ctx, [rw.x, -rw.r, -2, -15], "#52525b", 3.5); // swingarm
      line(ctx, [fw.x, -fw.r, 15, -36], "#d4d4d8", 2.6); // fork
      wheel(ctx, rw.x, rw.r, s.rim, spin);
      wheel(ctx, fw.x, fw.r, s.rim, spin);
      poly(ctx, [-6, -11, 8, -11, 9, -20, -4, -21], "#3f3f46"); // engine
      line(ctx, [-4, -11, -22, -15, -30, -21], "#a1a1aa", 3.2); // exhaust, raised
      poly(ctx, [-30, -31, -6, -28, 0, -24, -4, -20, -20, -20, -28, -24], s.main); // tail and side cover
      poly(ctx, [-28, -30, -14, -28, -16, -26, -27, -27], s.extra!); // red tail stripe
      poly(ctx, [-24, -33, -4, -31, -4, -28, -22, -29], "#111827"); // seat
      poly(ctx, [0, -24, 8, -26, 10, -18, 2, -16], s.main); // step-through spine
      poly(ctx, [8, -27, 18, -40, 27, -33, 24, -22, 12, -18], s.main); // front cowl
      poly(ctx, [12, -30, 20, -38, 22, -35, 15, -28], s.accent); // white flash
      poly(ctx, [18, -41, 24, -44, 27, -38, 22, -37], "#93c5fd"); // screen
      circle(ctx, 26, -30, 2, "#fef9c3"); // light
      rider(ctx, { hip: [-13, -34], sh: [1, -50], head: [6, -57], hand: [17, -40], knee: [4, -26], foot: [-3, -17] }, s);
      break;
    }
    case "naked": {
      line(ctx, [rw.x, -rw.r, -4, -17], "#52525b", 3.5);
      line(ctx, [fw.x, -fw.r, 18, -38], "#a1a1aa", 3);
      wheel(ctx, rw.x, rw.r, s.rim, spin);
      wheel(ctx, fw.x, fw.r, s.rim, spin);
      poly(ctx, [-8, -13, 12, -13, 14, -27, -6, -29], "#3f3f46"); // engine
      line(ctx, [-2, -24, 6, -20, 12, -22], "#18181b", 1.5); // fins
      if (s.extra === "z") {
        poly(ctx, [-10, -15, -24, -20, -26, -16, -12, -11], "#a1a1aa"); // twin silencers
        poly(ctx, [-10, -19, -24, -24, -26, -20, -12, -16], "#d4d4d8");
      } else line(ctx, [-6, -13, -22, -18, -28, -24], "#71717a", 3.5);
      poly(ctx, [-30, -37, -10, -32, -6, -28, -26, -28], s.accent === "#0b0f0c" ? "#111" : "#1f2937"); // seat
      poly(ctx, [-32, -38, -22, -33, -24, -31, -31, -34], s.main); // tail
      poly(ctx, [-8, -33, 2, -41, 14, -41, 20, -33, 10, -28, -4, -28], s.main); // tank
      poly(ctx, [2, -38, 14, -38, 16, -34, 6, -33], s.accent); // tank stripe
      poly(ctx, [19, -42, 27, -38, 26, -33, 19, -35], s.main); // headlight cowl
      circle(ctx, 25, -36, 1.6, "#a5f3fc");
      rider(ctx, { hip: [-14, -35], sh: [-4, -53], head: [-1, -60], hand: [17, -42], knee: [2, -30], foot: [-6, -18] }, s);
      break;
    }
    case "scrambler": {
      line(ctx, [rw.x, -rw.r, -4, -16], "#52525b", 3.5);
      line(ctx, [fw.x, -fw.r, 17, -38], "#a1a1aa", 3);
      wheel(ctx, rw.x, rw.r, s.rim, spin, true);
      wheel(ctx, fw.x, fw.r, s.rim, spin, true);
      poly(ctx, [-8, -13, 12, -13, 13, -27, -6, -28], "#3f3f46");
      line(ctx, [8, -15, -4, -24, -26, -27], "#d4d4d8", 3.5); // high pipe
      poly(ctx, [-32, -33, -2, -33, -2, -29, -30, -29], "#3b2f2a"); // flat seat
      poly(ctx, [-6, -33, 2, -40, 14, -39, 18, -33, 8, -29, -4, -29], s.main); // tank
      poly(ctx, [2, -37, 12, -37, 13, -34, 3, -34], s.accent);
      line(ctx, [14, -44, 22, -42], "#52525b", 2.5); // wide bars
      circle(ctx, 23, -36, 4, "#d4d4d8"); // round light
      circle(ctx, 23.5, -36, 2.4, "#fef9c3");
      rider(ctx, { hip: [-14, -36], sh: [-7, -55], head: [-5, -62], hand: [16, -44], knee: [3, -31], foot: [-5, -18] }, s);
      break;
    }
    case "cruiser": {
      line(ctx, [rw.x, -rw.r, -6, -14], "#52525b", 3.5);
      line(ctx, [fw.x, -fw.r, 16, -36], "#a1a1aa", 3); // raked fork
      wheel(ctx, rw.x, rw.r, s.rim, spin);
      wheel(ctx, fw.x, fw.r, s.rim, spin);
      poly(ctx, [-8, -11, 12, -11, 12, -24, -6, -24], "#3f3f46");
      line(ctx, [-6, -11, -28, -13, -36, -14], "#a1a1aa", 3.5); // low long pipe
      poly(ctx, [-34, -24, -27, -20, -14, -21, -10, -26, -22, -28], "#271c19"); // low seat
      poly(ctx, [-30, -30, -20, -26, -28, -22, -36, -24], s.main); // fender
      poly(ctx, [-8, -27, 0, -34, 14, -34, 16, -28, 6, -25], s.main); // tank
      line(ctx, [2, -31, 12, -31], s.accent, 2);
      line(ctx, [12, -44, 18, -42, 18, -37], "#71717a", 2.5); // pulled-back bars
      circle(ctx, 22, -32, 3.2, "#e7e5e4");
      rider(ctx, { hip: [-16, -26], sh: [-19, -46], head: [-18, -53], hand: [14, -40], knee: [6, -27], foot: [14, -15] }, s);
      break;
    }
    case "adv": {
      line(ctx, [rw.x, -rw.r, -4, -19], "#52525b", 4);
      line(ctx, [fw.x, -fw.r, 18, -42], "#d4d4d8", 3.5);
      wheel(ctx, rw.x, rw.r, s.rim, spin, true);
      wheel(ctx, fw.x, fw.r, s.rim, spin, true);
      poly(ctx, [-10, -15, 12, -15, 14, -29, -8, -31], "#52525b");
      circle(ctx, -2, -19, 5, "#9ca3af"); // boxer cylinder
      poly(ctx, [-38, -26, -24, -26, -24, -42, -38, -42], "#9ca3af"); // pannier
      line(ctx, [-38, -34, -24, -34], "#6b7280", 1.2);
      poly(ctx, [-30, -44, -6, -40, -4, -35, -28, -38], "#1f2937"); // seat
      poly(ctx, [-6, -38, 4, -48, 18, -46, 22, -37, 10, -32, -4, -33], s.main); // big tank
      poly(ctx, [2, -44, 16, -43, 18, -40, 4, -40], s.accent);
      poly(ctx, [4, -40, 18, -39, 19, -37, 5, -37], s.extra ?? s.accent);
      poly(ctx, [20, -52, 26, -50, 22, -42, 18, -44], "#bae6fd"); // tall screen
      poly(ctx, [24, -36, 32, -32, 26, -30], s.main); // beak
      rider(ctx, { hip: [-15, -44], sh: [-8, -63], head: [-6, -70], hand: [16, -49], knee: [2, -36], foot: [-6, -22] }, s);
      break;
    }
    case "dirt": {
      // trail bike: long travel, high fenders, knobbies
      line(ctx, [rw.x, -rw.r, -4, -20], "#52525b", 3.5);
      line(ctx, [fw.x, -fw.r, 19, -46], "#d4d4d8", 3.5);
      wheel(ctx, rw.x, rw.r, s.rim, spin, true);
      wheel(ctx, fw.x, fw.r, s.rim, spin, true);
      poly(ctx, [-6, -16, 10, -16, 11, -28, -4, -29], "#3f3f46"); // engine
      line(ctx, [6, -18, -6, -30, -26, -34], "#a1a1aa", 3); // pipe up under the seat
      poly(ctx, [-36, -44, -14, -40, -16, -37, -34, -40], s.main); // rear fender, swept up
      poly(ctx, [-26, -43, 2, -41, 2, -38, -24, -39], "#111"); // long flat seat
      poly(ctx, [-12, -40, -2, -40, -4, -30, -14, -32], s.accent); // side panel
      poly(ctx, [0, -40, 6, -46, 16, -45, 16, -40, 6, -36], s.main); // small tank
      poly(ctx, [20, -50, 30, -46, 27, -42, 18, -45], s.main); // high front fender
      poly(ctx, [17, -52, 23, -50, 21, -44, 16, -46], s.accent); // number plate
      line(ctx, [12, -52, 20, -50], "#3f3f46", 2.5); // bars
      rider(ctx, { hip: [-14, -46], sh: [-6, -64], head: [-3, -71], hand: [15, -52], knee: [2, -38], foot: [-6, -24] }, s);
      break;
    }
    case "bobber": {
      // low and mean: fat front tyre, peanut tank, V-twin, mini-ape bars
      line(ctx, [rw.x, -rw.r, -6, -14], "#3f3f46", 3.5);
      line(ctx, [fw.x, -fw.r, 16, -34], "#d4d4d8", 3.5);
      wheel(ctx, rw.x, rw.r, s.rim, spin);
      wheel(ctx, fw.x, fw.r, s.rim, spin);
      ctx.beginPath();
      ctx.arc(fw.x, -fw.r, fw.r, 0, Math.PI * 2);
      ctx.strokeStyle = "#0b0b0b";
      ctx.lineWidth = 3;
      ctx.stroke(); // fat tyre
      poly(ctx, [-8, -10, 12, -10, 12, -16, -8, -16], "#52525b"); // crankcase
      poly(ctx, [-6, -16, -1, -16, -6, -30, -11, -29], s.accent); // rear cylinder
      poly(ctx, [4, -16, 9, -16, 14, -29, 9, -30], s.accent); // front cylinder
      line(ctx, [-6, -11, -26, -14, -38, -12], "#d4d4d8", 3); // drag pipes
      line(ctx, [-6, -15, -26, -18, -38, -17], "#d4d4d8", 3);
      poly(ctx, [-20, -23, -12, -22, -8, -26, -18, -28], "#1c1917"); // solo seat
      poly(ctx, [-34, -26, -24, -24, -30, -20, -36, -21], s.main); // chopped fender
      poly(ctx, [-4, -27, 2, -33, 12, -33, 15, -28, 6, -25], s.main); // peanut tank
      line(ctx, [2, -30, 12, -30], s.extra ?? s.accent, 1.6);
      line(ctx, [14, -36, 16, -46, 21, -46], "#a1a1aa", 2.5); // mini apes
      circle(ctx, 22, -32, 3.2, "#e7e5e4");
      rider(ctx, { hip: [-16, -28], sh: [-14, -48], head: [-13, -55], hand: [19, -46], knee: [6, -28], foot: [16, -15] }, s);
      break;
    }
    case "bicycle": {
      // pedalling: the feet go round with the wheels
      wheel(ctx, rw.x, rw.r, s.rim, spin, false, true);
      wheel(ctx, fw.x, fw.r, s.rim, spin, false, true);
      const bb: [number, number] = [-2, -13]; // bottom bracket
      const seat: [number, number] = [-10, -36];
      const head: [number, number] = [15, -34];
      line(ctx, [rw.x, -rw.r, ...bb, ...seat, rw.x, -rw.r], s.main, 2.6); // rear triangle
      line(ctx, [...seat, ...head, ...bb], s.main, 2.6); // main triangle
      line(ctx, [...head, fw.x, -fw.r], "#a1a1aa", 2.4); // fork
      line(ctx, [seat[0] - 1, seat[1] - 2, seat[0] - 1, seat[1] - 4], "#52525b", 2);
      poly(ctx, [-16, -40, -4, -40, -5, -38, -15, -38], "#111"); // saddle
      line(ctx, [head[0], head[1], head[0] + 1, head[1] - 6, head[0] + 7, head[1] - 7], "#52525b", 2); // bars
      const crank = 6;
      const fx = bb[0] + Math.cos(spin) * crank;
      const fy = bb[1] + Math.sin(spin) * crank;
      line(ctx, [...bb, fx, fy], "#d4d4d8", 1.6);
      circle(ctx, bb[0], bb[1], 3.5, "#71717a"); // chainring
      // knee bends between the hip and the pedal
      const hip: [number, number] = [-10, -42];
      const kx = (hip[0] + fx) / 2 + 8;
      const ky = (hip[1] + fy) / 2 - 2;
      rider(ctx, { hip, sh: [2, -58], head: [8, -63], hand: [21, -42], knee: [kx, ky], foot: [fx, fy] }, s);
      break;
    }
    case "tractor": {
      // a farm tractor: big back wheel, small front, a stack puffing away
      wheel(ctx, rw.x, rw.r, s.rim, spin, true);
      wheel(ctx, fw.x, fw.r, s.rim, spin * 2, true);
      ctx.beginPath();
      ctx.arc(rw.x, -rw.r, rw.r + 3, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = s.main;
      ctx.lineWidth = 4;
      ctx.stroke(); // fender over the big wheel
      poly(ctx, [0, -14, 36, -14, 36, -32, 4, -34], s.main); // hood
      line(ctx, [8, -22, 32, -22], "#7f1d1d", 1.2);
      line(ctx, [8, -26, 32, -26], "#7f1d1d", 1.2);
      poly(ctx, [34, -30, 38, -30, 38, -18, 34, -18], "#d4d4d8"); // grille
      line(ctx, [24, -34, 24, -50], "#27272a", 3); // exhaust stack
      circle(ctx, 25 + Math.sin(spin) * 1.5, -54, 3 + Math.sin(spin * 2) * 0.8, "rgba(120,113,108,0.8)"); // puff
      poly(ctx, [-20, -36, -4, -36, -4, -32, -20, -32], "#1c1917"); // seat
      line(ctx, [-20, -36, -22, -48], "#1c1917", 3); // backrest
      line(ctx, [4, -36, 8, -44], "#27272a", 2); // steering column
      line(ctx, [4, -45, 12, -43], "#27272a", 3); // wheel
      rider(ctx, { hip: [-14, -38], sh: [-12, -58], head: [-11, -65], hand: [8, -44], knee: [4, -38], foot: [6, -22] }, s);
      break;
    }
    case "wheelchair": {
      // a big wheel, a small caster, a frame and someone very determined
      wheel(ctx, rw.x, rw.r, s.rim, spin);
      ctx.beginPath();
      ctx.arc(rw.x, -rw.r, rw.r + 2, 0, Math.PI * 2);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.2;
      ctx.stroke(); // push rim
      wheel(ctx, fw.x, fw.r, s.rim, spin * 2);
      line(ctx, [-16, -28, 10, -28, 16, -12, 22, -12], s.main, 3); // seat, footrest
      line(ctx, [-16, -28, -20, -52, -26, -54], s.main, 3); // backrest, handle
      line(ctx, [10, -28, fw.x, -fw.r - 4], s.main, 2.5);
      poly(ctx, [-16, -30, 8, -30, 8, -26, -16, -26], s.accent); // cushion
      rider(ctx, { hip: [-10, -32], sh: [-12, -52], head: [-11, -59], hand: [-6, -30], knee: [10, -33], foot: [18, -16] }, s);
      break;
    }
    case "walk": {
      // on foot: a brisk walker with a backpack and a cap (no ride to fall off: knocked away, nothing stays)
      if (noRider) break;
      const edge = "rgba(255,255,255,0.85)";
      const step = Math.sin(spin * 0.9);
      const legs: [number, number, number, number][] = [
        [step * 9, -16, step * 13, 0],
        [-step * 9, -16, -step * 13, 0],
      ];
      for (const [kx, ky, fx, fy] of legs) line(ctx, [0, -34, kx, ky, fx, fy], edge, 7);
      for (const [kx, ky, fx, fy] of legs) {
        line(ctx, [0, -34, kx, ky, fx, fy], "#475569", 5);
        circle(ctx, fx + 2, fy - 1.5, 2.8, "#f8fafc"); // sneakers
      }
      poly(ctx, [-12, -56, -4, -58, -4, -38, -12, -40], s.main); // backpack
      line(ctx, [0, -34, 2, -56], edge, 10);
      line(ctx, [0, -34, 2, -56], s.jacket, 8);
      line(ctx, [2, -54, 2 - step * 9, -40, 6 - step * 10, -32], edge, 6);
      line(ctx, [2, -54, 2 - step * 9, -40, 6 - step * 10, -32], s.jacket, 4); // swinging arm
      circle(ctx, 3, -63, 7.8, edge);
      circle(ctx, 3, -63, 6.6, "#f3c9a6");
      poly(ctx, [-4, -65, 10, -65, 15, -66, 10, -71, -2, -71], "#16a34a"); // cap
      circle(ctx, 6.5, -63, 1.1, "#1c1917");
      break;
    }
  }
  ctx.restore();
  noRider = false;
}

/** A ride's rider alone, curled up mid-air (origin at the hip), for when they fly off. */
export function drawRider(ctx: CanvasRenderingContext2D, bike: ArtBike) {
  ctx.save();
  ctx.shadowColor = "rgba(255,255,255,0.45)";
  ctx.shadowBlur = 3;
  rider(ctx, { hip: [0, 0], sh: [4, -18], head: [6, -26], hand: [16, -14], knee: [12, 4], foot: [4, 14] }, BIKE_SPECS[bike]);
  ctx.restore();
}

/**
 * Kim Anh, standing on the road facing the ride (origin at her feet, ≈ 90 units tall): hair in a bun,
 * a fluffy white scarf up to her nose, a black puffer vest, black shorts and tights, red nails.
 * `punch` 0…1: her fist going out. `face`: her photo, worn as a big round head (the drawn face otherwise).
 */
export function drawKimAnh(ctx: CanvasRenderingContext2D, punch = 0, face?: HTMLImageElement | null) {
  const photo = !!face && face.complete && face.naturalWidth > 0;
  const edge = "rgba(255,255,255,0.8)";
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // legs in dark tights, little black boots
  line(ctx, [-3, -32, -5, -2], edge, 6.5);
  line(ctx, [3, -32, 4, -2], edge, 6.5);
  line(ctx, [-3, -32, -5, -2], "#3f3f46", 4.5);
  line(ctx, [3, -32, 4, -2], "#3f3f46", 4.5);
  poly(ctx, [-9, 0, -2, 0, -2, -4, -8, -4], "#0a0a0a");
  poly(ctx, [0, 0, 7, 0, 7, -4, 1, -4], "#0a0a0a");
  // shorts
  poly(ctx, [-8, -30, 8, -30, 8, -38, -8, -38], "#18181b");
  // the puffer vest, outlined so it shows on the dark road
  ctx.beginPath();
  ctx.roundRect(-10, -66, 20, 30, 5);
  ctx.fillStyle = "#111113";
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const y of [-58, -50, -42]) line(ctx, [-9, y, 9, y], "#3f3f46", 1.2);
  line(ctx, [-1, -65, -1, -37], "#52525b", 1); // zip
  // the scarf's long end, with its fringe
  poly(ctx, [-7, -64, -1, -64, -2, -34, -8, -34], "#f8fafc");
  for (let i = 0; i < 4; i++) line(ctx, [-7.5 + i * 1.8, -34, -8 + i * 1.8, -28], "#f1f5f9", 1.4);
  if (photo) {
    // her photo as the head, a little big, cartoon-style; the scarf stays round her neck
    const r = 15;
    const cy = -82;
    const side = Math.min(face.naturalWidth, face.naturalHeight);
    circle(ctx, 0, cy, r + 1.8, "#f8fafc");
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(face, (face.naturalWidth - side) / 2, (face.naturalHeight - side) / 2, side, side, -r, cy - r, r * 2, r * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(-1, -65, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
  } else {
    // head, hair and bun
    circle(ctx, 0, -76, 9.6, edge);
    circle(ctx, 0, -76, 8.6, "#f3c9a6");
    ctx.beginPath();
    ctx.arc(0, -76, 9, Math.PI * 1.08, Math.PI * 0.42);
    ctx.closePath();
    ctx.fillStyle = "#0f0f0f";
    ctx.fill();
    circle(ctx, 6, -86, 4.6, "#0f0f0f");
    // smiling eye, facing the ride
    ctx.beginPath();
    ctx.arc(-4.5, -77, 1.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // the fluffy scarf, up over her nose
    ctx.beginPath();
    ctx.ellipse(-1, -67, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // the arm: holding up the scarf, or a punch
  const sx = -5;
  const sy = -60;
  const hx = punch > 0 ? sx - 8 - 30 * punch : photo ? -12 : -9;
  const hy = punch > 0 ? sy - 2 : photo ? -56 : -68;
  line(ctx, [sx, sy, hx, hy], edge, 6);
  line(ctx, [sx, sy, hx, hy], "#111113", 4.5);
  circle(ctx, hx, hy, punch > 0 ? 4 : 2.6, "#f3c9a6");
  circle(ctx, hx - (punch > 0 ? 3 : 1.4), hy - 1, 1.3, "#dc2626"); // red nails
  ctx.restore();
}

/**
 * Vinh, standing on the road facing the ride (origin at his feet): a white tee, dark jeans, black riding
 * gloves and a cap on backwards. `punch` 0…1: his fist going out. `face`: his photo as a big round head.
 */
export function drawVinh(ctx: CanvasRenderingContext2D, punch = 0, face?: HTMLImageElement | null) {
  const edge = "rgba(255,255,255,0.8)";
  const photo = !!face && face.complete && face.naturalWidth > 0;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // jeans and sneakers
  line(ctx, [-4, -36, -5, -2], edge, 8);
  line(ctx, [4, -36, 4, -2], edge, 8);
  line(ctx, [-4, -36, -5, -2], "#1e3a8a", 6);
  line(ctx, [4, -36, 4, -2], "#1e3a8a", 6);
  poly(ctx, [-10, 0, -1, 0, -1, -4, -9, -4], "#f8fafc");
  poly(ctx, [0, 0, 9, 0, 9, -4, 1, -4], "#f8fafc");
  // the white tee
  ctx.beginPath();
  ctx.roundRect(-11, -68, 22, 34, 5);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (photo) {
    const r = 15;
    const cy = -84;
    const side = Math.min(face.naturalWidth, face.naturalHeight);
    circle(ctx, 0, cy, r + 1.8, "#f8fafc");
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(face, (face.naturalWidth - side) / 2, (face.naturalHeight - side) / 2, side, side, -r, cy - r, r * 2, r * 2);
    ctx.restore();
  } else {
    circle(ctx, 0, -78, 9.6, edge);
    circle(ctx, 0, -78, 8.6, "#f0c19c");
    // cap on backwards: the peak sticks out behind
    ctx.beginPath();
    ctx.arc(0, -79, 9, Math.PI, 0);
    ctx.fillStyle = "#111";
    ctx.fill();
    poly(ctx, [6, -82, 16, -80, 16, -78, 6, -79], "#111");
    circle(ctx, -4.5, -78, 1.2, "#1c1917");
  }
  // the arm in a black glove: down, or a punch
  const sx = -6;
  const sy = -62;
  const hx = punch > 0 ? sx - 8 - 30 * punch : -8;
  const hy = punch > 0 ? sy - 2 : -42;
  line(ctx, [sx, sy, hx, hy], edge, 6);
  line(ctx, [sx, sy, (sx + hx) / 2, (sy + hy) / 2], "#f8fafc", 4.5); // sleeve
  line(ctx, [(sx + hx) / 2, (sy + hy) / 2, hx, hy], "#f0c19c", 4);
  circle(ctx, hx, hy, punch > 0 ? 4.6 : 3, "#0a0a0a"); // glove
  ctx.restore();
}
