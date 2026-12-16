import "server-only";
import { listMoments } from "./db/moments";
import { listTours } from "./db/tours";
import { listUsers, type PublicUser } from "./db/users";
import { fold } from "./format";
import { momentSocial, shuffle, toMomentViews } from "./moment-view";

export const FEED_PAGE = 20;
const FRESH_DAYS = 7; // moments posted this recently come first, newest first
export type FeedQuery = { tag: string; q: string; seed: number; offset: number };

/**
 * One page of the mixed moments feed. No filter: the last FRESH_DAYS' moments first (newest first), then the
 * rest in a random order from `seed` (stable across pages). With a tag or a search: newest first. Search matches the text, the author's
 * name, the tour's name and its tag, ignoring accents and case.
 */
export async function momentFeed({ tag, q, seed, offset }: FeedQuery, viewer: PublicUser | null) {
  const me = viewer && !viewer.isFirstLogin ? viewer : null;
  const [moments, tours, users, social] = await Promise.all([listMoments(), listTours(), listUsers(), momentSocial(me)]);
  const tourById = new Map(tours.map((t) => [t.id, t]));
  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  let pool = moments.filter((m) => tourById.has(m.tourId)); // skip deleted tours
  const tagsWithMoments = tours.filter((t) => pool.some((m) => m.tourId === t.id)).map((t) => t.tag);

  if (tag) pool = pool.filter((m) => tourById.get(m.tourId)!.tag === tag);
  const needle = fold(q.trim());
  if (needle) {
    pool = pool.filter((m) => {
      const t = tourById.get(m.tourId)!;
      return [m.content, nameOf.get(m.authorId) ?? "", t.name, t.tag].some((s) => fold(s).includes(needle));
    });
  }
  if (!tag && !needle) {
    // (the pool is newest first already)
    const since = new Date(Date.now() - FRESH_DAYS * 86_400_000).toISOString();
    const fresh = pool.filter((m) => m.createdAt >= since);
    pool = [...fresh, ...shuffle(pool.slice(fresh.length), seed)];
  }

  const page = pool.slice(offset, offset + FEED_PAGE);
  return {
    items: toMomentViews(page, me, users, social, tourById),
    total: pool.length,
    hasMore: offset + FEED_PAGE < pool.length,
    tags: tagsWithMoments,
  };
}
