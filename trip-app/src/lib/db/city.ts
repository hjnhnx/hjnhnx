import "server-only";
import { parseHome, type Home } from "@/lib/city/home";
import { parseLook, type CityLook } from "@/lib/city/look";
import { WORLD } from "@/lib/city/world";
import { updateRowWith } from "./sheets";
import { findUserById, listUsers, type UserRow } from "./users";

// Ride or Die City's data lives in the user's row (Users.city, JSON): `look`, what they wear, and `plot`, the number
// of the plot that is theirs for good (drawn at random on the first visit), `home`, what they built on it. The rides, the
// quests come later.

/** A line in their town wallet's history: when (ms), how much (bá khí, − spent), what for. */
export type CityLogEntry = { t: number; d: number; r: string };
const LOG_MAX = 40;

type Stored = { look?: CityLook; plot?: number; home?: Home; log?: CityLogEntry[] };

const PLOTS = WORLD.plots.length;
const isPlot = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= PLOTS;

const read = (raw: string | undefined): Stored => {
  try {
    const v = JSON.parse(raw || "{}");
    const out: Stored = {};
    const look = parseLook(v?.look);
    if (look) out.look = look;
    if (isPlot(v?.plot)) out.plot = v.plot;
    const home = parseHome(v?.home);
    if (home) out.home = home;
    if (Array.isArray(v?.log))
      out.log = v.log
        .filter((e: unknown): e is CityLogEntry => {
          const x = e as CityLogEntry;
          return !!x && Number.isFinite(x.t) && Number.isFinite(x.d) && typeof x.r === "string";
        })
        .slice(-LOG_MAX);
    return out;
  } catch {
    return {};
  }
};

/** What they've built (null: nothing yet). */
export function cityHomeOf(row: Pick<UserRow, "city"> | null | undefined): Home | null {
  return read(row?.city).home ?? null;
}

/** Their plot's number (null: none yet). */
export function cityPlotOf(row: Pick<UserRow, "city"> | null | undefined): number | null {
  return read(row?.city).plot ?? null;
}

/** Whose each plot is: its number → the owner's name (the active members only). */
export async function plotOwners(): Promise<Record<number, string>> {
  const out: Record<number, string> = {};
  for (const u of await listUsers()) {
    if (u.status !== "active" || u.mergedInto) continue;
    const n = read(u.city).plot;
    if (n) out[n] = u.name;
  }
  return out;
}

/**
 * Draw them a plot: one of those still free, at random, kept for good (one already theirs is kept as it is).
 * An error when every plot is taken.
 */
export async function claimCityPlot(userId: string): Promise<{ plot: number; free: number[] } | { error: string }> {
  const u = await findUserById(userId);
  if (!u) return { error: "Không tìm thấy tài khoản" };
  const taken = new Set<number>();
  for (const o of await listUsers()) if (o.id !== userId && o.status === "active" && !o.mergedInto) taken.add(read(o.city).plot ?? 0);
  const free = Array.from({ length: PLOTS }, (_, i) => i + 1).filter((n) => !taken.has(n));
  let plot = 0;
  await updateRowWith("Users", u, (live) => {
    const now = read(live.city);
    if (now.plot) {
      plot = now.plot;
      return {};
    }
    if (!free.length) return {};
    plot = free[Math.floor(Math.random() * free.length)];
    return { city: JSON.stringify({ ...now, plot }) };
  });
  return plot ? { plot, free } : { error: "Hết ô đất trống rồi" };
}

/** What they wear in town (null: not picked yet). */
export function cityLookOf(row: Pick<UserRow, "city"> | null | undefined): CityLook | null {
  return read(row?.city).look ?? null;
}

/** Keep what they wear, against the live sheet (the rest of their city data stays as it is). */
export async function saveCityLook(userId: string, look: CityLook): Promise<{ ok: true } | { error: string }> {
  const u = await findUserById(userId);
  if (!u) return { error: "Không tìm thấy tài khoản" };
  await updateRowWith("Users", u, (live) => ({ city: JSON.stringify({ ...read(live.city), look }) }));
  return { ok: true };
}

/** What stands on each plot: its number → the home (the active members' only). */
export async function plotHomes(): Promise<Record<number, Home>> {
  const out: Record<number, Home> = {};
  for (const u of await listUsers()) {
    if (u.status !== "active" || u.mergedInto) continue;
    const c = read(u.city);
    if (c.plot && c.home) out[c.plot] = c.home;
  }
  return out;
}

/** Build (or rebuild) their home, on their own plot only. */
export async function buildCityHome(userId: string, home: Home): Promise<{ ok: true; plot: number } | { error: string }> {
  const u = await findUserById(userId);
  if (!u) return { error: "Không tìm thấy tài khoản" };
  let plot = 0;
  await updateRowWith("Users", u, (live) => {
    const now = read(live.city);
    if (!now.plot) return {};
    plot = now.plot;
    return { city: JSON.stringify({ ...now, home }) };
  });
  return plot ? { ok: true, plot } : { error: "Bạn chưa có ô đất" };
}

/** Add a line to their town wallet's history (the last LOG_MAX kept). */
export async function addCityLog(userId: string, d: number, r: string) {
  const u = await findUserById(userId);
  if (!u) return;
  await updateRowWith("Users", u, (live) => {
    const now = read(live.city);
    const log = [...(now.log ?? []), { t: Date.now(), d, r: r.slice(0, 60) }].slice(-LOG_MAX);
    return { city: JSON.stringify({ ...now, log }) };
  });
}

/** Their town wallet's history, newest first. */
export function cityLogOf(row: Pick<UserRow, "city"> | null | undefined): CityLogEntry[] {
  return [...(read(row?.city).log ?? [])].reverse();
}
