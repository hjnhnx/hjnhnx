import "server-only";
import { listUsers } from "./db/users";
import { fold } from "./format";

/** Members to tick in the place form (plus anyone already ticked, even if they left). */
export async function placeMembers(keep: string[] = []) {
  const users = await listUsers();
  return users
    .filter((u) => u.role !== "guest" && !u.mergedInto && (u.status === "active" || keep.includes(u.id)))
    .map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl }))
    .sort((a, b) => fold(a.name).localeCompare(fold(b.name)));
}
