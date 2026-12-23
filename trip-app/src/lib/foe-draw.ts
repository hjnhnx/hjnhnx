/**
 * The foes drawn by hand (in place of their emoji): each in a 32-unit box centred on (0, 0), facing left, its feet near
 * y = 13; `f` (0–3): the step of its walk (legs, wheels, wings, the ghost's hem, the bell's swing). The game draws each
 * (kind, size, step) once into a little picture and reuses it.
 */
export type ModelKind = "ga" | "cho" | "muoi" | "trau" | "xeben" | "gio" | "ma" | "cub" | "lead" | "noti" | "bo" | "khunglong";
export const FOE_MODEL = new Set<string>(["ga", "cho", "muoi", "trau", "xeben", "gio", "ma", "cub", "lead", "noti", "bo", "khunglong"]);

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function ell(c: C, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fill();
}
function dot(c: C, x: number, y: number, r: number, fill: string) {
  ell(c, x, y, r, r, fill);
}
function line(c: C, pts: number[], w: number, stroke: string) {
  c.strokeStyle = stroke;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}
function poly(c: C, pts: number[], fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
}
function eye(c: C, x: number, y: number, r: number) {
  dot(c, x, y, r, "#111827");
  dot(c, x - r * 0.35, y - r * 0.35, r * 0.4, "#fff");
}
/** A leg from the hip (x, y), `len` long, swung by `a` (radians, + forward = to the left). */
function leg(c: C, x: number, y: number, len: number, a: number, w: number, col: string, hoof?: string) {
  const fx = x - Math.sin(a) * len;
  const fy = y + Math.cos(a) * len;
  line(c, [x, y, fx, fy], w, col);
  if (hoof) line(c, [fx, fy - w * 0.3, fx - w * 0.15, fy], w * 1.05, hoof);
}
/** A wheel: tyre, rim, spokes turned by the step. */
function wheel(c: C, x: number, y: number, r: number, f: number, rim = "#d1d5db") {
  dot(c, x, y, r, "#111827");
  dot(c, x, y, r * 0.62, rim);
  c.strokeStyle = "#6b7280";
  c.lineWidth = r * 0.14;
  c.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI - (f * Math.PI) / 6;
    c.moveTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
    c.lineTo(x - Math.cos(a) * r * 0.6, y - Math.sin(a) * r * 0.6);
  }
  c.stroke();
  dot(c, x, y, r * 0.2, "#374151");
}
/** The leg swing of a four-legged walk at step f: front and back pairs out of step. */
const SWING = [0.42, 0, -0.42, 0];

/** A rider seated on a bike, facing left: hip at (hx, hy), hands at (gx, gy). */
function rider(c: C, hx: number, hy: number, gx: number, gy: number, top: string, helmet: string, f: number) {
  // the leg: to the footrest
  line(c, [hx, hy, hx - 5, hy + 2.5, hx - 5.5, hy + 8 + (f % 2) * 0.3], 2.6, "#1f2937");
  // the body, leaning in
  line(c, [hx, hy, hx - 3.5, hy - 9], 4.4, top);
  // the arm to the bars
  line(c, [hx - 3, hy - 8, gx, gy], 1.8, top);
  dot(c, gx, gy, 1, "#fcd9b6");
  // head and helmet
  dot(c, hx - 4.5, hy - 12.5, 3.1, "#fcd9b6");
  c.fillStyle = helmet;
  c.beginPath();
  c.arc(hx - 4.3, hy - 13, 3.5, Math.PI * 0.95, Math.PI * 2.1);
  c.closePath();
  c.fill();
  line(c, [hx - 7.6, hy - 12.6, hx - 8.6, hy - 12.2], 1, helmet);
  dot(c, hx - 6.6, hy - 12, 0.55, "#111827");
}

