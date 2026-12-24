// How much the game draws. "Đồ họa đẹp" on: shadows, every real light, antialiasing, a far view. Off (a phone's default):
// no shadows, few real lights, no antialiasing, a nearer far plane, the resolution coming down while frames drop. The
// choice is kept on the device; `?hq` / `?lq` in the address force one or the other, `?debug` shows the frame rate and
// the draw calls. Q is read as the scene is built: the game rebuilds its scene when the choice changes.
// (Browser only: the game loads client-side.)

const KEY = "rod-city-hq";
const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : null;
const touch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

/** A phone (a touch screen). */
export const PHONE = touch;

/** Show the frame rate, draw calls and triangles. */
export const DEBUG = !!params?.has("debug");

type Quality = {
  high: boolean;
  shadows: boolean;
  /** the resolution's range (it starts at the top and comes down while frames drop) */
  dpr: [number, number];
  antialias: boolean;
  shadowSize: number;
  /** the shadows redrawn every this many frames (1: every one) */
  shadowEvery: number;
  /** the street lamps that cast real light (the nearest ones) */
  lampLights: number;
  /** the filling station's real lights (of its three) */
  fuelLights: number;
  /** the funfair's real lights (of its three) */
  fairLights: number;
  /** the leaderboard's own light */
  podiumLight: boolean;
  far: number;
  fog: [number, number];
};
const HIGH: Quality = {
  high: true,
  // (a phone: no shadows even so, they're the heaviest part)
  shadows: !touch,
  dpr: [1, 1.5],
  antialias: true,
  shadowSize: 1024,
  shadowEvery: 1,
  lampLights: 4,
  fuelLights: 3,
  fairLights: 3,
  podiumLight: true,
  far: 700,
  fog: [140, 520],
};
const LIGHT: Quality = {
  high: false,
  shadows: false,
  dpr: [0.85, 1.25],
  antialias: false,
  shadowSize: 512,
  shadowEvery: 3,
  lampLights: 2,
  fuelLights: 1,
  fairLights: 0,
  podiumLight: false,
  far: 420,
  fog: [110, 380],
};

function startHigh() {
  if (params?.has("hq")) return true;
  if (params?.has("lq")) return false;
  try {
    const kept = localStorage.getItem(KEY);
    if (kept !== null) return kept === "1";
  } catch {}
  return !touch;
}

/** The settings now (mutable: setQuality changes them, and the scene is then built again). */
export const Q: Quality = { ...(startHigh() ? HIGH : LIGHT) };

/** "Đồ họa đẹp" on or off: kept on the device. */
export function setQuality(high: boolean) {
  Object.assign(Q, high ? HIGH : LIGHT);
  try {
    localStorage.setItem(KEY, high ? "1" : "0");
  } catch {}
}
