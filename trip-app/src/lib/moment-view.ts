import "server-only";
import { randomInt } from "node:crypto";
import type { MomentView } from "@/components/moments/MomentCard";
import { commentsByMoment, likedBy } from "./db/moment-social";
import { parseImages, type MomentRow } from "./db/moments";
import type { TourRow } from "./db/tours";
import type { PublicUser, UserRow } from "./db/users";

/** "5 phút trước", "Hôm qua", else "12/03/2026" (Vietnam time). */
export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "Vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  if (s < 2 * 86400) return "Hôm qua";
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** What the viewer hearted, and the comments of each moment. */
export async function momentSocial(viewer: PublicUser | null) {
  const [liked, comments] = await Promise.all([
    viewer && !viewer.isFirstLogin ? likedBy(viewer.id) : Promise.resolve(new Set<string>()),
    commentsByMoment(),
  ]);
  return { liked, comments };
}
export type MomentSocial = Awaited<ReturnType<typeof momentSocial>>;

export function toMomentViews(
  rows: MomentRow[],
  viewer: PublicUser | null,
  users: UserRow[],
  social: MomentSocial,
  tours?: Map<string, TourRow>, // pass to show the tour tag (mixed feed)
): MomentView[] {
  const byId = new Map(users.map((u) => [u.id, u]));
  return rows.map((m) => {
    const a = byId.get(m.authorId);
    const t = tours?.get(m.tourId);
    const comments = social.comments.get(m.id) ?? [];
    return {
      id: m.id,
      author: { name: a?.name ?? "?", avatarUrl: a?.status === "active" ? a.avatarUrl : "" },
      when: timeAgo(m.createdAt),
      content: m.content,
      images: parseImages(m.images).map(({ url, w, h }) => ({ url, w, h })),
      tour: t ? { id: t.id, name: t.name, tag: t.tag } : undefined,
      canEdit: !!viewer && !viewer.isFirstLogin && viewer.id === m.authorId,
      canDelete: !!viewer && !viewer.isFirstLogin && (viewer.role === "admin" || viewer.id === m.authorId),
      canLike: !!viewer && !viewer.isFirstLogin,
      liked: social.liked.has(m.id),
      comments: comments.length,
      // the 2 newest, shown under the moment in a feed (oldest of the two first)
      latestComments: comments.slice(-2).map((c) => ({ id: c.id, author: byId.get(c.authorId)?.name ?? "?", content: c.content })),
    };
  });
}

/** Deterministic shuffle (mulberry32), so "load more" keeps the same random order. */
export function shuffle<T>(list: T[], seed: number): T[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A fresh shuffle seed for a new visit to the mixed feed. */
export function newSeed() {
  return randomInt(1, 2 ** 31);
}
