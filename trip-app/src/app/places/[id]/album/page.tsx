import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import PlaceAlbum from "@/components/places/PlaceAlbum";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { albumKey, albumPlaces, allAlbums, canAddToAlbum } from "@/lib/album";
import { MAX_ALBUM_PHOTOS } from "@/lib/album-limits";
import { listUsers } from "@/lib/db/users";
import { formatDateRange } from "@/lib/format";
import { placeViews } from "@/lib/place-view";

export const metadata = { title: "Album" };

/**
 * A place's album (shared by every place of the same tour): the tour's moment photos,
 * live, plus photos uploaded here. Everyone can look; admins and the people who went add.
 */
export default async function PlaceAlbumPage({ params }: PageProps<"/places/[id]/album">) {
  const { id } = await params;
  const [viewer, views, users] = await Promise.all([getCurrentUser(), placeViews(), listUsers()]);
  const place = views.find((p) => p.id === id);
  if (!place) notFound();
  const group = albumPlaces(place, views).sort((a, b) => a.date.localeCompare(b.date));
  const photos = (await allAlbums(views)).get(albumKey(place)) ?? [];
  const uploads = photos.filter((p) => p.upload).length;
  const me = viewer && !viewer.isFirstLogin ? viewer : null;
  const isAdmin = me?.role === "admin";
  const canUpload = !!me && (await canAddToAlbum(me, id)).allowed;
  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  const title = place.tour?.name ?? place.name;

  return (
    <>
      <PageHeader title={`Album · ${title}`} back={<BackLink href="/places" />} />
      <div className="space-y-3 p-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold leading-snug">{place.tour ? `🏍 ${title}` : `📍 ${title}`}</h2>
          {group.length > 1 && <p className="text-sm text-dim">📍 {group.map((p) => p.name).join(" · ")}</p>}
          <p className="text-sm text-dim">
            {formatDateRange(group[0].date, group[group.length - 1].date)} · {photos.length} ảnh
            {place.tour && " (gồm ảnh khoảnh khắc của tour)"}
          </p>
          {place.tour && (
            <Link href={`/tours/${place.tour.id}`} className="inline-block text-sm font-semibold text-gold">
              Xem tour ›
            </Link>
          )}
        </div>
        {!canUpload && (
          <p className="rounded-xl bg-raised px-3 py-2 text-sm text-dim ring-1 ring-line">
            {me ? (
              "Chỉ admin và những người đã đi cùng mới đăng ảnh được."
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
          room={MAX_ALBUM_PHOTOS - uploads}
          photos={photos.map((p, i) => ({
            id: p.upload?.id ?? `m${i}`,
            url: p.url,
            by: nameOf.get(p.userId) ?? "",
            canDelete: !!p.upload && !!me && (p.upload.userId === me.id || isAdmin),
          }))}
        />
        {place.tour && <p className="text-center text-xs text-dim">Ảnh khoảnh khắc chỉ xoá được trong bài khoảnh khắc của tour.</p>}
      </div>
    </>
  );
}
