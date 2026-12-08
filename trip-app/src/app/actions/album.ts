"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { getCurrentUserRow, requireAdmin, requireUser } from "@/lib/auth";
import { MAX_ALBUM_PHOTOS } from "@/lib/album-limits";
import { destroyAsset } from "@/lib/cloudinary";
import { listMoments, parseImages } from "@/lib/db/moments";
import { addPlacePhotos, deletePlacePhoto, deletePlacePhotos, findPlacePhoto, listPlacePhotos } from "@/lib/db/place-photos";
import { listPlaces, updatePlace } from "@/lib/db/places";
import { readTable } from "@/lib/db/sheets";
import { placeViews } from "@/lib/place-view";

type Result = { error: string } | { ok: true };
type Image = { url: string; publicId: string; w: number; h: number };

const validImage = (v: unknown): v is Image => {
  const i = v as Image;
  return (
    !!i &&
    typeof i.url === "string" &&
    typeof i.publicId === "string" &&
    i.url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`) &&
    /^trip-app\/places\/[\w-]+$/.test(i.publicId)
  );
};

function refresh(placeId: string) {
  revalidatePath(`/places/${placeId}/album`);
  revalidatePath("/places");
}

/** Admins, and members (with an account) who were at the place, add photos: no review. */
export async function addAlbumPhotos(placeId: string, images: Image[]): Promise<Result> {
  const user = await requireUser();
  const place = (await placeViews()).find((p) => p.id === placeId);
  if (!place) return { error: "Địa điểm không tồn tại hoặc đã bị xoá" };
  if (user.role !== "admin" && !place.members.some((m) => m.id === user.id)) {
    return { error: "Chỉ admin và người đã đi cùng mới đăng ảnh vào album này" };
  }
  if (!Array.isArray(images) || images.length === 0 || !images.every(validImage)) return { error: "Ảnh không hợp lệ" };
  const have = (await listPlacePhotos(placeId)).length;
  if (have + images.length > MAX_ALBUM_PHOTOS) {
    return { error: `Album tối đa ${MAX_ALBUM_PHOTOS} ảnh, chỉ còn chỗ cho ${Math.max(MAX_ALBUM_PHOTOS - have, 0)} ảnh` };
  }
  await addPlacePhotos(
    placeId,
    images.map((i) => ({ userId: user.id, url: i.url, publicId: i.publicId, w: Number(i.w) || 0, h: Number(i.h) || 0 })),
  );
  refresh(placeId);
  return { ok: true };
}

/** The person who added a photo deletes it (admins can delete any). */
export async function deleteAlbumPhoto(id: string): Promise<Result> {
  const user = await requireUser();
  const photo = await findPlacePhoto(id);
  if (!photo) return { error: "Ảnh không còn nữa" };
  if (photo.userId !== user.id && user.role !== "admin") return { error: "Bạn chỉ xoá được ảnh mình đăng" };
  await deletePlacePhoto(photo);
  // A photo synced from a moment still belongs to that moment (live or not): only drop the row.
  const fromMoment = (await readTable("Moments")).some((m) => m.images.includes(`"${photo.publicId}"`));
  const elsewhere = (await listPlacePhotos()).some((p) => p.publicId === photo.publicId); // in another album
  if (!fromMoment && !elsewhere) await destroyAsset(photo.publicId).catch(() => false);
  refresh(photo.placeId);
  return { ok: true };
}

/**
 * Admin: copy a tour's moment photos into the album (oldest post first). Photos already
 * in the album are skipped; stops at the album limit. The album shows the same files.
 */
export async function syncAlbumFromTour(placeId: string, tourId: string): Promise<{ error: string } | { added: number; skipped: number; full: number }> {
  const admin = await requireAdmin();
  const place = (await placeViews()).find((p) => p.id === placeId);
  if (!place) return { error: "Địa điểm không tồn tại hoặc đã bị xoá" };
  const rows = await listPlaces();
  const other = rows.find((p) => p.id !== placeId && p.albumTourId === tourId);
  if (other) return { error: "Tour này đã được đồng bộ vào album của địa điểm khác" };
  const moments = (await listMoments(tourId)).reverse(); // oldest first
  const images = moments.flatMap((m) => parseImages(m.images).map((i) => ({ ...i, authorId: m.authorId })));
  if (images.length === 0) return { error: "Tour này chưa có ảnh khoảnh khắc nào" };

  const have = await listPlacePhotos(placeId);
  const inAlbum = new Set(have.map((p) => p.publicId));
  const fresh = images.filter((i) => !inAlbum.has(i.publicId));
  const room = Math.max(MAX_ALBUM_PHOTOS - have.length, 0);
  const take = fresh.slice(0, room);
  // Each photo stays the moment author's, so they can delete it from the album too.
  if (take.length) {
    await addPlacePhotos(
      placeId,
      take.map((i) => ({ userId: i.authorId || admin.id, url: i.url, publicId: i.publicId, w: i.w, h: i.h, sourceTourId: tourId })),
    );
  }
  // Remember the tour: the next sync goes straight to it.
  const row = rows.find((p) => p.id === placeId);
  if (row && row.albumTourId !== tourId) await updatePlace(row, { albumTourId: tourId });
  refresh(placeId);
  return { added: take.length, skipped: images.length - fresh.length, full: fresh.length - take.length };
}

/**
 * Admin, with their password: undo a sync by mistake. Removes from the album only the photos
 * that came from the remembered tour (the files stay: they belong to the moments) and forgets
 * the tour, so it can be synced into the right album.
 */
export async function unsyncAlbum(placeId: string, password: string): Promise<{ error: string } | { removed: number }> {
  await requireAdmin();
  const actor = await getCurrentUserRow();
  if (!actor) return { error: "Phiên đăng nhập đã hết hạn" };
  if (!password || !(await bcrypt.compare(password, actor.passwordHash))) return { error: "Mật khẩu không đúng" };

  const row = (await listPlaces()).find((p) => p.id === placeId);
  if (!row) return { error: "Địa điểm không tồn tại hoặc đã bị xoá" };
  const tourId = row.albumTourId;
  if (!tourId) return { error: "Album này chưa đồng bộ tour nào" };
  // Rows synced before sourceTourId existed: recognised by the tour's moment photos (deleted posts too).
  const fromTour = new Set(
    (await readTable("Moments")).filter((m) => m.tourId === tourId).flatMap((m) => parseImages(m.images).map((i) => i.publicId)),
  );
  const synced = (await listPlacePhotos(placeId)).filter(
    (p) => p.sourceTourId === tourId || (!p.sourceTourId && fromTour.has(p.publicId)),
  );
  await deletePlacePhotos(synced);
  await updatePlace(row, { albumTourId: "" });
  refresh(placeId);
  return { removed: synced.length };
}
