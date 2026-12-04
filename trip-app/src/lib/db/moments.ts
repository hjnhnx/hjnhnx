import "server-only";
import { nanoid } from "nanoid";
import { appendRow, readTable, updateRow, type Stored } from "./sheets";
import type { Row } from "./schema";

export type MomentRow = Stored<"Moments">;
export type MomentImage = { url: string; publicId: string; w: number; h: number };

/** Live moments (not deleted), optionally of one tour; newest first. */
export async function listMoments(tourId?: string) {
  return (await readTable("Moments"))
    .filter((m) => !m.deletedAt && (!tourId || m.tourId === tourId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function findMomentById(id: string) {
  return (await readTable("Moments")).find((m) => m.id === id && !m.deletedAt) ?? null;
}

export function parseImages(raw: string): MomentImage[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v)
      ? v
          .filter((i) => i && typeof i.url === "string" && typeof i.publicId === "string")
          .map((i) => ({ url: i.url, publicId: i.publicId, w: Number(i.w) || 0, h: Number(i.h) || 0 }))
      : [];
  } catch {
    return [];
  }
}

export async function createMoment(data: Partial<Row<"Moments">>) {
  const now = new Date().toISOString();
  const row = { id: nanoid(10), likeCount: "0", commentCount: "0", createdAt: now, updatedAt: now, ...data };
  await appendRow("Moments", row);
  return row as Row<"Moments">;
}

export async function updateMoment(m: MomentRow, patch: Partial<Row<"Moments">>) {
  return updateRow("Moments", m, { ...patch, updatedAt: new Date().toISOString() });
}

export type TourMomentPreview = { count: number; photos: number; thumbs: string[] };

/** Per tour: how many moments/photos, and the newest few photo URLs (for the home cards). */
export async function momentPreviews(take = 4) {
  const map = new Map<string, TourMomentPreview>();
  for (const m of await listMoments()) {
    const p = map.get(m.tourId) ?? { count: 0, photos: 0, thumbs: [] };
    const imgs = parseImages(m.images);
    p.count++;
    p.photos += imgs.length;
    for (const i of imgs) if (p.thumbs.length < take) p.thumbs.push(i.url);
    map.set(m.tourId, p);
  }
  return map;
}
