import "server-only";
import { nanoid } from "nanoid";
import { appendRow, readTable, updateRow, type Stored } from "./sheets";

export type WishRow = Stored<"Wishes">;

/** Wishes still open: not withdrawn and not turned into a tour yet. */
export async function openWishes() {
  return (await readTable("Wishes")).filter((w) => !w.deletedAt && !w.tourId);
}

export async function addWish(place: string, placeKey: string, userId: string) {
  await appendRow("Wishes", { id: nanoid(10), place, placeKey, userId, createdAt: new Date().toISOString() });
}

export async function withdrawWish(w: WishRow) {
  await updateRow("Wishes", w, { deletedAt: new Date().toISOString() });
}

/** After a tour is made from a wish, hide it (everyone's rows for that place). */
export async function markWishUsed(placeKey: string, tourId: string) {
  for (const w of (await openWishes()).filter((x) => x.placeKey === placeKey)) {
    await updateRow("Wishes", w, { tourId });
  }
}
