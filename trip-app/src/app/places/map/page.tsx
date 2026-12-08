import Link from "next/link";
import BackLink from "@/components/BackLink";
import PlacesMap, { type MapSpot } from "@/components/places/PlacesMap";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { albumKey, allAlbums } from "@/lib/album";
import { formatDateRange } from "@/lib/format";
import { placeViews } from "@/lib/place-view";

export const metadata = { title: "Bản đồ những nơi đã đi" };

/** Every "đã ghé qua" place with a pin, on one map; admins also see which ones still need a pin. */
export default async function PlacesMapPage() {
  const [viewer, views] = await Promise.all([getCurrentUser(), placeViews({ upToToday: true })]);
  const albums = await allAlbums(views);
  const isAdmin = !!viewer && !viewer.isFirstLogin && viewer.role === "admin";

  // Places at (almost) the same spot share a pin: Tà Xùa twice is one pin with two cards.
  const bySpot = new Map<string, MapSpot>();
  for (const v of [...views].sort((a, b) => b.date.localeCompare(a.date))) {
    if (!v.pin) continue;
    const key = `${v.pin.lat.toFixed(3)},${v.pin.lng.toFixed(3)}`;
    const spot = bySpot.get(key) ?? { lat: v.pin.lat, lng: v.pin.lng, items: [] };
    spot.items.push({
      name: v.tour && v.followsTour ? v.tour.name : v.name,
      when: formatDateRange(v.date, v.date) + (v.tour && !v.followsTour ? ` · 🏍 ${v.tour.name}` : ""),
      albumHref: `/places/${v.id}/album`,
      photos: albums.get(albumKey(v))?.length ?? 0,
      tourHref: v.tour ? `/tours/${v.tour.id}` : undefined,
    });
    bySpot.set(key, spot);
  }
  const spots = [...bySpot.values()];
  const missing = views.filter((v) => !v.pin);

  return (
    <>
      <PageHeader title="Bản đồ" back={<BackLink href="/places" />} />
      <p className="px-4 pb-2 text-sm text-dim">
        🏍 {views.length - missing.length} nơi đã đi · {spots.length} điểm trên bản đồ
      </p>
      <div className="h-[calc(100dvh-12.5rem-env(safe-area-inset-bottom))] min-h-80">
        <PlacesMap spots={spots} />
      </div>
      <p className="px-4 pt-2 text-center text-xs text-dim">🇻🇳 Hoàng Sa, Trường Sa là của Việt Nam</p>
      {isAdmin && missing.length > 0 && (
        <div className="space-y-2 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Chưa có trên bản đồ ({missing.length})</p>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            {missing.map((v) => (
              <li key={v.id} className="flex items-center gap-2 px-3.5 py-2.5">
                <span className="min-w-0 flex-1 truncate">📍 {v.name}</span>
                <Link href={`/places/${v.id}/edit`} className="shrink-0 text-sm font-semibold text-ember">
                  Chọn vị trí
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
