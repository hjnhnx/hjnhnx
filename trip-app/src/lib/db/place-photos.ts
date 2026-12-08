import "server-only";
import { nanoid } from "nanoid";
import { appendRows, readTable, updateRow, updateRows, type Stored } from "./sheets";

export type PlacePhotoRow = Stored<"PlacePhotos">;

/** Live album photos, of one place or all; oldest first. */
export async function listPlacePhotos(placeId?: string) {
  return (await readTable("PlacePhotos"))
    .filter((p) => !p.deletedAt && (!placeId || p.placeId === placeId))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function findPlacePhoto(id: string) {
  return (await readTable("PlacePhotos")).find((p) => p.id === id && !p.deletedAt) ?? null;
}

/** One write for the whole batch; keeps the given order (each photo has who added it). */
export async function addPlacePhotos(
  placeId: string,
  images: { userId: string; url: string; publicId: string; w: number; h: number; sourceTourId?: string }[],
) {
  const now = new Date().toISOString();
  await appendRows(
    "PlacePhotos",
    images.map((img) => ({
      id: nanoid(10),
      placeId,
      userId: img.userId,
      url: img.url,
      publicId: img.publicId,
      w: String(img.w),
      h: String(img.h),
      createdAt: now,
      sourceTourId: img.sourceTourId ?? "",
    })),
  );
}

/** Photos (publicIds) a live album row still shows: a moment photo synced into an album is shared. */
export async function albumPublicIds() {
  return new Set((await listPlacePhotos()).map((p) => p.publicId));
}

export async function deletePlacePhoto(p: PlacePhotoRow) {
  return updateRow("PlacePhotos", p, { deletedAt: new Date().toISOString() });
}

export async function deletePlacePhotos(rows: PlacePhotoRow[]) {
  return updateRows("PlacePhotos", rows, { deletedAt: new Date().toISOString() });
}
