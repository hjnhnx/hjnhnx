import "server-only";
import { listUsers } from "./db/users";
import { openWishes } from "./db/wishes";
import { todayVN } from "./format";
import type { TourWithPeople } from "./tour-view";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Saturday and Sunday of the current week (Mon–Sun), Vietnam time. */
export function thisWeekend(today = todayVN()) {
  const dow = new Date(today + "T00:00:00Z").getUTCDay(); // 0 = Sunday
  const sat = addDays(today, dow === 0 ? -1 : 6 - dow);
  return { sat, sun: addDays(sat, 1) };
}

/** True when no tour touches this Saturday or Sunday. */
export function weekendIsFree(tours: TourWithPeople[], today = todayVN()) {
  const { sat, sun } = thisWeekend(today);
  return !tours.some(({ tour: t }) => t.startDate <= sun && (t.endDate || t.startDate) >= sat);
}

export type WishPerson = { id: string; name: string; avatarUrl: string };
export type WishGroup = { key: string; place: string; people: WishPerson[]; since: string };

/** Open wishes grouped by place, most wanted first. */
export async function wishGroups(): Promise<WishGroup[]> {
  const [wishes, users] = await Promise.all([openWishes(), listUsers()]);
  const byId = new Map(users.map((u) => [u.id, u]));
  const groups = new Map<string, WishGroup>();
  for (const w of [...wishes].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const u = byId.get(w.userId);
    if (!u || u.status !== "active" || u.mergedInto) continue;
    const g = groups.get(w.placeKey) ?? { key: w.placeKey, place: w.place, people: [], since: w.createdAt };
    if (!g.people.some((p) => p.id === u.id)) g.people.push({ id: u.id, name: u.name, avatarUrl: u.avatarUrl });
    groups.set(w.placeKey, g);
  }
  return [...groups.values()].sort((a, b) => b.people.length - a.people.length || b.since.localeCompare(a.since));
}
