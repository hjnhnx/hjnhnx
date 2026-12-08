"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { momentFeed, type FeedQuery } from "@/lib/moment-feed";
import { destroyAsset } from "@/lib/cloudinary";
import { albumPublicIds } from "@/lib/db/place-photos";
import { MAX_MOMENT_IMAGES } from "@/lib/moment-limits";
import { createMoment, findMomentById, parseImages, updateMoment, type MomentImage } from "@/lib/db/moments";
import type { FormState } from "@/lib/profile-input";
import { tourWithPeople } from "@/lib/tour-view";

function checkMoment(content: string, images: MomentImage[]) {
  if (images.length === 0) return "Chọn ít nhất 1 ảnh";
  if (images.length > MAX_MOMENT_IMAGES) return `Tối đa ${MAX_MOMENT_IMAGES} ảnh mỗi bài`;
  const prefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
  if (images.some((i) => !i.url.startsWith(prefix) || !i.publicId.startsWith("trip-app/moments/"))) return "Ảnh không hợp lệ";
  if (content.length > 2000) return "Nội dung tối đa 2000 ký tự";
  return null;
}

/** Post a moment to a tour: only logged-in people of that tour (also after it has ended). */
export async function postMoment(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const tourId = String(form.get("tourId") ?? "");
  const content = String(form.get("content") ?? "").trim();
  const images = parseImages(String(form.get("images") ?? ""));

  const found = await tourWithPeople(tourId);
  if (!found) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  if (!found.people.some((p) => p.id === user.id)) {
    return { error: "Chỉ người tham gia tour mới đăng được khoảnh khắc" };
  }
  const bad = checkMoment(content, images);
  if (bad) return { error: bad };

  await createMoment({ tourId, authorId: user.id, content, images: JSON.stringify(images) });
  revalidatePath(`/tours/${tourId}`);
  revalidatePath("/moments");
  redirect(`/tours/${tourId}`);
}

/** Author only: change the text and photos. Photos taken out are deleted from Cloudinary. */
export async function editMoment(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const m = await findMomentById(String(form.get("id") ?? ""));
  if (!m) return { error: "Bài không tồn tại hoặc đã bị xoá" };
  if (m.authorId !== user.id) return { error: "Chỉ người đăng mới sửa được bài này" };
  const content = String(form.get("content") ?? "").trim();
  const images = parseImages(String(form.get("images") ?? ""));
  const bad = checkMoment(content, images);
  if (bad) return { error: bad };

  const kept = new Set(images.map((i) => i.publicId));
  const removed = parseImages(m.images).filter((i) => !kept.has(i.publicId));
  await updateMoment(m, { content, images: JSON.stringify(images) });
  const inAlbum = await albumPublicIds(); // synced into a place album: keep the file
  await Promise.all(removed.filter((i) => !inAlbum.has(i.publicId)).map((i) => destroyAsset(i.publicId).catch(() => false)));
  revalidatePath(`/tours/${m.tourId}`);
  revalidatePath("/moments");
  redirect(`/tours/${m.tourId}`);
}

/** Author or admin. Soft delete; the photos are removed from Cloudinary unless an album still shows them. */
export async function deleteMoment(id: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const m = await findMomentById(id);
  if (!m) return { error: "Bài không tồn tại hoặc đã bị xoá" };
  if (user.role !== "admin" && m.authorId !== user.id) return { error: "Bạn không thể xoá bài này" };
  await updateMoment(m, { deletedAt: new Date().toISOString() });
  const inAlbum = await albumPublicIds(); // synced into a place album: keep the file
  await Promise.all(
    parseImages(m.images)
      .filter((i) => !inAlbum.has(i.publicId))
      .map((i) => destroyAsset(i.publicId).catch(() => false)),
  );
  revalidatePath(`/tours/${m.tourId}`);
  revalidatePath("/moments");
  return { ok: true };
}

/** Next page of the mixed feed (infinite scroll). Public, like the feed itself. */
export async function loadMoreMoments(query: FeedQuery) {
  const viewer = await getCurrentUser();
  const { items, hasMore } = await momentFeed(
    {
      tag: String(query.tag ?? ""),
      q: String(query.q ?? "").slice(0, 100),
      seed: Number(query.seed) || 1,
      offset: Math.max(0, Math.min(Number(query.offset) || 0, 10_000)),
    },
    viewer,
  );
  return { items, hasMore };
}
