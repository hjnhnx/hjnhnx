// The pine forest's apples: each game day (CYCLE s of the wall clock, not a real day) APPLES_A_DAY of them lie under
// trees picked at random for that day (the same for everyone), each to be picked once that day by each player, into
// the backpack: eaten, a little off the hunger; sold to the grocery, some bá khí. Pure: shared by the game and the server.

import { CYCLE, FOREST, WORLD } from "./world";

/** Which game day it is (a number, going up by one each CYCLE s, the same for everyone). */
export const gameDay = (ms = Date.now()) => Math.floor(ms / 1000 / CYCLE);

export const APPLES_A_DAY = 5;
/** What the grocery pays for an apple (bá khí) on a game day: a whole number from 10 to 100, the same for everyone. */
export function applePriceOn(day: number) {
  return 10 + Math.floor(seeded(`apple-price-${day}`)() * 91);
}
/** How near (m) one comes to an apple to pick it. */
export const APPLE_REACH = 2;

/** A small seeded random (the same numbers for the same day, everywhere). */
function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** The forest's trees (where apples may fall). */
const FOREST_TREES = WORLD.trees.filter((t) => t.x > FOREST.x0 && t.x < FOREST.x1 && t.z > FOREST.z0 && t.z < FOREST.z1);

/** Where a game day's apples lie: each beside the foot of a different tree. */
export function applesOn(day: number): { x: number; z: number }[] {
  const r = seeded(`apples-${day}`);
  const picked = new Set<number>();
  const out: { x: number; z: number }[] = [];
  while (out.length < Math.min(APPLES_A_DAY, FOREST_TREES.length)) {
    const k = Math.floor(r() * FOREST_TREES.length);
    if (picked.has(k)) continue;
    picked.add(k);
    const t = FOREST_TREES[k];
    const a = r() * Math.PI * 2;
    out.push({ x: t.x + Math.cos(a) * 1.1, z: t.z + Math.sin(a) * 1.1 });
  }
  return out;
}