function ga(c: C, f: number) {
  // a rooster: red-orange, a dark sickle tail, a red comb
  const s = SWING[f] * 1.2;
  leg(c, 0, 5, 8, s, 1.4, "#f59e0b");
  leg(c, 3, 5, 8, -s, 1.4, "#f59e0b");
  for (const [x, a] of [
    [0, s],
    [3, -s],
  ]) {
    const fx = x - Math.sin(a) * 8;
    line(c, [fx + 1.5, 13, fx - 2.2, 13], 1.1, "#f59e0b");
  }
  line(c, [8, -1, 12, -9, 15, -12], 2.6, "#14532d");
  line(c, [8, 0, 14, -5, 17, -6], 2.4, "#1f2937");
  line(c, [7, 0, 11, -11, 12, -14], 2, "#166534");
  ell(c, 2, 0, 9, 6.6, "#c2410c", -0.15);
  ell(c, 4, 0, 6, 3.8, "#9a3412", -0.3);
  line(c, [1, 1, 7, 2], 0.8, "#7c2d12");
  ell(c, -5.5, -5.5, 4.2, 6, "#f59e0b", 0.3);
  dot(c, -7, -10, 4, "#f59e0b");
  for (const [x, y] of [
    [-9.5, -13.6],
    [-7.3, -14.8],
    [-5, -14],
  ])
    dot(c, x, y, 1.9, "#dc2626");
  poly(c, [-10.5, -11.2, -14.4, -9.6, -10.6, -8.4], "#facc15");
  ell(c, -10.2, -6.6, 1.3, 2, "#dc2626");
  eye(c, -8.4, -10.8, 1.05);
}

function cho(c: C, f: number) {
  // a stray: tan, a curled tail, one ear up
  const s = SWING[f];
  for (const [x, a] of [
    [-8, s],
    [-5, -s],
    [6, -s],
    [9, s],
  ])
    leg(c, x, 2, 10.5, a, 2.5, x === -5 || x === 9 ? "#92400e" : "#b45309", "#451a03");
  const wag = [0, 1.5, 0, -1.5][f];
  line(c, [10, -2, 14, -6 + wag, 13 + wag * 0.5, -10], 2.4, "#d97706");
  ell(c, 1, -1, 11, 6, "#d97706");
  ell(c, 0, 2.6, 7.5, 2.5, "#fcd34d");
  ell(c, -8, -5, 4.2, 5, "#d97706", 0.4);
  ell(c, -11, -8.5, 5, 4.4, "#d97706");
  ell(c, -15.3, -6.8, 3.2, 2.2, "#fcd34d");
  dot(c, -18, -7.4, 1.2, "#1c1917");
  line(c, [-17.2, -5.2, -14.5, -4.8], 0.7, "#7c2d12");
  poly(c, [-10.4, -11.6, -7.4, -16, -7.6, -10.2], "#92400e");
  eye(c, -12.6, -9.6, 1);
}

function muoi(c: C, f: number) {
  // a striped mosquito: long legs, a long beak, glassy wings beating
  const up = f % 2 ? -0.7 : -0.25;
  for (const [x, a, l] of [
    [-3, -0.2, 13],
    [0, 0.25, 13],
    [3, 0.6, 14],
  ]) {
    line(c, [x, 1, x - Math.sin(a) * 6, 7, x - Math.sin(a) * l, 13], 0.8, "#1f2937");
    line(c, [x + 0.5, 1, x + 3 + Math.sin(a) * 4, 7, x + 4 + Math.sin(a) * 7, 13], 0.8, "#1f2937");
  }
  ell(c, 5.5, -0.5, 8, 2.8, "#1f2937", 0.28);
  c.strokeStyle = "#f8fafc";
  c.lineWidth = 0.9;
  c.beginPath();
  for (const x of [3, 6, 9]) {
    c.moveTo(x, -3 + (x - 3) * 0.28);
    c.lineTo(x - 0.6, 2.2 + (x - 3) * 0.28);
  }
  c.stroke();
  dot(c, -2, -1.5, 3.4, "#374151");
  dot(c, -6, -1.6, 2.4, "#1f2937");
  dot(c, -6.6, -2.2, 1.2, "#ef4444");
  line(c, [-8, -0.6, -15.5, 3.5], 0.8, "#111827");
  ell(c, 2, -6, 8, 2.6, "rgba(226,232,240,0.75)", up);
  ell(c, 4, -5, 7, 2.3, "rgba(203,213,225,0.6)", up + 0.3);
}

