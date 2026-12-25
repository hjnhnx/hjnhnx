import "server-only";
import { parseHome, type Home } from "@/lib/city/home";
import { FACES, parseLook, type CityLook, type FaceId } from "@/lib/city/look";
import { GEAR_SLOTS, type Gear } from "@/lib/city/vehicles";
import { WORLD } from "@/lib/city/world";
import { updateRowWith } from "./sheets";
import { findUserById, listUsers, type UserRow } from "./users";

// Ride or Die City's data lives in the user's row (Users.city, JSON): `look`, what they wear, and `plot`, the number
// of the plot that is theirs for good (drawn at random on the first visit), `home`, what they built on it. The rides, the
// quests come later.

/** A line in their town wallet's history: when (ms), how much (bá khí, − spent), what for. */
export type CityLogEntry = { t: number; d: number; r: string };
const LOG_MAX = 40;

/** Their own bike (a showroom model) and its paint. */
/** (`fuel`: litres left; `dirt`, `oil`: km ridden since its last wash, its last oil change; `odo`: km ridden in all) */
export type OwnBike = { model: string; colour: string; fuel?: number; dirt?: number; oil?: number; odo?: number };

type Stored = {
  look?: CityLook;
  plot?: number;
  home?: Home;
  log?: CityLogEntry[];
  /** today's quests: the day (VN) and those done */
  q?: { day: string; done: string[] };
  /** their best lap of the race track (ms), and when */
  lap?: number;
  lapAt?: number;
  /** when they last rented the race bike (ms) */
  rentAt?: number;
  /** the bikes they own (a showroom model each, its paint) */
  bikes?: OwnBike[];
  /** passed the driving school's test */
  license?: boolean;
  /** the backpack: a thing's id → how many */
  inv?: Record<string, number>;
  /** when they last teleported by the map (ms) */
  tpAt?: number;
  /** food ordered by phone, on its way (paid; one at a time) */
  order?: FoodOrder;
  /** the faces they've unlocked (by quests; the plain one's everyone's) */
  faces?: FaceId[];
  /** their protective gear (each piece's grade) */
  gear?: Gear;
  /** the forest's apples they've picked: which game day, which of that day's */
  apples?: { day: number; got: number[] };
  /** the system quests' counters (what they've done in town, all told; a time for the best lap) */
  stats?: Record<string, number>;
  /** how many of each counter's milestones they've claimed (in order) */
  got?: Record<string, number>;
  /** the titles they've won, and the one they wear (shown over their name) */
  titles?: string[];
  title?: string;
  /** today's (VN) km on their own bikes (for the daily ride), when the game last sent what it counts (ms), the last day in town */
  rideDay?: { day: string; km: number };
  trackAt?: number;
  lastDay?: string;
};
/** An order on its way: which, from where, when (ms). */
export type FoodOrder = { id: string; shop: string; item: string; at: number };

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
    if (v?.q && typeof v.q.day === "string" && Array.isArray(v.q.done))
      out.q = { day: v.q.day, done: v.q.done.filter((x: unknown): x is string => typeof x === "string") };
    if (Number.isFinite(v?.lap) && v.lap > 0) out.lap = v.lap;
    if (Number.isFinite(v?.lapAt)) out.lapAt = v.lapAt;
    if (Number.isFinite(v?.rentAt)) out.rentAt = v.rentAt;
    // (the bikes: a list now; once, a single `bike`, taken in as the first)
    const isBike = (b: unknown): b is OwnBike =>
      !!b && typeof (b as OwnBike).model === "string" && typeof (b as OwnBike).colour === "string";
    const bikes = [...(Array.isArray(v?.bikes) ? v.bikes : []), ...(isBike(v?.bike) ? [v.bike] : [])].filter(isBike);
    const seen = new Set<string>();
    const own = bikes
      .filter((b) => !seen.has(b.model) && !!seen.add(b.model))
      .map((b) => ({
        model: b.model,
        colour: b.colour,
        ...(Number.isFinite(b.fuel) ? { fuel: Math.max(0, Math.min(5, b.fuel!)) } : {}),
        ...(Number.isFinite(b.dirt) ? { dirt: Math.max(0, Math.min(9999, b.dirt!)) } : {}),
        ...(Number.isFinite(b.oil) ? { oil: Math.max(0, Math.min(9999, b.oil!)) } : {}),
        ...(Number.isFinite(b.odo) ? { odo: Math.max(0, Math.min(999999, b.odo!)) } : {}),
      }));
    if (own.length) out.bikes = own;
    if (v?.inv && typeof v.inv === "object") {
      const inv = Object.fromEntries(
        Object.entries(v.inv as Record<string, unknown>).filter(
          (e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) > 0 && (e[1] as number) <= 999,
        ),
      );
      if (Object.keys(inv).length) out.inv = inv;
    }
    if (Number.isFinite(v?.tpAt)) out.tpAt = v.tpAt;
    if (Array.isArray(v?.faces)) {
      const ok = v.faces.filter((f: unknown): f is FaceId => FACES.some((x) => x.id === f));
      if (ok.length) out.faces = [...new Set(ok)] as FaceId[];
    }
    if (v?.gear && typeof v.gear === "object") {
      const gear: Gear = {};
      for (const s of GEAR_SLOTS) if ([1, 2, 3].includes(v.gear[s.id])) gear[s.id] = v.gear[s.id];
      if (Object.keys(gear).length) out.gear = gear;
    }
    if (v?.apples && Number.isInteger(v.apples.day) && Array.isArray(v.apples.got))
      out.apples = { day: v.apples.day, got: v.apples.got.filter((n: unknown): n is number => Number.isInteger(n)) };
    const nums = (x: unknown, int = false) =>
      x && typeof x === "object"
        ? Object.fromEntries(
            Object.entries(x as Record<string, unknown>).filter(
              (e): e is [string, number] =>
                typeof e[1] === "number" && Number.isFinite(e[1]) && e[1] >= 0 && (!int || Number.isInteger(e[1])),
            ),
          )
        : undefined;
    const stats = nums(v?.stats);
    if (stats && Object.keys(stats).length) out.stats = stats;
    const got = nums(v?.got, true);
    if (got && Object.keys(got).length) out.got = got;
    if (Array.isArray(v?.titles)) out.titles = v.titles.filter((t: unknown): t is string => typeof t === "string").slice(0, 100);
    if (typeof v?.title === "string" && out.titles?.includes(v.title)) out.title = v.title;
    if (v?.rideDay && typeof v.rideDay.day === "string" && Number.isFinite(v.rideDay.km))
      out.rideDay = { day: v.rideDay.day, km: v.rideDay.km };
    if (Number.isFinite(v?.trackAt)) out.trackAt = v.trackAt;
    if (typeof v?.lastDay === "string") out.lastDay = v.lastDay;
    const o = v?.order;
    if (o && typeof o.id === "string" && typeof o.shop === "string" && typeof o.item === "string" && Number.isFinite(o.at))
      out.order = { id: o.id.slice(0, 24), shop: o.shop, item: o.item, at: o.at };
    if (v?.license === true) out.license = true;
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
export async function addCityLog(userId: string, d: number, r: string, also?: (c: ReturnType<typeof read>) => ReturnType<typeof read>) {
  const u = await findUserById(userId);
  if (!u) return;
  await updateRowWith("Users", u, (live) => {
    // (anything else of theirs in town to change with it: in the same write, not one more)
    const now = also ? also(read(live.city)) : read(live.city);
    const log = [...(now.log ?? []), { t: Date.now(), d, r: r.slice(0, 60) }].slice(-LOG_MAX);
    // (bá khí spent in town: counted for the system quests in the same write)
    const stats = d < 0 ? { ...now.stats, spend: (now.stats?.spend ?? 0) - d } : now.stats;
    return { city: JSON.stringify({ ...now, log, ...(stats ? { stats } : {}) }) };
  });
}

