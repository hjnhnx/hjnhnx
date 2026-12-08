import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import AlbumSync, { type SyncTour } from "@/components/places/AlbumSync";
import PlaceAlbum from "@/components/places/PlaceAlbum";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { MAX_ALBUM_PHOTOS } from "@/lib/album-limits";
import { listMoments, parseImages } from "@/lib/db/moments";
import { listPlacePhotos } from "@/lib/db/place-photos";
import { listPlaces } from "@/lib/db/places";
import { listUsers } from "@/lib/db/users";
import { formatDateRange } from "@/lib/format";
import { placeViews } from "@/lib/place-view";
import { toursWithPeople } from "@/lib/tour-view";

export const metadata = { title: "Album" };

/** Photos of one "đã ghé qua" place: everyone can look; admins and the place's members add, no review. */
export default async function PlaceAlbumPage({ params }: PageProps<"/places/[id]/album">) {
  const { id } = await params;
  const [viewer, views, photos, users] = await Promise.all([getCurrentUser(), placeViews(), listPlacePhotos(id), listUsers()]);
  const place = views.find((p) => p.id === id);
  if (!place) notFound();
  const me = viewer && !viewer.isFirstLogin ? viewer : null;
  const isAdmin = me?.role === "admin";
  const canUpload = !!me && (isAdmin || place.members.some((m) => m.id === me.id));
  const nameOf = new Map(users.map((u) => [u.id, u.name]));

  const placeRows = isAdmin ? await listPlaces() : [];
  const albumTourId = placeRows.find((p) => p.id === id)?.albumTourId ?? "";
  // A tour already synced into another album is not offered again.
  const takenTours = new Set(placeRows.filter((p) => p.id !== id && p.albumTourId).map((p) => p.albumTourId));
  // Admin sync: tours that have moment photos, this place's own tour first, then newest.
  let syncTours: SyncTour[] = [];
  let synced: { id: string; name: string } | undefined;
  let syncedCount = 0;
  if (isAdmin) {
    const [tours, moments] = await Promise.all([toursWithPeople(), listMoments()]);
    const imagesOf = new Map<string, string[]>(); // tour id → photo urls, oldest post first
    for (const m of [...moments].reverse()) {
      imagesOf.set(m.tourId, [...(imagesOf.get(m.tourId) ?? []), ...parseImages(m.images).map((i) => i.url)]);
    }
    syncTours = tours
      .map((t) => t.tour)
      .filter((t) => imagesOf.get(t.id)?.length && !takenTours.has(t.id))
      .sort((a, b) => Number(b.id === place.tour?.id) - Number(a.id === place.tour?.id) || b.startDate.localeCompare(a.startDate))
      .map((t) => ({
        id: t.id,
        name: t.name,
        dates: formatDateRange(t.startDate, t.endDate),
        photos: imagesOf.get(t.id)!.length,
        thumbs: imagesOf.get(t.id)!.slice(0, 6),
      }));
    const tour = albumTourId ? tours.find((t) => t.tour.id === albumTourId)?.tour : undefined;
    if (albumTourId) {
      synced = { id: albumTourId, name: tour?.name ?? "tour đã xoá" };
      // Same rule as unsyncAlbum: tagged rows, or older rows recognised by the tour's photos.
      const fromTour = new Set(moments.filter((m) => m.tourId === albumTourId).flatMap((m) => parseImages(m.images).map((i) => i.publicId)));
      syncedCount = photos.filter((p) => p.sourceTourId === albumTourId || (!p.sourceTourId && fromTour.has(p.publicId))).length;
    }
  }

  return (
    <>
      <PageHeader title={`Album · ${place.name}`} back={<BackLink href="/places" />} />
      <div className="space-y-3 p-4">
        <div>
          <h2 className="text-lg font-bold leading-snug">📍 {place.name}</h2>
          <p className="text-sm text-dim">
            {formatDateRange(place.date, place.date)} · {photos.length}/{MAX_ALBUM_PHOTOS} ảnh
          </p>
        </div>
        {isAdmin && (
          <AlbumSync
            placeId={id}
            tours={syncTours}
            defaultTourId={place.tour?.id}
            synced={synced}
            syncedCount={syncedCount}
          />
        )}
        {!canUpload && (
          <p className="rounded-xl bg-raised px-3 py-2 text-sm text-dim ring-1 ring-line">
            {me ? (
              "Chỉ admin và những người có tên ở địa điểm này mới đăng ảnh được."
            ) : (
              <>
                <Link href={`/login?next=/places/${id}/album`} className="font-semibold text-ember">
                  Đăng nhập
                </Link>{" "}
                để đăng ảnh nếu bạn đã đi cùng.
              </>
            )}
          </p>
        )}
        <PlaceAlbum
          placeId={id}
          canUpload={canUpload}
          room={MAX_ALBUM_PHOTOS - photos.length}
          photos={[...photos].reverse().map((p) => ({
            id: p.id,
            url: p.url,
            by: nameOf.get(p.userId) ?? "",
            canDelete: !!me && (p.userId === me.id || isAdmin),
          }))}
        />
      </div>
    </>
  );
}