function trau(c: C, f: number) {
  // a water buffalo: slate grey, swept-back horns
  const s = SWING[f] * 0.8;
  for (const [x, a] of [
    [-9, s],
    [-5.5, -s],
    [6, -s],
    [10, s],
  ])
    leg(c, x, 3, 10, a, 3.6, x === -5.5 || x === 10 ? "#334155" : "#475569", "#0f172a");
  line(c, [12, -3, 14.5, 3, 14.5, 6], 1, "#334155");
  dot(c, 14.5, 7, 1.4, "#1e293b");
  ell(c, 1.5, -1, 13, 8, "#475569");
  ell(c, 3, -5, 8, 2, "rgba(148,163,184,0.25)");
  ell(c, -11.5, -2, 5, 5.6, "#475569");
  ell(c, -14.5, 1.6, 3.4, 2.7, "#94a3b8");
  dot(c, -16.3, 1.2, 0.6, "#1e293b");
  ell(c, -8.2, -5, 2.6, 1.4, "#334155", -0.5);
  // the horns: two long crescents swept back over the neck (the far one darker), dark at the tips
  for (const [dx, col, w] of [
    [2, "#a8a29e", 2.2],
    [0, "#e7e5e4", 2.8],
  ] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = "round";
    c.beginPath();
    c.arc(-6 + dx, -7.5, 5.6, Math.PI * 1.02, Math.PI * 1.78);
    c.stroke();
  }
  line(c, [-2.6, -11.8, -1.6, -11.2], 2, "#57534e");
  eye(c, -13, -3.4, 1);
}

function xeben(c: C, f: number) {
  // a dump truck: a blue cab, a yellow bed heaped with earth, three wheels
  poly(c, [-6, -8, 15, -11, 15, 4, -6, 4], "#f59e0b");
  c.strokeStyle = "#b45309";
  c.lineWidth = 0.9;
  c.beginPath();
  for (const x of [0, 5, 10]) {
    c.moveTo(x, -9.3 - x * 0.12);
    c.lineTo(x, 4);
  }
  c.stroke();
  c.fillStyle = "#78350f";
  c.beginPath();
  c.moveTo(-5, -8);
  c.quadraticCurveTo(5, -18, 14.5, -11);
  c.closePath();
  c.fill();
  dot(c, 3, -12, 1.2, "#a16207");
  dot(c, 8, -12.5, 1, "#57534e");
  c.fillStyle = "#374151";
  c.fillRect(-16, 3, 32, 3);
  c.fillStyle = "#2563eb";
  c.beginPath();
  c.roundRect(-16.5, -9, 10.5, 13, [3, 1, 0, 1]);
  c.fill();
  c.fillStyle = "#bae6fd";
  c.beginPath();
  c.roundRect(-15.5, -7.6, 6.5, 5, 1.2);
  c.fill();
  line(c, [-13, -7.2, -14.6, -3.4], 0.7, "rgba(255,255,255,0.8)");
  dot(c, -16.2, 0.6, 1.2, "#fde047");
  c.fillStyle = "#1e293b";
  c.fillRect(-17.2, 2.4, 2.4, 2);
  line(c, [-6, -9, -6, -14], 1.3, "#6b7280");
  for (const x of [-10.5, 5, 10.5]) wheel(c, x, 8.6, 4.2, f, "#9ca3af");
}

