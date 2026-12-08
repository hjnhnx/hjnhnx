"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { canAddToAlbum } from "@/lib/album";
import { MAX_ALBUM_PHOTOS } from "@/lib/album-limits";
import { destroyAsset } from "@/lib/cloudinary";
import { addPlacePhotos, deletePlacePhoto, findPlacePhoto, listPlacePhotos } from "@/lib/db/place-photos";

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

function refresh() {
  revalidatePath("/places", "layout"); // the list and every album page
  revalidatePath("/about");
}

/** Add photos straight into the album: no review; at most MAX_ALBUM_PHOTOS uploads per album. */
export async function addAlbumPhotos(placeId: string, images: Image[]): Promise<Result> {
  const user = await requireUser();
  const { place, group, allowed } = await canAddToAlbum(user, placeId);
  if (!place) return { error: "Địa điểm không tồn tại hoặc đã bị xoá" };
  if (!allowed) return { error: "Chỉ admin và người đã đi cùng mới đăng ảnh vào album này" };
  if (!Array.isArray(images) || images.length === 0 || !images.every(validImage)) return { error: "Ảnh không hợp lệ" };
  const ids = new Set(group.map((p) => p.id));
  const have = (await listPlacePhotos()).filter((p) => ids.has(p.placeId)).length;
  if (have + images.length > MAX_ALBUM_PHOTOS) {
    return { error: `Album nhận tối đa ${MAX_ALBUM_PHOTOS} ảnh đăng thẳng, chỉ còn chỗ cho ${Math.max(MAX_ALBUM_PHOTOS - have, 0)} ảnh` };
  }
  await addPlacePhotos(
    placeId,
    images.map((i) => ({ userId: user.id, url: i.url, publicId: i.publicId, w: Number(i.w) || 0, h: Number(i.h) || 0 })),
  );
  refresh();
  return { ok: true };
}

/** The person who uploaded a photo deletes it (admins can delete any). Moment photos are deleted from their post. */
export async function deleteAlbumPhoto(id: string): Promise<Result> {
  const user = await requireUser();
  const photo = await findPlacePhoto(id);
  if (!photo) return { error: "Ảnh không còn nữa" };
  if (photo.userId !== user.id && user.role !== "admin") return { error: "Bạn chỉ xoá được ảnh mình đăng" };
  await deletePlacePhoto(photo);
  // Only files uploaded into an album belong to it (old synced rows point at moment files).
  if (photo.publicId.startsWith("trip-app/places/")) await destroyAsset(photo.publicId).catch(() => false);
  refresh();
  return { ok: true };
}
