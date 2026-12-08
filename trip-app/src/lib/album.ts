import "server-only";
import { listMoments, parseImages } from "./db/moments";
import { listPlacePhotos, type PlacePhotoRow } from "./db/place-photos";
import { placeViews, type PlaceView } from "./place-view";
import { toursWithPeople } from "./tour-view";

/**
 * A place's album: the moment photos of its tour (read live, so new posts show at once
 * and deleted ones go) plus photos uploaded straight into the album. Places of the same
 * tour share one album; a place without a tour has its own.
 */
export type AlbumPhoto = {
  url: string;
  userId: string;
  createdAt: string;
  upload?: PlacePhotoRow; // uploaded into the album (deletable); absent for a moment photo
};

/** The places sharing `place`'s album: every place of its tour, or just itself. */
export function albumPlaces(place: PlaceView, views: PlaceView[]) {
  return place.tour ? views.filter((v) => v.tour?.id === place.tour!.id) : [place];
}

/** Album key: one per tour, else one per place. */
export const albumKey = (p: PlaceView) => (p.tour ? `tour:${p.tour.id}` : `place:${p.id}`);

/** Every album's photos, by album key; newest first, each file once. */
export async function allAlbums(views: PlaceView[]) {
  const [uploads, moments] = await Promise.all([listPlacePhotos(), listMoments()]);
  const keyOfPlace = new Map(views.map((v) => [v.id, albumKey(v)]));
  const tourKeys = new Set(views.flatMap((v) => (v.tour ? [`tour:${v.tour.id}`] : [])));
  const albums = new Map<string, AlbumPhoto[]>();
  const seen = new Map<string, Set<string>>(); // album key → publicIds
  const add = (key: string, publicId: string, photo: AlbumPhoto) => {
    const ids = seen.get(key) ?? new Set<string>();
    if (ids.has(publicId)) return;
    ids.add(publicId);
    seen.set(key, ids);
    albums.set(key, [...(albums.get(key) ?? []), photo]);
  };
  // Moment photos first, so a moment photo that was also copied in by the old sync shows once (as a moment photo).
  for (const m of moments) {
    const key = `tour:${m.tourId}`;
    if (!tourKeys.has(key)) continue;
    for (const img of parseImages(m.images)) add(key, img.publicId, { url: img.url, userId: m.authorId, createdAt: m.createdAt });
  }
  for (const u of uploads) {
    const key = keyOfPlace.get(u.placeId);
    if (key) add(key, u.publicId, { url: u.url, userId: u.userId, createdAt: u.createdAt, upload: u });
  }
  for (const list of albums.values()) list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return albums;
}

/**
 * Who may add photos to a place's album: admins, the people of any place sharing the
 * album, and the people of the linked tour (members with an account).
 */
export async function canAddToAlbum(user: { id: string; role: string }, placeId: string) {
  const views = await placeViews();
  const place = views.find((p) => p.id === placeId);
  if (!place) return { place: null, group: [], allowed: false };
  const group = albumPlaces(place, views);
  if (user.role === "admin") return { place, group, allowed: true };
  const inPlace = group.some((p) => p.members.some((m) => m.id === user.id));
  const tour = place.tour ? (await toursWithPeople()).find((t) => t.tour.id === place.tour!.id) : undefined;
  const inTour = !!tour?.people.some((p) => p.id === user.id);
  return { place, group, allowed: inPlace || inTour };
}

/** Up to `n` album photos (moment and uploaded) picked at random, each file once. */
export async function randomAlbumPhotos(n: number) {
  const views = await placeViews({ upToToday: true });
  const seen = new Set<string>();
  const pool = [...(await allAlbums(views)).values()].flat().filter((p) => !seen.has(p.url) && seen.add(p.url));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n).map((p) => p.url);
}
