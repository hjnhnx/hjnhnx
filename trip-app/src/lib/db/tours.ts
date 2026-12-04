import "server-only";
import { nanoid } from "nanoid";
import { appendRow, appendRows, clearRows, readTable, updateRow, type Stored } from "./sheets";
import type { Row } from "./schema";
import { createUser, listUsers, type UserRow } from "./users";
import { fold } from "@/lib/format";
import { guestPhone } from "@/lib/phone";

export type TourRow = Stored<"Tours">;

/** Tours not deleted, newest trip first. */
export async function listTours() {
  return (await readTable("Tours"))
    .filter((t) => !t.deletedAt)
    .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.createdAt.localeCompare(a.createdAt));
}

export async function findTourById(id: string) {
  return (await readTable("Tours")).find((t) => t.id === id && !t.deletedAt) ?? null;
}

export async function createTour(data: Partial<Row<"Tours">>) {
  const now = new Date().toISOString();
  const row = { id: nanoid(10), createdAt: now, updatedAt: now, ...data };
  await appendRow("Tours", row);
  return row as Row<"Tours">;
}

export async function updateTour(tour: TourRow, patch: Partial<Row<"Tours">>) {
  return updateRow("Tours", tour, { ...patch, updatedAt: new Date().toISOString() });
}

/** "Đà Lạt mộng mơ", 2026 → "dalat-mong-mo-2026"; unique among tours (adds -2, -3…). */
export async function uniqueTag(base: string, exceptTourId?: string) {
  const taken = new Set(
    (await readTable("Tours")).filter((t) => !t.deletedAt && t.id !== exceptTourId).map((t) => t.tag),
  );
  let tag = base;
  for (let i = 2; taken.has(tag); i++) tag = `${base}-${i}`;
  return tag;
}

export function slugTag(name: string, startDate: string) {
  const slug = fold(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  const year = startDate.slice(0, 4);
  return [slug || "tour", year].filter(Boolean).join("-");
}

/** userId → tourIds and tourId → member rows, from one read. */
export async function tourMemberRows() {
  return readTable("TourMembers");
}

export async function listTourMemberIds(tourId: string) {
  return (await readTable("TourMembers")).filter((m) => m.tourId === tourId).map((m) => m.userId);
}

/** Make the tour's member list exactly `userIds`: add the missing rows, blank the removed ones. */
export async function setTourMembers(tourId: string, userIds: string[], actorId: string) {
  const current = (await readTable("TourMembers")).filter((m) => m.tourId === tourId);
  const want = new Set(userIds);
  const have = new Set(current.map((m) => m.userId));
  const now = new Date().toISOString();
  await clearRows("TourMembers", current.filter((m) => !want.has(m.userId)));
  await appendRows(
    "TourMembers",
    [...want].filter((id) => !have.has(id)).map((userId) => ({ tourId, userId, addedBy: actorId, addedAt: now })),
  );
}

/** Guests: people outside the group, name only, reusable across tours. */
export async function listGuests() {
  return (await listUsers()).filter((u) => u.role === "guest" && u.status === "active" && !u.mergedInto);
}

/**
 * The person for a new guest entry. With a phone: a member or guest with that phone.
 * Without: a guest with the same name (ignoring accents/case). Else a new guest.
 */
export async function findOrCreateGuest(
  g: { name: string; phone: string },
  actorId: string,
  users: UserRow[],
) {
  const live = users.filter((u) => !u.mergedInto && u.status === "active");
  const member = g.phone ? live.find((u) => u.role !== "guest" && u.phone === g.phone) : undefined;
  if (member) return member.id;
  const guest = live.find(
    (u) => u.role === "guest" && (g.phone ? guestPhone(u) === g.phone : fold(u.name).trim() === fold(g.name).trim()),
  );
  if (guest) return guest.id;
  const created = await createUser({ name: g.name, phone: g.phone, role: "guest", status: "active", createdBy: actorId });
  users.push(created as UserRow); // so a second entry with the same phone reuses it
  return created.id!;
}
