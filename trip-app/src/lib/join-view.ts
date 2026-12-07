import "server-only";
import { listJoinRequests } from "./db/joins";
import type { PublicUser } from "./db/users";
import { tourStatus } from "./tour-status";
import type { TourWithPeople } from "./tour-view";

/** What the "Xin tham gia" spot shows for a tour: a button, the viewer's pending request, or nothing. */
export type JoinState = { kind: "join" } | { kind: "pending"; requestId: string };

/**
 * Only upcoming tours, never for admins (they edit the tour) or people already in it.
 * Visitors who are not logged in always get the button (they ask with name + phone).
 */
export async function joinStates(viewer: PublicUser | null, tours: TourWithPeople[]) {
  const me = viewer && !viewer.isFirstLogin ? viewer : null;
  const mine = me ? (await listJoinRequests()).filter((r) => r.userId === me.id && r.status === "pending") : [];
  const states = new Map<string, JoinState>();
  for (const { tour, people } of tours) {
    if (tourStatus(tour) !== "upcoming" || me?.role === "admin") continue;
    if (me && people.some((p) => p.id === me.id)) continue;
    const req = mine.find((r) => r.tourId === tour.id);
    states.set(tour.id, req ? { kind: "pending", requestId: req.id } : { kind: "join" });
  }
  return states;
}

/** Admin queue: pending requests of live tours that are not finished, oldest first. */
export async function pendingJoinQueue(tours: TourWithPeople[]) {
  const open = new Map(tours.filter((t) => !t.tour.closedAt).map((t) => [t.tour.id, t.tour]));
  return (await listJoinRequests()).filter((r) => r.status === "pending" && open.has(r.tourId)).map((r) => ({ ...r, tour: open.get(r.tourId)! }));
}
