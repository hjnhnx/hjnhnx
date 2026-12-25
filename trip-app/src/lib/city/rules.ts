// Ride or Die City's needs and limits: the hunger and wakefulness bars, and the teleport's cooldown. Pure: shared by the
// game and the server's checks. Both bars only go down while the player is in town (the game running); a game day is
// CYCLE s of the wall clock.

import { CYCLE } from "./world";

/** How fast one runs (m/s); the bikes are reckoned against it. */
export const RUN_SPEED = 8.62;

/** Hunger: it goes down only while running (for now: walking, standing, riding don't make you hungry); HUNGER_S is how long
 *  a full belly would last at the base rate… */
export const HUNGER_S = 3 * CYCLE;
/** …and running burns it this many times as fast (2.5 for now: to go back up later, the user says; it was 5). */
export const HUNGER_RUN_X = 2.5;
/** Under this, no running. */
export const HUNGRY = 0.3;
/** Something to eat or drink only goes down once the bar is this far from full (0–1). */
export const EAT_GAP = 0.05;
/** Can eat now (the bar's at least EAT_GAP down)? */
export const canEat = (hunger: number) => hunger <= 1 - EAT_GAP + 1e-9;

/** Wakefulness: a full night's sleep lasts 7 game days, whatever one does. */
export const WAKE_S = 7 * CYCLE;
/** Under this, sleepy: not allowed to ride one's own bike, and a lap of the race track counts TIRED_LAP_MS more. */
export const TIRED = 0.3;
export const TIRED_LAP_MS = 5000;

/**
 * While the town is being built: teleport as often as you like, homes built and changed and showroom bikes for nothing.
 * False (as released): the teleport's cooldown, the homes' and the bikes' prices.
 */
export const DEV_FREE = false;

/** The map's teleport: once each TELEPORT_WAIT_MS, or sooner for TELEPORT_FORCE bá khí (not while DEV_FREE). */
export const TELEPORT_LIMIT = !DEV_FREE;
export const TELEPORT_WAIT_MS = 5 * 60_000;
export const TELEPORT_FORCE = 15;

/** Asleep in a tent: this long (s) from empty to wide awake (less, a share of it). */
export const TENT_SLEEP_S = 5 * 60;
/** A night at the homestay (bá khí): wide awake at once. */
export const HOMESTAY_PRICE = 20;

/** The observation tower: a ticket (bá khí) up to its deck, for TOWER_S s (then down again). */
export const TOWER_PRICE = 10;
export const TOWER_S = 60;
/** The hot-air balloon: a ticket (bá khí) for a flight, one at a time; up to BALLOON_UP m in BALLOON_RISE_S s, up there
 * till BALLOON_S s from the start, down again in BALLOON_RISE_S s, then out. */
export const BALLOON_PRICE = 20;
export const BALLOON_UP = 50;
export const BALLOON_RISE_S = 15;
export const BALLOON_S = 60;
/** How high the balloon's basket floor is `t` s into a flight (m over its pad; null once it's down and the flight's over). */
export function balloonAlt(t: number): number | null {
  const ease = (k: number) => k * k * (3 - 2 * k);
  if (t < 0) return 0;
  if (t < BALLOON_RISE_S) return BALLOON_UP * ease(t / BALLOON_RISE_S);
  if (t < BALLOON_S) return BALLOON_UP + Math.sin((t - BALLOON_RISE_S) * 0.8) * 0.3;
  if (t < BALLOON_S + BALLOON_RISE_S) return BALLOON_UP * (1 - ease((t - BALLOON_S) / BALLOON_RISE_S));
  return null;
}
