import * as THREE from "three";
import { COASTER, FAIR } from "@/lib/city/world";
import type { RideId } from "@/lib/city/rides";
import type { Pose } from "./emotes";

// The funfair's rides as moving things, worked out from the time alone (the same on every phone: the clock, not how long
// the page has been open), so a rider is drawn where the ride is on anyone's screen. Each ride's own way of carrying a
// rider (none of them sitting nicely): where the rider's feet are, how they're turned, and their pose.

const EPOCH = Date.UTC(2026, 11, 1);
/** The funfair's clock (s): the same for everyone. */
export const fairT = () => (Date.now() - EPOCH) / 1000;

/* -------------------------------------------------------------- the rides' motion -------------------------------------------------------------- */

/** The wheel: how far it's turned; its hub's height (high enough for one hanging under the lowest gondola). */
export const WHEEL_TURN = (t: number) => t * 0.12;
export const WHEEL_HUB = FAIR.wheel.r + 3.9;
export const WHEEL_N = 10;
/** The carousel: how far it's turned, a horse's height. */
export const CAROUSEL_TURN = (t: number) => t * 0.5;
export const HORSE_Y = (t: number, k: number) => 1.2 + Math.sin(t * 2 + k) * 0.25;
export const HORSE_N = 8;
/** The coaster's train: where along the rail each car is (0..1). */
// (twice as fast with anyone on it: so it's run on, a little each frame, from where it was; on each phone its own, the
// riders drawn on that phone's train)
/** Who's on the coaster now (me, others by id): kept by the player and the others as they get on and off. */
export const COASTER_RIDERS = new Set<string>();
const COASTER_SPEED = 0.06;
let coasterPh: number | null = null;
let coasterLast = 0;
/** How far round the train is (laps): run on to now (the same for every caller this frame). */
function coasterPhase() {
  const now = fairT();
  if (coasterPh === null) coasterPh = now * COASTER_SPEED;
  else coasterPh += Math.max(0, now - coasterLast) * COASTER_SPEED * (COASTER_RIDERS.size ? 2 : 1);
  coasterLast = now;
  return coasterPh;
}
export const COASTER_AT = (k: number) => (((coasterPhase() - k * 0.012) % 1) + 1) % 1;
let curve: THREE.CatmullRomCurve3 | null = null;
export function coasterCurve() {
  curve ??= new THREE.CatmullRomCurve3(
    COASTER.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    true,
  );
  return curve;
}
/** The swing ride: how fast it's going (it speeds up and slows down, over and over), how far it's turned (all that, added up). */
const SW = 0.25;
export const SWING_SPEED = (t: number) => 0.6 + 0.6 * Math.max(0, Math.sin(t * SW));
export function SWING_TURN(t: number) {
  const period = (Math.PI * 2) / SW;
  const whole = Math.floor(t / period);
  const ph = t - whole * period;
  const bumps = whole * (2 / SW) + (ph < Math.PI / SW ? (1 - Math.cos(SW * ph)) / SW : 2 / SW);
  return 1.6 * (0.6 * t + 0.6 * bumps);
}
// (+: the chairs' bottoms out, away from the mast)
export const SWING_CHAIN = (t: number) => 0.25 + SWING_SPEED(t) * 0.45;
export const SWING_N = 12;
/** The drop tower: the seats' ring height (a 10 s round: 7 s up, a moment at the top, a 1.2 s fall, a rest at the bottom). */
export function DROP_Y(t: number) {
  const h = FAIR.drop.h;
  const s = ((t % 10) + 10) % 10;
  return s < 7 ? 1.5 + (s / 7) * (h - 4) : s < 8 ? h - 2.5 : s < 9.2 ? h - 2.5 - ((s - 8) / 1.2) ** 2 * (h - 4) : 1.5;
}
export const DROP_N = 8;
/** The pirate ship's swing (radians), and how fast it's swinging. */
export const SHIP_SWING = (t: number) => Math.sin(t * 0.9) * 0.9;
export const SHIP_PIVOT = 8;
/** A bumper car: where it is on the floor and which way it's going. */
export function BUMPER_AT(t: number, k: number) {
  const { w, d } = FAIR.bumper;
  const at = (a: number) => ({
    x: Math.sin(a) * (w / 2 - 2) * (0.6 + 0.4 * Math.sin(a * 0.7 + k)),
    z: Math.cos(a * 1.3 + k) * (d / 2 - 1.6),
  });
  const a = t * (0.35 + k * 0.05) + k * 1.3;
  const p = at(a);
  const n = at(a + 0.05);
  return { x: p.x, z: p.z, h: Math.atan2(n.x - p.x, n.z - p.z) };
}

/* -------------------------------------------------------------- riding them -------------------------------------------------------------- */

export type RiderAt = { p: THREE.Vector3; q: THREE.Quaternion; pose: Pose };

