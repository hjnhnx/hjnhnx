import * as THREE from "three";

// The moves a player can make on the spot (from the 🕺 button by the town's head count), seen by everyone in town:
// each a pose worked out from how long it's been going, for the body (lifted, tipped, turned) and the limbs (swung
// forward/back, and spread out to the side).

export const EMOTES = [
  { id: "lie", icon: "🛌", name: "Nằm rồi đứng dậy", secs: 4.2 },
  { id: "wave", icon: "👋", name: "Vẫy tay chào", secs: 2.6 },
  { id: "spin", icon: "🌀", name: "Nhảy xoay tròn", secs: 1.4 },
  { id: "pose", icon: "🦩", name: "Đứng một chân", secs: 3.2 },
  { id: "flip", icon: "🤸", name: "Lộn cây chuối", secs: 3.2 },
] as const;
export type EmoteId = (typeof EMOTES)[number]["id"];
export const isEmote = (v: unknown): v is EmoteId => EMOTES.some((e) => e.id === v);
/** A move asked for: which (null: none going), the how-many-th (a new number starts it), and the last one started. */
export type EmoteAsk = { id: EmoteId | null; n: number; started?: number };
export const emoteSecs = (id: EmoteId) => EMOTES.find((e) => e.id === id)!.secs;

/**
 * A pose: the body's lift (m), its tip forwards (rx: radians, + the head going forwards) round a point `pivot` m up,
 * its turn (ry); each limb's swing (x: as walking, − forwards/up) and spread (z: + out to its side).
 */
export type Pose = {
  y: number;
  rx: number;
  ry: number;
  pivot: number;
  aL: [number, number];
  aR: [number, number];
  lL: [number, number];
  lR: [number, number];
};

const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
/** In over `inS`, out over the last `outS` of `secs` (0..1). */
const ramp = (t: number, secs: number, inS: number, outS = inS) => ease(Math.min(t / inS, (secs - t) / outS));

/** The pose `t` seconds into a move. */
export function emotePose(id: EmoteId, t: number): Pose {
  const p: Pose = { y: 0, rx: 0, ry: 0, pivot: 0, aL: [0, 0], aR: [0, 0], lL: [0, 0], lR: [0, 0] };
  const secs = emoteSecs(id);
  if (id === "lie") {
    // down on the back (over the feet), hands behind the head a while, then up again
    const k = t < 1 ? ease(t) : t > secs - 1.1 ? ease((secs - t) / 1.1) : 1;
    p.rx = (-Math.PI / 2) * k;
    p.y = 0.17 * k;
    p.aL = [-2.7 * k, 0.35 * k];
    p.aR = [-2.7 * k, 0.35 * k];
    // (one knee up, lying there)
    p.lR = [-0.7 * k, 0];
  } else if (id === "wave") {
    // the right hand up and out, waving
    const k = ramp(t, secs, 0.3);
    p.aR = [-0.25 * k, (2.5 + Math.sin(t * 11) * 0.35) * k];
    p.aL = [0, 0.08 * k];
  } else if (id === "spin") {
    // up into the air, a full turn, down again: arms up, knees drawn up
    const u = Math.min(1, t / secs);
    p.y = 1.5 * 4 * u * (1 - u);
    p.ry = Math.PI * 2 * ease(u);
    const k = Math.sin(Math.PI * u);
    p.aL = [-2.9 * k, 0.15 * k];
    p.aR = [-2.9 * k, 0.15 * k];
    p.lL = [-0.8 * k, 0];
    p.lR = [-0.8 * k, 0];
  } else if (id === "pose") {
    // on the left foot: arms out level, the right leg out to its side (a little wobble)
    const k = ramp(t, secs, 0.45);
    const wob = Math.sin(t * 5) * 0.06 * k;
    p.aL = [0, (Math.PI / 2 + wob) * k];
    p.aR = [0, (Math.PI / 2 - wob) * k];
    p.lR = [-0.2 * k, 0.95 * k];
    p.lL = [0, -0.05 * k];
  } else {
    // over forwards onto the hands, a handstand a while (legs apart a little), and on over onto the feet: once round
    const a = t < 1 ? Math.PI * ease(t) : t < secs - 1 ? Math.PI : Math.PI * (1 + ease(t - (secs - 1)));
    const hold = t > 1 && t < secs - 1 ? Math.sin(((t - 1) / (secs - 2)) * Math.PI) : 0;
    const up = Math.sin(a / 2);
    p.pivot = 1;
    p.rx = a;
    p.y = 0.16 * up;
    p.aL = [-Math.PI * up, 0.15 * up];
    p.aR = [-Math.PI * up, 0.15 * up];
    p.lL = [-0.35 * hold, 0.12 * hold];
    p.lR = [0.35 * hold, 0.12 * hold];
    p.ry = Math.sin(t * 6) * 0.04 * hold;
  }
  return p;
}

/** The body's place for a pose (over the feet: m), its tip round the pivot kept where it was. */
export function bodyPlace(p: Pose, bob = 0) {
  const h = p.pivot;
  return { x: 0, y: h - h * Math.cos(p.rx) + p.y + bob, z: -h * Math.sin(p.rx) };
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, "YXZ");
const _v = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);
/** The body's transform (over the feet) for a pose (none: just the bob). */
export function bodyMatrix(out: THREE.Matrix4, p: Pose | null, bob: number) {
  if (!p) return out.makeTranslation(0, bob, 0);
  const at = bodyPlace(p, bob);
  _e.set(p.rx, p.ry, 0, "YXZ");
  return out.compose(_v.set(at.x, at.y, at.z), _q.setFromEuler(_e), _one);
}

/** A move going on (its pose this frame), or none: stepped on by `dt`, ended when its time's up. */
export function stepEmote(m: { emote?: EmoteId | null; emoteT?: number }, dt: number): Pose | null {
  if (!m.emote) return null;
  const t = (m.emoteT ?? 0) + dt;
  if (t >= emoteSecs(m.emote)) {
    m.emote = null;
    m.emoteT = 0;
    return null;
  }
  m.emoteT = t;
  return emotePose(m.emote, t);
}
