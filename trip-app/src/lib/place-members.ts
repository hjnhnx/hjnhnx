import "server-only";
import { listTours } from "./db/tours";
import { listUsers } from "./db/users";
import { formatDateRange } from "./format";
import { fold } from "./format";

/** Members to tick in the place form (plus anyone already ticked, even if they left). */
export async function placeMembers(keep: string[] = []) {
  const users = await listUsers();
  return users
    .filter((u) => u.role !== "guest" && !u.mergedInto && (u.status === "active" || keep.includes(u.id)))
    .map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl }))
    .sort((a, b) => fold(a.name).localeCompare(fold(b.name)));
}

/** Tours a place can be linked to, newest first. */
export async function placeTourOptions() {
  return (await listTours())
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .map((t) => ({ id: t.id, name: t.name, dates: formatDateRange(t.startDate, t.endDate) }));
}
