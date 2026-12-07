import "server-only";
import { nanoid } from "nanoid";
import { appendRow, readTable, updateRow, type Stored } from "./sheets";
import type { Row } from "./schema";

export type PlaceRow = Stored<"Places">;

export async function listPlaces() {
  return (await readTable("Places")).filter((p) => !p.deletedAt);
}

export async function findPlaceById(id: string) {
  return (await listPlaces()).find((p) => p.id === id) ?? null;
}

export async function createPlace(data: Partial<Row<"Places">>) {
  const now = new Date().toISOString();
  await appendRow("Places", { id: nanoid(10), createdAt: now, updatedAt: now, ...data });
}

export async function updatePlace(p: PlaceRow, patch: Partial<Row<"Places">>) {
  return updateRow("Places", p, { ...patch, updatedAt: new Date().toISOString() });
}

export function parseList(raw: string): string[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

/** From the tour form: keep a "đã ghé qua" place that follows this tour, or remove it. */
export async function syncTourPlace(tourId: string, want: boolean, actorId: string) {
  const current = (await listPlaces()).find((p) => p.tourId === tourId);
  if (want && !current) await createPlace({ tourId, createdBy: actorId });
  if (!want && current) await updatePlace(current, { deletedAt: new Date().toISOString() });
}
