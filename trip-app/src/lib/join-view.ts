import "server-only";
import { listExpenses, tourIdsWithExpenses } from "./db/expenses";
import { listJoinRequests } from "./db/joins";
import type { PublicUser } from "./db/users";
import { tourStatus } from "./tour-status";
import type { TourWithPeople } from "./tour-view";

/**
 * What the join spot shows for a tour: "Xin tham gia" (upcoming tour), "Điểm danh"
 * (a tour that has started or ended, without expenses), the viewer's pending request, or nothing.
 */
export type JoinState = { kind: "join" | "claim" } | { kind: "pending"; requestId: string; claim: boolean };

/** A tour that has started or ended can still get people until it has expenses. */
export const isClaim = (tour: { startDate: string; endDate: string; closedAt: string }) => tourStatus(tour) !== "upcoming";

/**
 * Never for admins (they edit the tour) or people already in it.
 * Upcoming tours: everyone, visitors who are not logged in too (they ask with name + phone).
 * Other tours without expenses: logged-in members only ("Điểm danh").
 */
export async function joinStates(viewer: PublicUser | null, tours: TourWithPeople[]) {
  const me = viewer && !viewer.isFirstLogin ? viewer : null;
  const states = new Map<string, JoinState>();
  if (me?.role === "admin") return states;
  const [requests, expenses] = await Promise.all([me ? listJoinRequests() : [], me ? listExpenses() : []]);
  const mine = requests.filter((r) => r.userId === me?.id && r.status === "pending");
  const withExpenses = tourIdsWithExpenses(expenses);
  for (const { tour, people } of tours) {
    if (me && people.some((p) => p.id === me.id)) continue;
    const claim = isClaim(tour);
    if (claim && (!me || withExpenses.has(tour.id))) continue;
    const req = mine.find((r) => r.tourId === tour.id);
    states.set(tour.id, req ? { kind: "pending", requestId: req.id, claim } : { kind: claim ? "claim" : "join" });
  }
  return states;
}

/** Tours whose requests can still be reviewed: not closed, or closed without expenses. */
export function reviewableTours<T extends { id: string; closedAt: string }>(
  tours: T[],
  expenses: Parameters<typeof tourIdsWithExpenses>[0],
) {
  const withExpenses = tourIdsWithExpenses(expenses);
  return new Map(tours.filter((t) => !t.closedAt || !withExpenses.has(t.id)).map((t) => [t.id, t]));
}

/** Admin queue: pending requests of tours that can still take people, oldest first. */
export async function pendingJoinQueue(tours: TourWithPeople[]) {
  const [requests, expenses] = await Promise.all([listJoinRequests(), listExpenses()]);
  const open = reviewableTours(
    tours.map((t) => t.tour),
    expenses,
  );
  return requests
    .filter((r) => r.status === "pending" && open.has(r.tourId))
    .map((r) => ({ ...r, tour: open.get(r.tourId)!, claim: isClaim(open.get(r.tourId)!) }));
}