const M = () => new THREE.Matrix4();
const v0 = new THREE.Vector3();
const v1 = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const T = (x: number, y: number, z: number) => M().makeTranslation(x, y, z);
const RX = (a: number) => M().makeRotationX(a);
const RY = (a: number) => M().makeRotationY(a);
const RZ = (a: number) => M().makeRotationZ(a);
/** Hung by the hands from `hands` (in the frame `m`), turned `r` round them: where the feet go. */
function hang(m: THREE.Matrix4, hands: THREE.Vector3, r: THREE.Matrix4) {
  return m
    .clone()
    .multiply(M().makeTranslation(hands.x, hands.y, hands.z))
    .multiply(r)
    .multiply(T(0, -HANDS_UP, 0));
}
/** How high a person's hands reach over their feet, arms straight up. */
const HANDS_UP = 2.15;
const still = (): Pose => ({ y: 0, rx: 0, ry: 0, pivot: 0, aL: [0, 0], aR: [0, 0], lL: [0, 0], lR: [0, 0] });

/** Where a rider in place `k` on a ride is at time `t`, turned how, posed how (into `out`). */
export function riderAt(ride: RideId, k: number, t: number, out: RiderAt): RiderAt {
  const pose = still();
  let m: THREE.Matrix4;
  if (ride === "wheel") {
    // hung upside down by the feet hooked into the bottom of a gondola, swaying, arms dangling and flapping
    const { x, z, r } = FAIR.wheel;
    const a = (k / WHEEL_N) * Math.PI * 2 + WHEEL_TURN(t);
    const sway = Math.sin(t * 1.7 + k) * 0.16;
    m = T(x + Math.cos(a) * r, WHEEL_HUB + Math.sin(a) * r - 1.52, z + 0.35).multiply(RZ(Math.PI + sway));
    const flap = Math.sin(t * 5 + k) * 0.35;
    pose.aL = [-Math.PI + flap, 0.35];
    pose.aR = [-Math.PI - flap, 0.35];
    pose.lL = [0.1, 0.12];
    pose.lR = [-0.1, 0.12];
  } else if (ride === "horse") {
    // on a horse back to front, the right arm whirling a lasso over the head, yee-haw
    const { x, z, r } = FAIR.carousel;
    const a = (k / HORSE_N) * Math.PI * 2;
    m = T(x, 0, z)
      .multiply(RY(CAROUSEL_TURN(t)))
      .multiply(T(Math.cos(a) * (r - 1.2), 0, Math.sin(a) * (r - 1.2)))
      .multiply(RY(-a))
      .multiply(T(0, HORSE_Y(t, k) + 0.25 - 0.55 + 0.04, -0.05))
      .multiply(RY(Math.PI + Math.sin(t * 3) * 0.12));
    pose.y = -0.31;
    pose.lL = [-0.55, 0.55];
    pose.lR = [-0.55, 0.55];
    pose.aR = [-2.6 + Math.sin(t * 9) * 0.45, 0.35 + Math.cos(t * 9) * 0.45];
    pose.aL = [-0.9, 0.5];
  } else if (ride === "coaster") {
    // holding on to the back of the last car with both hands (the cars close behind one another: no room between them),
    // side by side, the rest flying out behind, flapping like a flag
    const c = coasterCurve();
    const u = COASTER_AT(2);
    v0.copy(c.getPointAt(u));
    v0.y += 0.45;
    v1.copy(c.getPointAt((u + 0.002) % 1));
    v1.y += 0.45;
    const car = M().lookAt(v1, v0, UP).setPosition(v0);
    m = hang(
      car,
      v1.set((k - 1) * 0.42, 0.25, -0.95),
      RX(Math.PI / 2 + Math.sin(t * 9 + k) * 0.22).multiply(RZ(Math.sin(t * 5 + k) * 0.18)),
    );
    pose.aL = [-Math.PI, 0.1];
    pose.aR = [-Math.PI, 0.1];
    pose.lL = [Math.sin(t * 12) * 0.35, 0.18];
    pose.lR = [-Math.sin(t * 12) * 0.35, 0.18];
  } else if (ride === "swing") {
    // hanging by the hands under a chair, flung out wider than it, legs pedalling the air
    const { x, z, r } = FAIR.swing;
    const a = (k / SWING_N) * Math.PI * 2;
    const chain = T(x, 8, z)
      .multiply(RY(SWING_TURN(t)))
      .multiply(RY(-a))
      .multiply(T(r * 0.7, -0.6, 0))
      .multiply(RZ(SWING_CHAIN(t)));
    m = hang(chain, v1.set(0, -3.4, 0), RZ(0.12 + SWING_SPEED(t) * 0.12).multiply(RY(Math.PI / 2)));
    pose.aL = [-Math.PI, 0.08];
    pose.aR = [-Math.PI, 0.08];
    pose.lL = [Math.sin(t * 10) * 0.85, 0];
    pose.lR = [-Math.sin(t * 10) * 0.85, 0];
  } else if (ride === "drop") {
    // sat on a seat facing out, shaking on the way up, eyes covered at the top; then the fall leaves them behind: up off
    // the seat, spread like a starfish, head over heels, and down onto it again, arms up
    const { x, z } = FAIR.drop;
    const a = (k / DROP_N) * Math.PI * 2;
    const s = ((t % 10) + 10) % 10;
    const h = Math.atan2(Math.cos(a), Math.sin(a));
    const seat = T(x + Math.cos(a) * 2.1, DROP_Y(t) - 0.1 - 0.55 + 0.15, z + Math.sin(a) * 2.1).multiply(RY(h));
    if (s >= 8 && s < 9.4) {
      const f = (s - 8) / 1.4;
      const up = 3.2 * Math.sin(Math.PI * f);
      m = seat
        .multiply(T(0, 0.55 + up + 0.9, 0))
        .multiply(RX(Math.PI * 2 * f))
        .multiply(T(0, -0.9, 0));
      pose.aL = [-0.3, 2.3];
      pose.aR = [-0.3, 2.3];
      pose.lL = [0, 0.6];
      pose.lR = [0, 0.6];
    } else {
      m = seat.multiply(RY(s < 7 ? Math.sin(t * 40) * 0.05 : 0));
      pose.y = -0.31;
      const sway = Math.sin(t * 3 + k) * 0.35;
      pose.lL = [-1.45 + sway, 0];
      pose.lR = [-1.45 - sway, 0];
      if (s < 7)
        [pose.aL, pose.aR] = [
          [-0.5, 0.15],
          [-0.5, 0.15],
        ];
      else if (s < 8)
        [pose.aL, pose.aR] = [
          [-2.3, -0.35],
          [-2.3, -0.35],
        ];
      else
        [pose.aL, pose.aR] = [
          [-2.9, 0.4 + Math.sin(t * 12) * 0.2],
          [-2.9, 0.4 - Math.sin(t * 12) * 0.2],
        ];
    }
  } else if (ride === "ship") {
    // crouched on the deck by its bow or stern, clinging on; each time that end swings up highest, flung off it into the
    // air (spread like a starfish, head over heels) and down onto the deck with a bump
    const { x, z } = FAIR.ship;
    const side = k % 2 ? -1 : 1;
    const along = side * (k < 2 ? 3.7 : 2.2);
    const frame = T(x, SHIP_PIVOT, z).multiply(RZ(SHIP_SWING(t)));
    // (how far into the toss: 0 on the deck; up while that end's near its highest)
    const toss = Math.max(0, (side * Math.sin(t * 0.9) - 0.5) / 0.5);
    const up = 3 * Math.sin(Math.PI * toss);
    const deck = frame.multiply(T(along, -4.84, 0)).multiply(RY(side > 0 ? Math.PI / 2 : -Math.PI / 2));
    if (toss > 0) {
      m = deck
        .multiply(T(0, up + 0.9, 0))
        .multiply(RX(-Math.PI * 2 * toss))
        .multiply(T(0, -0.9, 0));
      const wave = Math.sin(t * 14) * 0.3;
      pose.aL = [-0.4 + wave, 2.3];
      pose.aR = [-0.4 - wave, 2.3];
      pose.lL = [wave, 0.65];
      pose.lR = [-wave, 0.65];
    } else {
      m = deck;
      // (crouched, holding on; a little shaken by the swing)
      pose.y = -0.32;
      pose.lL = [-1.2, 0.25];
      pose.lR = [-1.2, 0.25];
      pose.aL = [-1.1, -0.1 + Math.sin(t * 20 + k) * 0.06];
      pose.aR = [-1.1, -0.1 - Math.sin(t * 20 + k) * 0.06];
    }
  } else {
    // a headstand on a bumper car's top (its head on it, hands either side for balance), legs up in the air, kicking
    const { x, z } = FAIR.bumper;
    const c = BUMPER_AT(t, k);
    m = T(x + c.x, 0.6 + 2.03, z + c.z)
      .multiply(RY(c.h))
      .multiply(RZ(Math.PI));
    pose.aL = [-Math.PI, 0.55];
    pose.aR = [-Math.PI, 0.55];
    pose.lL = [Math.sin(t * 9) * 0.5, 0.35 + Math.sin(t * 6) * 0.25];
    pose.lR = [-Math.sin(t * 9) * 0.5, 0.35 - Math.sin(t * 6) * 0.25];
  }
  m.decompose(out.p, out.q, v0);
  out.pose = pose;
  return out;
}
/** A fresh place to work a rider out into. */
export const newRiderAt = (): RiderAt => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), pose: still() });