function gio(c: C) {
  // a whirlwind seen from above: two dusty arms round a dark eye (the game spins it)
  for (const [col, w, off] of [
    ["rgba(148,163,184,0.85)", 3.4, 0],
    ["rgba(226,232,240,0.9)", 2.2, Math.PI],
  ] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = "round";
    c.beginPath();
    for (let th = 0; th <= Math.PI * 3.2; th += 0.15) {
      const r = 1.5 + th * 1.35;
      const x = Math.cos(th + off) * r;
      const y = Math.sin(th + off) * r * 0.85;
      if (th === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  dot(c, 0, 0, 2.2, "#475569");
  for (const [x, y] of [
    [9, -7],
    [-11, 5],
    [4, 11],
  ])
    dot(c, x, y, 1, "rgba(214,195,160,0.9)");
}

function ma(c: C, f: number) {
  // a sheet ghost: a wavy hem rippling, round eyes, an "o" of a mouth
  const ph = (f / 4) * TAU;
  c.fillStyle = "rgba(199,210,254,0.28)";
  c.beginPath();
  c.ellipse(0, 0, 13.5, 15, 0, 0, TAU);
  c.fill();
  c.fillStyle = "#f8fafc";
  c.beginPath();
  c.moveTo(-10, 9);
  c.lineTo(-10, -3);
  c.arc(0, -3, 10, Math.PI, 0);
  c.lineTo(10, 9);
  for (let k = 0; k < 4; k++) {
    const x0 = 10 - k * 5;
    const bump = 3 + Math.sin(ph + k * 1.6) * 1.4;
    c.quadraticCurveTo(x0 - 2.5, 9 + bump, x0 - 5, 9);
  }
  c.closePath();
  c.fill();
  ell(c, 4, 1, 4, 7, "rgba(203,213,225,0.5)");
  ell(c, -11, 1, 2.4, 1.6, "#f8fafc", -0.5);
  ell(c, -4.5, -4, 1.8, 2.6, "#111827");
  ell(c, 1.5, -4, 1.8, 2.6, "#111827");
  dot(c, -5, -5, 0.6, "#fff");
  dot(c, 1, -5, 0.6, "#fff");
  ell(c, -1.8, 2, 1.5, 2, "#1f2937");
  ell(c, -7, -0.5, 1.4, 0.9, "rgba(244,114,182,0.6)");
}

function cub(c: C, f: number) {
  // a Honda Cub: red body, white leg shield, a rider in a blue shirt and yellow helmet
  wheel(c, -10, 9, 4.4, f);
  wheel(c, 10, 9, 4.4, f);
  line(c, [-10, 9, -8, -5], 1.4, "#9ca3af");
  c.fillStyle = "#dc2626";
  c.beginPath();
  c.moveTo(-6, 4);
  c.quadraticCurveTo(0, 6.5, 6, 4.5);
  c.lineTo(13, 3);
  c.lineTo(13, -1);
  c.quadraticCurveTo(6, -2, 2, 2);
  c.closePath();
  c.fill();
  c.fillStyle = "#f5f5f4";
  c.beginPath();
  c.moveTo(-8.5, -4);
  c.quadraticCurveTo(-4, -3, -4.5, 5);
  c.lineTo(-7.5, 6);
  c.quadraticCurveTo(-9, 1, -8.5, -4);
  c.fill();
  c.fillStyle = "#111827";
  c.beginPath();
  c.roundRect(2, -3.8, 9, 2.6, 1.2);
  c.fill();
  line(c, [10, -1.2, 14, -1.6], 1, "#6b7280");
  line(c, [-9.5, -6.5, -6.5, -6.5], 1.3, "#374151");
  dot(c, -10, -5.5, 1.8, "#f5f5f4");
  dot(c, -10.6, -5.5, 1.1, "#fde047");
  rider(c, 4.5, -4, -7.2, -6.6, "#3b82f6", "#facc15", f);
}

function lead(c: C, f: number) {
  // a Honda Lead scooter: a pearl body with a red stripe, small wheels, a rider in a pink sun jacket
  wheel(c, -10, 9.5, 3.6, f);
  wheel(c, 9.5, 9.5, 3.6, f);
  c.fillStyle = "#f1f5f9";
  c.beginPath();
  c.moveTo(-9, -6);
  c.quadraticCurveTo(-5, -5, -5.5, 4);
  c.lineTo(3, 5);
  c.quadraticCurveTo(5, -1, 13, -1);
  c.quadraticCurveTo(15.5, 3, 13, 7);
  c.lineTo(-8, 7);
  c.quadraticCurveTo(-11, 1, -9, -6);
  c.fill();
  line(c, [-7, 3, 12.5, 3.2], 1.2, "#dc2626");
  c.fillStyle = "#111827";
  c.beginPath();
  c.roundRect(3, -3.6, 10, 2.8, 1.3);
  c.fill();
  line(c, [-9.5, -7.5, -6.5, -7.5], 1.3, "#374151");
  dot(c, -9.6, -5.8, 1.9, "#f1f5f9");
  dot(c, -10.2, -5.8, 1.1, "#fde047");
  line(c, [13, 0.5, 14.8, 0.5], 1.2, "#ef4444");
  rider(c, 6, -3.8, -7.2, -7.6, "#f472b6", "#ec4899", f);
}

function noti(c: C, f: number) {
  // a notification: a golden bell ringing, a red badge, speed lines behind
  const sw = [0.28, 0, -0.28, 0][f];
  c.strokeStyle = "rgba(186,230,253,0.85)";
  c.lineWidth = 1.4;
  c.lineCap = "round";
  c.beginPath();
  for (const y of [-5, 0, 5]) {
    c.moveTo(11, y);
    c.lineTo(16 + Math.abs(y) * 0.2, y);
  }
  c.stroke();
  c.save();
  c.translate(0, -9);
  c.rotate(sw);
  c.fillStyle = "#facc15";
  c.beginPath();
  c.moveTo(-9, 15);
  c.quadraticCurveTo(-7, 12, -7, 6);
  c.quadraticCurveTo(-7, -1, 0, -1);
  c.quadraticCurveTo(7, -1, 7, 6);
  c.quadraticCurveTo(7, 12, 9, 15);
  c.closePath();
  c.fill();
  ell(c, -2.5, 4, 1.6, 4, "rgba(255,255,255,0.55)", 0.2);
  c.fillStyle = "#ca8a04";
  c.fillRect(-9.5, 14.5, 19, 2);
  dot(c, 0, 18.5, 2.4, "#ca8a04");
  dot(c, 0, -1.8, 1.6, "#ca8a04");
  c.restore();
  dot(c, 6.5, -9.5, 4.4, "#ef4444");
  c.fillStyle = "#fff";
  c.font = "bold 6.5px sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("1", 6.5, -9.2);
}

function bo(c: C, f: number) {
  // the cow boss: black and white patches, a pink nose, a bell on a red strap
  const s = SWING[f] * 0.8;
  for (const [x, a] of [
    [-9, s],
    [-5.5, -s],
    [6, -s],
    [10, s],
  ])
    leg(c, x, 3, 10, a, 3.3, x === -5.5 || x === 10 ? "#e7e5e4" : "#fafaf9", "#292524");
  line(c, [12, -3, 14.5, 3, 14.6, 6.5], 1, "#e7e5e4");
  dot(c, 14.6, 7.5, 1.5, "#1c1917");
  ell(c, 6, 6.5, 3.4, 2.2, "#f9a8d4");
  c.save();
  c.beginPath();
  c.ellipse(1.5, -1, 13, 8, 0, 0, TAU);
  c.fillStyle = "#fafaf9";
  c.fill();
  c.clip();
  ell(c, 6, -5, 6, 4.5, "#1c1917", 0.4);
  ell(c, -4, 3, 4.5, 3.5, "#1c1917", -0.3);
  ell(c, 12, 3, 3.5, 4, "#1c1917");
  c.restore();
  ell(c, -11.5, -2.5, 5, 5.8, "#fafaf9");
  ell(c, -10, -5.5, 3, 2.6, "#1c1917");
  ell(c, -14.3, 1.6, 3.7, 2.9, "#f9a8d4");
  dot(c, -16, 1.2, 0.6, "#9d174d");
  dot(c, -13.4, 1.6, 0.6, "#9d174d");
  ell(c, -7.6, -6, 2.8, 1.4, "#fafaf9", -0.5);
  line(c, [-12.5, -7.5, -13.6, -10.5], 1.5, "#fef3c7");
  line(c, [-9.5, -7.8, -8.4, -10.8], 1.5, "#fef3c7");
  eye(c, -13, -3.8, 1.05);
  line(c, [-10, 2.6, -8, 4.8], 1.4, "#dc2626");
  c.fillStyle = "#facc15";
  c.beginPath();
  c.moveTo(-9.8, 5);
  c.lineTo(-7.2, 5);
  c.lineTo(-6.6, 8.6);
  c.lineTo(-10.4, 8.6);
  c.closePath();
  c.fill();
  dot(c, -8.5, 9, 0.8, "#a16207");
}

function khunglong(c: C, f: number) {
  // the T-rex: green, a ridge of spikes, a big jaw with teeth, little arms, two heavy legs
  const s = [0.45, 0, -0.45, 0][f];
  leg(c, 2, 2, 11, -s, 4.6, "#4d7c0f");
  line(c, [2 - Math.sin(-s) * 11, 13, -1.5 - Math.sin(-s) * 11, 13.2], 2.2, "#365314");
  line(c, [6, -2, 13, 0, 17.5, 4], 5.2, "#65a30d");
  line(c, [15, 2.5, 17.8, 4.4], 2.4, "#65a30d");
  ell(c, 1, -2, 9.5, 7.5, "#65a30d", -0.35);
  ell(c, 0, 1.5, 6.5, 4, "#d9f99d", -0.3);
  for (let k = 0; k < 6; k++) {
    const x = -6 + k * 3.6;
    const y = -9.5 + k * 1.6;
    poly(c, [x - 1.6, y + 1.6, x, y - 2.2, x + 1.6, y + 1.6], "#3f6212");
  }
  leg(c, -2, 2, 11, s, 4.6, "#65a30d");
  line(c, [-2 - Math.sin(s) * 11, 13, -5.5 - Math.sin(s) * 11, 13.2], 2.2, "#4d7c0f");
  // the head: the jaw a little open, teeth showing
  c.fillStyle = "#65a30d";
  c.beginPath();
  c.moveTo(-5, -6);
  c.quadraticCurveTo(-6, -14.5, -13, -13.5);
  c.lineTo(-18, -11);
  c.quadraticCurveTo(-18.5, -8.5, -16, -8);
  c.lineTo(-7, -6.5);
  c.closePath();
  c.fill();
  c.fillStyle = "#4d7c0f";
  c.beginPath();
  c.moveTo(-6.5, -5.5);
  c.lineTo(-16.5, -6.4);
  c.quadraticCurveTo(-16, -3.8, -9, -3);
  c.closePath();
  c.fill();
  c.fillStyle = "#7f1d1d";
  c.beginPath();
  c.moveTo(-15.5, -7.8);
  c.lineTo(-7, -6.6);
  c.lineTo(-15.5, -6.3);
  c.closePath();
  c.fill();
  for (let k = 0; k < 4; k++) {
    poly(c, [-15.5 + k * 2, -8, -14.7 + k * 2, -6.6, -13.9 + k * 2, -8], "#fff");
    poly(c, [-15 + k * 2, -6.3, -14.2 + k * 2, -7.4, -13.4 + k * 2, -6.2], "#fff");
  }
  dot(c, -11.5, -11.6, 1.6, "#facc15");
  dot(c, -11.8, -11.6, 0.8, "#111827");
  line(c, [-13.5, -13.6, -10, -13], 0.9, "#365314");
  dot(c, -17, -11.2, 0.5, "#1a2e05");
  line(c, [-6.5, 0, -9, 2.5, -10, 2], 1.6, "#4d7c0f");
}

const DRAW: Record<ModelKind, (c: C, f: number) => void> = { ga, cho, muoi, trau, xeben, gio, ma, cub, lead, noti, bo, khunglong };

/** Draws a foe in its 32-unit box (scale it first). */
export function drawFoeModel(c: C, kind: ModelKind, f: number) {
  c.save();
  DRAW[kind](c, ((f % 4) + 4) % 4);
  c.restore();
}
