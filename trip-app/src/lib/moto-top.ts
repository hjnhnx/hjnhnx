// The rides seen from above (Thủ Đèo's parking spots): each kind its own shape, in its Bốc Đầu colours.
// Local space: the ride faces +x (rotate the context to aim it), centred on 0, about 44 long and 20 wide.

import { BIKE_SPECS } from "./moto-draw";
import type { MotoBike } from "./solo-games";

type Ctx = CanvasRenderingContext2D;
const TYRE = "#111113";

function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}
function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}
function poly(ctx: Ctx, pts: number[], fill: string, stroke?: string) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) (i ? ctx.lineTo : ctx.moveTo).call(ctx, pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}
function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, w: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.stroke();
}

/** A tyre seen from above: a dark lozenge along the ride, its tread (knobbly: dots). */
function tyre(ctx: Ctx, x: number, len: number, w: number, knobs = false) {
  rrect(ctx, x - len / 2, -w / 2, len, w, w / 2, TYRE);
  ctx.fillStyle = "#3f3f46";
  for (let i = -len / 2 + 2; i < len / 2 - 1; i += knobs ? 2 : 3) {
    if (knobs) {
      ctx.fillRect(i, -w / 2 - 0.6, 1.1, 1);
      ctx.fillRect(i, w / 2 - 0.4, 1.1, 1);
    } else ctx.fillRect(i, -w / 4, 0.8, w / 2);
  }
}
/** Handlebar at x, grips at ±half (swept back by `sweep`), with the mirrors. */
function bars(ctx: Ctx, x: number, half: number, sweep = 0) {
  line(ctx, x - sweep, -half, x, -half * 0.35, "#27272a", 1.6);
  line(ctx, x, -half * 0.35, x, half * 0.35, "#27272a", 1.6);
  line(ctx, x, half * 0.35, x - sweep, half, "#27272a", 1.6);
  ellipse(ctx, x - sweep, -half, 1.3, 1.1, "#0a0a0a");
  ellipse(ctx, x - sweep, half, 1.3, 1.1, "#0a0a0a");
}
/** The rider: shoulders in the jacket, arms to the grips, the helmet (its visor to the front). */
function rider(ctx: Ctx, x: number, jacket: string, helmet: string, grip: [number, number], lean = 0) {
  const [gx, gy] = grip;
  line(ctx, x + 1, -5.5, gx - 0.5, -gy + 0.5, jacket, 2.4);
  line(ctx, x + 1, 5.5, gx - 0.5, gy - 0.5, jacket, 2.4);
  ellipse(ctx, x, 0, 4.6, 7.2, jacket, "rgba(0,0,0,0.35)");
  const hx = x + 1.5 + lean;
  ellipse(ctx, hx, 0, 4.4, 4.1, helmet, "rgba(0,0,0,0.45)");
  ctx.beginPath();
  ctx.arc(hx, 0, 3.4, -0.75, 0.75);
  ctx.strokeStyle = "rgba(15,23,42,0.85)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

/**
 * One ride from above, facing +x. `t` (s) moves what moves (the walker's legs). Drawn about 44 × 20:
 * scale to fit.
 */
export function drawTopBike(ctx: Ctx, bike: MotoBike, t = 0) {
  const s = BIKE_SPECS[bike];
  ctx.save();
  // a soft shadow under it all
  ellipse(ctx, 1.5, 2, 21, 8.5, "rgba(0,0,0,0.28)");
  switch (s.kind) {
    case "sport":
    case "underbone": {
      const slim = s.kind === "underbone";
      tyre(ctx, -14, 10, slim ? 4.4 : 5.6);
      tyre(ctx, 15, 9, slim ? 3.8 : 4.4);
      const w = slim ? 5.2 : 6.6;
      // the fairing: a pointed nose, the tail tapering
      poly(ctx, [-19, -2.5, -8, -w, 7, -w - 0.4, 17, -3, 22, 0, 17, 3, 7, w + 0.4, -8, w, -19, 2.5], s.main, "rgba(0,0,0,0.5)");
      if (s.extra && slim) poly(ctx, [9, -w + 0.6, 17, -2.6, 21, 0, 17, 2.6, 9, w - 0.6, 12, 0], s.extra);
      line(ctx, -17, 0, 6, 0, s.accent, 1.4); // the stripe
      ellipse(ctx, 13.5, 0, 3.6, 3.8, "rgba(147,197,253,0.75)", "rgba(15,23,42,0.5)"); // the screen
      bars(ctx, 10, slim ? 6.5 : 6);
      rider(ctx, 0, s.jacket, s.helmet, [9.5, slim ? 6.5 : 6], 1.5);
      break;
    }
    case "naked": {
      tyre(ctx, -14, 10, 6);
      tyre(ctx, 15, 9, 4.6);
      poly(ctx, [-18, -1.8, -10, -3.6, -3, -3.6, -3, 3.6, -10, 3.6, -18, 1.8], "#18181b"); // tail and seat
      ellipse(ctx, 4, 0, 7.5, 6.4, s.main, "rgba(0,0,0,0.5)"); // the tank
      if (s.extra === "z") {
        line(ctx, 0, -5, 8, -2, "#0b0f0c", 1.2);
        line(ctx, 0, 5, 8, 2, "#0b0f0c", 1.2);
      } else line(ctx, -1, 0, 9, 0, s.accent, 1.3);
      poly(ctx, [14, -2.6, 18.5, -1.6, 18.5, 1.6, 14, 2.6], s.accent, "rgba(0,0,0,0.5)"); // the headlight
      bars(ctx, 11, 8.5);
      rider(ctx, -4, s.jacket, s.helmet, [11, 8.5]);
      break;
    }
    case "dirt": {
      tyre(ctx, -15, 10, 5, true);
      tyre(ctx, 16, 10, 4, true);
      poly(ctx, [-20, -1.6, -6, -3.2, 8, -3.6, 12, -2, 12, 2, 8, 3.6, -6, 3.2, -20, 1.6], s.main, "rgba(0,0,0,0.5)");
      rrect(ctx, -9, -4.6, 9, 1.8, 0.8, s.accent); // the side panels
      rrect(ctx, -9, 2.8, 9, 1.8, 0.8, s.accent);
      poly(ctx, [13, -1.8, 23, -1.3, 23, 1.3, 13, 1.8], s.main); // the long front fender
      bars(ctx, 10, 9.5);
      rider(ctx, -1, s.jacket, s.helmet, [10, 9.5], 1);
      break;
    }
    case "scrambler": {
      tyre(ctx, -14, 10, 6.2, true);
      tyre(ctx, 15, 9.5, 5.2, true);
      rrect(ctx, -17, -3.6, 14, 7.2, 2.5, "#3f2a1d"); // the long flat bench
      ellipse(ctx, 4, 0, 7, 6, s.main, "rgba(0,0,0,0.5)");
      ellipse(ctx, 16.5, 0, 3, 3.2, s.accent, "#57534e"); // the round headlight
      bars(ctx, 11, 9.5);
      rider(ctx, -5, s.jacket, s.helmet, [11, 9.5]);
      break;
    }
    case "cruiser": {
      tyre(ctx, -16, 11, 7.4);
      tyre(ctx, 17, 9, 5);
      poly(ctx, [-22, -2.5, -12, -4.8, -2, -4, 12, -2.2, 12, 2.2, -2, 4, -12, 4.8, -22, 2.5], s.main, "rgba(0,0,0,0.5)");
      ellipse(ctx, 3, 0, 6.5, 4.6, s.main, s.accent);
      rrect(ctx, -14, -4, 9, 8, 3, "#57351c"); // the low brown seat
      bars(ctx, 11, 10, 4.5); // swept back to the rider
      rider(ctx, -8, s.jacket, s.helmet, [6.5, 10]);
      break;
    }
    case "bobber": {
      tyre(ctx, -15, 10.5, 7.4);
      tyre(ctx, 16, 10, 6.8); // the fat front tyre
      poly(ctx, [-19, -2.2, -9, -4, 8, -2.2, 8, 2.2, -9, 4, -19, 2.2], "#18181b");
      ellipse(ctx, 3, 0, 5.6, 4.4, s.main, s.accent); // the peanut tank
      if (s.extra) line(ctx, 0, 0, 7, 0, s.extra, 1.5);
      ellipse(ctx, -8, 0, 4.4, 4.2, "#57351c"); // the solo seat
      bars(ctx, 11, 9);
      rider(ctx, -8, s.jacket, s.helmet, [11, 9]);
      break;
    }
    case "adv": {
      tyre(ctx, -15, 11, 6.4, true);
      tyre(ctx, 17, 10, 5, true);
      // the panniers, wide out on both sides
      rrect(ctx, -18, -11.5, 11, 5.2, 1.6, "#9ca3af", "#4b5563");
      rrect(ctx, -18, 6.3, 11, 5.2, 1.6, "#9ca3af", "#4b5563");
      poly(ctx, [-21, -4.2, -6, -7, 9, -7.4, 18, -3.4, 21, 0, 18, 3.4, 9, 7.4, -6, 7, -21, 4.2], s.main, "rgba(0,0,0,0.5)");
      line(ctx, -4, -5, 12, -4, s.accent, 1.6); // blue and red
      line(ctx, -4, 5, 12, 4, s.extra ?? s.accent, 1.6);
      rrect(ctx, 12, -5, 3, 10, 1.4, "rgba(147,197,253,0.8)", "rgba(15,23,42,0.5)"); // the tall screen
      bars(ctx, 9, 10);
      rider(ctx, -2, s.jacket, s.helmet, [9, 10]);
      break;
    }
    case "bicycle": {
      tyre(ctx, -12, 12, 2.4);
      tyre(ctx, 13, 12, 2.4);
      line(ctx, -12, 0, 13, 0, s.main, 2.2); // the frame
      ellipse(ctx, -5, 0, 2.8, 1.8, "#18181b"); // the saddle
      bars(ctx, 11, 7);
      rider(ctx, -3, s.jacket, s.helmet, [11, 7], 1);
      break;
    }
    case "wheelchair": {
      // the big wheels, either side; the small casters in front
      rrect(ctx, -9, -12, 16, 3.4, 1.7, TYRE, s.rim);
      rrect(ctx, -9, 8.6, 16, 3.4, 1.7, TYRE, s.rim);
      ellipse(ctx, 11, -7, 2, 1.4, TYRE);
      ellipse(ctx, 11, 7, 2, 1.4, TYRE);
      rrect(ctx, -8, -8, 15, 16, 2.5, s.main, "rgba(0,0,0,0.5)"); // the seat
      line(ctx, 7, -6, 11, -7, s.main, 1.4);
      line(ctx, 7, 6, 11, 7, s.main, 1.4);
      rrect(ctx, 0, -5, 7, 10, 2, s.jacket); // the lap
      // the arms, down to the wheels' push rims
      line(ctx, -2, -6, 2, -10, s.jacket, 2.2);
      line(ctx, -2, 6, 2, 10, s.jacket, 2.2);
      ellipse(ctx, -2, 0, 4.4, 7, s.jacket, "rgba(0,0,0,0.35)");
      ellipse(ctx, -1.5, 0, 4.2, 4, s.helmet, "rgba(0,0,0,0.45)");
      break;
    }
    case "tractor": {
      // a farm tractor: two big back wheels out to the sides, two small at the front, the long red bonnet,
      // the driver on the seat over the back axle at a steering wheel, the stack puffing away
      const rear = (y: number) => {
        rrect(ctx, -17, y - 4, 15, 8, 2.5, TYRE);
        ctx.fillStyle = "#3f3f46";
        for (let i = -15.5; i < -3; i += 2.2) ctx.fillRect(i, y - 4.4, 1.1, 8.8); // the lugs
        rrect(ctx, -12.5, y - (y < 0 ? -2.6 : 3.6), 6, 1, 0.5, s.rim); // the rim, on the inside
      };
      rear(-10);
      rear(10);
      rrect(ctx, 11, -9.5, 8, 4.4, 2, TYRE);
      rrect(ctx, 11, 5.1, 8, 4.4, 2, TYRE);
      line(ctx, 15, -6, 15, 6, "#27272a", 1.6); // the front axle
      line(ctx, -9.5, -6.5, -9.5, 6.5, "#27272a", 2); // the back one
      // mudguards over the back wheels
      rrect(ctx, -16, -12.8, 13, 3.4, 1.6, s.main, "rgba(0,0,0,0.45)");
      rrect(ctx, -16, 9.4, 13, 3.4, 1.6, s.main, "rgba(0,0,0,0.45)");
      // the bonnet, a grille at the nose, and the stack
      rrect(ctx, -4, -4.6, 24, 9.2, 3, s.main, "rgba(0,0,0,0.5)");
      line(ctx, -2, 0, 17, 0, "rgba(0,0,0,0.25)", 1);
      rrect(ctx, 18.5, -3.6, 2.6, 7.2, 1, "#27272a");
      ellipse(ctx, 6, -2.4, 1.6, 1.6, "#3f3f46", "#0a0a0a");
      const puff = (t * 1.6) % 1;
      ellipse(ctx, 6 - puff * 9, -2.4 - puff * 3, 1.6 + puff * 2.6, 1.4 + puff * 2.2, `rgba(120,113,108,${0.55 * (1 - puff)})`);
      // the seat, the driver at the wheel
      rrect(ctx, -13, -4, 6, 8, 2, "#27272a");
      ctx.beginPath();
      ctx.arc(-3, 0, 3.4, 0, Math.PI * 2);
      ctx.strokeStyle = "#18181b";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      rider(ctx, -8.5, s.jacket, s.helmet, [-3, 3]);
      break;
    }
    case "walk": {
      // walking: the feet and the arms swing
      const k = Math.sin(t * 7) * 5;
      ellipse(ctx, k, -3.2, 3.2, 1.8, "#18181b");
      ellipse(ctx, -k, 3.2, 3.2, 1.8, "#18181b");
      line(ctx, 0, -6, -k * 0.8, -8, s.jacket, 2.2);
      line(ctx, 0, 6, k * 0.8, 8, s.jacket, 2.2);
      ellipse(ctx, 0, 0, 4.4, 7, s.jacket, "rgba(0,0,0,0.35)");
      ellipse(ctx, 0.5, 0, 4, 3.8, "#1c1917"); // hair
      ellipse(ctx, 3, 0, 1.6, 2.6, "#f3c9a6"); // a bit of face, to the front
      // the hat
      ellipse(ctx, -0.2, 0, 3, 2.8, s.helmet, "rgba(0,0,0,0.3)");
      break;
    }
    default: {
      tyre(ctx, -14, 10, 6);
      tyre(ctx, 15, 9, 5);
      rrect(ctx, -16, -5, 32, 10, 4, s.main);
      bars(ctx, 11, 8);
      rider(ctx, -3, s.jacket, s.helmet, [11, 8]);
    }
  }
  ctx.restore();
}
