import Link from "next/link";
import Avatar from "@/components/Avatar";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { albumKey, allAlbums } from "@/lib/album";
import { formatDateRange } from "@/lib/format";
import { placeViews, type PlaceView } from "@/lib/place-view";

export const metadata = { title: "Đã ghé qua" };

const WEEKDAY = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  timeZone: "UTC",
});

/** Shown under each place's people, taking turns so neighbouring places never repeat one. */
const FORGOT = [
  "Còn có 1 vài thành viên khác nữa nhưng mình không nhớ được hết 😅",
  "Hình như còn vài anh em nữa, mà trí nhớ có hạn quá 🤭",
  "Ai đi cùng mà chưa thấy tên thì nhận vơ giúp mình nhé 😆",
  "Danh sách chưa đủ đâu, chỉ là mình quên mất vài cái tên thôi 🙈",
  "Còn mấy gương mặt quen nữa, mình sẽ nhớ ra sớm thôi 😁",
  "Đi đông vui lắm, chỉ tiếc là não không lưu được hết tên 🤯",
  "Nếu bạn có mặt mà không thấy tên, đừng giận nha, mình xin lỗi trước, mình không nhớ được hết 🙏",
  "Thêm vài chiến hữu nữa mà ký ức đã bị gió đèo thổi bay mất 🌬️",
  "Ảnh thì còn, tên thì quên, mong mọi người thông cảm 😂",
  "Vẫn còn vài người nữa, ai nhớ thì nhắc admin thêm vào giúp nhé 😉",
];

/** One timeline item: the places of one tour together, or the other places of one day. */
type Entry = { key: string; first: string; last: string; tour?: { id: string; name: string }; places: PlaceView[] };