/** Their town wallet's history, newest first. */
export function cityLogOf(row: Pick<UserRow, "city"> | null | undefined): CityLogEntry[] {
  return [...(read(row?.city).log ?? [])].reverse();
}

/** Everything of theirs in town, as stored. */
export function cityOf(row: Pick<UserRow, "city"> | null | undefined) {
  return read(row?.city);
}
export type CityData = ReturnType<typeof cityOf>;

/**
 * Change their town data against the live sheet: `change` gets it as stored and returns the new one, or an error
 * message (nothing is written then).
 */
export async function changeCity(userId: string, change: (c: CityData) => CityData | string): Promise<CityData | { error: string }> {
  const u = await findUserById(userId);
  if (!u) return { error: "Không tìm thấy tài khoản" };
  let out: CityData | string = "";
  await updateRowWith("Users", u, (live) => {
    out = change(read(live.city));
    return typeof out === "string" ? {} : { city: JSON.stringify(out) };
  });
  return typeof out === "string" ? { error: out || "Không lưu được" } : out;
}

/** The race track's leaderboard: the best laps (one each, the active members'), fastest first. */
export async function lapBoard(top = 10): Promise<{ name: string; ms: number }[]> {
  const out: { name: string; ms: number }[] = [];
  for (const u of await listUsers()) {
    if (u.status !== "active" || u.mergedInto) continue;
    const c = read(u.city);
    if (c.lap) out.push({ name: u.name, ms: c.lap });
  }
  return out.sort((a, b) => a.ms - b.ms).slice(0, top);
}

/** The members (active), for the phone's contacts: id and name. */
export async function memberList(): Promise<{ id: string; name: string }[]> {
  return (await listUsers())
    .filter((u) => u.status === "active" && !u.mergedInto && u.role !== "guest")
    .map((u) => ({ id: u.id, name: u.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}
