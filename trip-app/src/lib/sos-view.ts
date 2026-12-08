import "server-only";
import { listSos, type SosRow } from "./db/sos";
import { listUsers, type PublicUser } from "./db/users";
import { parseList } from "./db/places";
import { SOS_ACTIVE_HOURS } from "./sos";
import { tourStatus } from "./tour-status";
import { toursWithPeople, type TourWithPeople } from "./tour-view";

/** The ongoing tour the user is on (the first, if several), or null. */
export function ongoingTourOf(userId: string, tours: TourWithPeople[]) {
  return tours.find((t) => tourStatus(t.tour) === "ongoing" && t.people.some((p) => p.id === userId)) ?? null;
}

/** Who an SOS goes to: the tour's people (with an account) and every admin. */
export async function sosRecipients(tour: TourWithPeople) {
  const admins = (await listUsers()).filter((u) => u.role === "admin" && u.status === "active").map((u) => u.id);
  return [...new Set([...tour.people.filter((p) => !p.guest).map((p) => p.id), ...admins])];
}

/** May this user see (and answer) the SOS: its tour's people and admins. */
export function canSeeSos(user: PublicUser, s: SosRow, tours: TourWithPeople[]) {
  if (user.role === "admin") return true;
  return !!tours.find((t) => t.tour.id === s.tourId)?.people.some((p) => p.id === user.id);
}

export const isActiveSos = (s: SosRow, now = Date.now()) => !s.resolvedAt && now - Date.parse(s.createdAt) < SOS_ACTIVE_HOURS * 3600_000;

/** For the layout: the user's ongoing tour, and SOS still open that they should see. */
export async function sosContext(user: PublicUser) {
  const [tours, alerts, users] = await Promise.all([toursWithPeople(), listSos(), listUsers()]);
  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  const active = alerts
    .filter((s) => isActiveSos(s) && canSeeSos(user, s, tours))
    .map((s) => ({
      id: s.id,
      kind: s.kind,
      name: nameOf.get(s.userId) ?? "",
      mine: s.userId === user.id,
      createdAt: s.createdAt,
      helpers: parseList(s.helpers).length,
    }));
  const anyOngoing = tours.some((t) => tourStatus(t.tour) === "ongoing");
  return { tour: ongoingTourOf(user.id, tours), anyOngoing, active };
}