/** Timeline of places the group has been, newest at the top; a tour's places share one box, other places one box per day. */
export default async function PlacesPage() {
  const [viewer, views] = await Promise.all([getCurrentUser(), placeViews({ upToToday: true })]);
  const albums = await allAlbums(views);
  const isAdmin = !!viewer && !viewer.isFirstLogin && viewer.role === "admin";
  const loggedIn = !!viewer && !viewer.isFirstLogin;

  const byKey = new Map<string, Entry>();
  for (const v of views) {
    const key = v.tour ? `tour:${v.tour.id}` : `day:${v.date}`;
    const e = byKey.get(key) ?? { key, first: v.date, last: v.date, tour: v.tour, places: [] };
    e.places.push(v);
    if (v.date < e.first) e.first = v.date;
    if (v.date > e.last) e.last = v.date;
    byKey.set(key, e);
  }
  const entries = [...byKey.values()].sort((a, b) => b.last.localeCompare(a.last) || a.key.localeCompare(b.key));
  // In a tour box places go in the order they were visited; a day box sorts by name.
  for (const e of entries) e.places.sort((a, b) => (e.tour ? a.date.localeCompare(b.date) : 0) || a.name.localeCompare(b.name));
  const days = new Set(views.map((v) => v.date)).size;

  // Who was there: per place, or once for a whole tour box (everyone at any of its places).
  const peopleOf = (places: PlaceView[]) => {
    const members = new Map(places.flatMap((p) => p.members).map((m) => [m.id, m]));
    const guests = [...new Set(places.flatMap((p) => p.guests))];
    return { members: [...members.values()], guests };
  };
  // The "chưa nhớ hết tên" line takes turns over the lists shown, top to bottom.
  const lists = entries.flatMap((e) => (e.tour ? [{ id: e.key, ...peopleOf(e.places) }] : e.places.map((p) => ({ id: p.id, ...peopleOf([p]) }))));
  const forgotIndex = new Map(
    lists.filter((l) => l.members.length + l.guests.length > 0).map((l, i) => [l.id, i % FORGOT.length]),
  );
  const peopleBlock = (id: string, { members, guests }: { members: PlaceView["members"]; guests: string[] }) => (
    <>
      {members.length + guests.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {members.map((m) => {
            const chip = (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-raised py-0.5 pl-0.5 pr-2.5 text-xs ring-1 ring-line">
                <Avatar url={m.avatarUrl} size={20} />
                {m.name}
              </span>
            );
            return loggedIn ? (
              <Link key={m.id} href={`/members/${m.id}`}>
                {chip}
              </Link>
            ) : (
              <span key={m.id}>{chip}</span>
            );
          })}
          {guests.map((g) => (
            <span key={g} className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs text-dim ring-1 ring-line">
              {g}
            </span>
          ))}
        </div>
      )}
      <p className="text-xs italic text-dim">
        {members.length + guests.length > 0 ? FORGOT[forgotIndex.get(id) ?? 0] : "Quá đông người tham gia, viết không hết được 😆"}
      </p>
    </>
  );

  const albumButton = (p: PlaceView) => (
    <Link
      href={`/places/${p.id}/album`}
      className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold text-ember ring-1 ring-ember/30 active:bg-ember/10"
    >
      📷 Album{p.tour ? " tour" : ""}
      {albums.get(albumKey(p))?.length ? ` · ${albums.get(albumKey(p))!.length} ảnh` : ""}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Đã ghé qua"
        action={
          isAdmin ? (
            <Link
              href="/places/new"
              className="rounded-full bg-ember px-3.5 py-1.5 text-sm font-semibold text-white shadow-lg shadow-ember/25"
            >
              + Thêm
            </Link>
          ) : undefined
        }
      />
      {entries.length === 0 ? (
        <div className="space-y-2 py-16 text-center">
          <div className="text-4xl">🗺️</div>
          <p className="text-dim">Chưa có địa điểm nào</p>
          {isAdmin && (
            <Link href="/places/new" className="font-semibold text-ember">
              Thêm địa điểm đầu tiên
            </Link>
          )}
        </div>
      ) : (
        <div className="p-4">
          <p className="mb-4 text-sm text-dim">
            {views.length} địa điểm · {days} ngày
          </p>
          <ol className="relative space-y-5 border-l-2 border-line pl-5">
            {/* The top of the timeline: the journey goes on. */}
            <li className="relative">
              <span className="absolute -left-[29px] top-1 h-4 w-4 animate-pulse rounded-full bg-gold ring-4 ring-bg" />
              <p className="text-sm font-semibold italic text-gold">
                🧭 Chúng mình vẫn đang cùng nhau khám phá thêm nhiều địa điểm mới lạ…
              </p>
            </li>
            {entries.map((e) => {
              const multiDay = e.first !== e.last;
              return (
                <li key={e.key} className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-ember ring-4 ring-bg" />
                  <p className="mb-2 text-sm font-semibold text-gold">
                    {formatDateRange(e.first, e.last)}
                    {!multiDay && (
                      <span className="font-normal capitalize text-dim"> · {WEEKDAY.format(new Date(e.first + "T00:00:00Z"))}</span>
                    )}
                  </p>
                  <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                    {e.tour && (
                      <div className="flex items-center gap-2 bg-gold/5 px-3.5 py-2.5">
                        <p className="min-w-0 flex-1 truncate font-bold text-gold">🏍 {e.tour.name}</p>
                        <Link
                          href={`/tours/${e.tour.id}`}
                          className="shrink-0 rounded-full px-3 py-1 text-sm font-semibold text-gold ring-1 ring-gold/30 active:bg-gold/10"
                        >
                          Xem tour
                        </Link>
                      </div>
                    )}
                    {e.places.map((p) => (
                      <div key={p.id} className="space-y-2 p-3.5">
                        <div className="flex items-start gap-2">
                          <p className="min-w-0 flex-1 font-semibold leading-snug">
                            📍 {p.name}
                            {e.tour && multiDay && <span className="font-normal text-dim"> · {formatDateRange(p.date, p.date)}</span>}
                          </p>
                          {isAdmin && (
                            <Link href={`/places/${p.id}/edit`} className="shrink-0 text-sm font-semibold text-ember">
                              Sửa
                            </Link>
                          )}
                        </div>
                        {(p.mapUrl || (!p.tour && isAdmin)) && (
                          <div className="flex flex-wrap gap-2 text-sm">
                            {p.mapUrl && (
                              <a
                                href={p.mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-full px-3 py-1 font-semibold text-sky-300 ring-1 ring-sky-300/30 active:bg-sky-300/10"
                              >
                                🗺 Mở bản đồ
                              </a>
                            )}
                            {!p.tour && isAdmin && (
                              <Link
                                href={`/tours/new?place=${p.id}`}
                                className="rounded-full px-3 py-1 font-semibold text-gold ring-1 ring-gold/40 active:bg-gold/10"
                              >
                                + Tạo tour
                              </Link>
                            )}
                          </div>
                        )}
                        {/* A place on its own lists its people and album; a tour box does that once, below its places. */}
                        {!e.tour && (
                          <>
                            {peopleBlock(p.id, peopleOf([p]))}
                            {albumButton(p)}
                          </>
                        )}
                      </div>
                    ))}
                    {e.tour && (
                      <div className="space-y-2 p-3.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-dim">👥 Thành viên</p>
                        {peopleBlock(e.key, peopleOf(e.places))}
                      </div>
                    )}
                    {e.tour && <div className="p-3.5">{albumButton(e.places[0])}</div>}
                  </div>
                </li>
              );
            })}
            {/* The very start of the timeline. */}
            <li className="relative pt-1">
              <span className="absolute -left-[29px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-line ring-4 ring-bg" />
              <p className="text-sm italic text-dim">🏍️ Trước đó, họ là những biker solo…</p>
            </li>
          </ol>
        </div>
      )}
    </>
  );
}
