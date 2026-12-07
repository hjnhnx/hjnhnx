import "server-only";
import { nanoid } from "nanoid";
import { appendRow, appendRows, readTable, updateRow, type Stored } from "./sheets";
import type { Row } from "./schema";

export type JoinRow = Stored<"JoinRequests">;
export type JoinStatus = "pending" | "approved" | "rejected" | "cancelled";

export async function listJoinRequests() {
  return (await readTable("JoinRequests")).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function findJoinRequest(id: string) {
  return (await readTable("JoinRequests")).find((r) => r.id === id) ?? null;
}

export async function createJoinRequest(data: Partial<Row<"JoinRequests">>) {
  await appendRow("JoinRequests", { id: nanoid(10), status: "pending", createdAt: new Date().toISOString(), ...data });
}

export async function updateJoinRequest(r: JoinRow, patch: Partial<Row<"JoinRequests">>) {
  return updateRow("JoinRequests", r, patch);
}

/** Add one person to a tour (no-op if already in it). */
export async function addTourMember(tourId: string, userId: string, actorId: string) {
  const links = await readTable("TourMembers");
  if (links.some((l) => l.tourId === tourId && l.userId === userId)) return;
  await appendRows("TourMembers", [{ tourId, userId, addedBy: actorId, addedAt: new Date().toISOString() }]);
}
