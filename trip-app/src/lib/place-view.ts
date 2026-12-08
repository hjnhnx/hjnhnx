import "server-only";
import { listPlaces, parseList, type PlaceRow } from "./db/places";
import { listUsers } from "./db/users";
import { todayVN } from "./format";
import { toursWithPeople } from "./tour-view";

export type PlacePerson = { id: string; name: string; avatarUrl: string };
export type PlaceView = {
  id: string;
  name: string;
  date: string;
  mapUrl: string;
  members: PlacePerson[];
  guests: string[];
  tour?: { id: string; name: string }; // made from a tour (shown as a link)
  followsTour: boolean;
};

/**
 * Places as shown: a place made from a tour follows the tour (name, end date, people)
 * until an admin edits it; a place whose tour was deleted is hidden.
 */
export async function placeViews(opts: { upToToday?: boolean } = {}) {
  const [places, tours, users] = await Promise.all([listPlaces(), toursWithPeople(), listUsers()]);
  const userById = new Map(users.map((u) => [u.id, u]));
  const tourById = new Map(tours.map((t) => [t.tour.id, t]));
  const today = todayVN();

  const person = (id: string): PlacePerson | null => {
    let u = userById.get(id);
    for (let i = 0; u?.mergedInto && i < 5; i++) u = userById.get(u.mergedInto);
    return u && u.status !== "deleted" ? { id: u.id, name: u.name, avatarUrl: u.avatarUrl } : null;
  };

  const views: PlaceView[] = [];
  for (const p of places) {
    const t = p.tourId ? tourById.get(p.tourId) : undefined;
    // Tour deleted: a place that followed it goes too; one with its own details stays, unlinked.
    if (p.tourId && !t && (p.detached !== "TRUE" || !p.name)) continue;
    const follows = !!t && p.detached !== "TRUE";
    const v: PlaceView = follows
      ? {
          id: p.id,
          name: t.tour.name,
          date: t.tour.endDate || t.tour.startDate,
          mapUrl: p.mapUrl,
          members: t.people.filter((x) => !x.guest).map((x) => ({ id: x.id, name: x.name, avatarUrl: x.avatarUrl })),
          guests: t.people.filter((x) => x.guest).map((x) => x.name),
          tour: { id: t.tour.id, name: t.tour.name },
          followsTour: true,
        }
      : {
          id: p.id,
          name: p.name,
          date: p.date,
          mapUrl: p.mapUrl,
          members: parseList(p.memberIds).flatMap((id) => person(id) ?? []),
          guests: parseList(p.guestNames),
          tour: t ? { id: t.tour.id, name: t.tour.name } : undefined,
          followsTour: false,
        };
    if (opts.upToToday && v.date > today) continue; // not visited yet
    views.push(v);
  }
  return views;
}

/** Newest day first; places of the same day share one box. */
export function groupByDate(views: PlaceView[]) {
  const groups = new Map<string, PlaceView[]>();
  for (const v of [...views].sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name))) {
    groups.set(v.date, [...(groups.get(v.date) ?? []), v]);
  }
  return [...groups.entries()].map(([date, places]) => ({ date, places }));
}

export function placeOfTour(places: PlaceRow[], tourId: string) {
  return places.find((p) => p.tourId === tourId) ?? null;
}
