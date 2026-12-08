import Link from "next/link";
import Avatar from "@/components/Avatar";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { albumKey, allAlbums } from "@/lib/album";
import { formatDateRange } from "@/lib/format";
import { groupByDate, placeViews, type PlaceView } from "@/lib/place-view";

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

/** Timeline of places the group has been, newest at the top; same-day places share a box. */
export default async function PlacesPage() {
  const [viewer, views] = await Promise.all([getCurrentUser(), placeViews({ upToToday: true })]);
  const albums = await allAlbums(views);
  const isAdmin = !!viewer && !viewer.isFirstLogin && viewer.role === "admin";
  const loggedIn = !!viewer && !viewer.isFirstLogin;
  const days = groupByDate(views);
  // Places of one tour share an album: its button shows once, on the topmost of them.
  const albumShownAt = new Map<string, string>();
  for (const p of days.flatMap((d) => d.places)) if (!albumShownAt.has(albumKey(p))) albumShownAt.set(albumKey(p), p.id);
  // Places of one tour: each person is listed once, on the topmost place they are at.
  const people = new Map<string, { members: PlaceView["members"]; guests: string[]; repeated: boolean }>();
  const listed = new Map<string, Set<string>>(); // tour → member ids and "guest:name" already shown
  for (const p of days.flatMap((d) => d.places)) {
    if (!p.tour) {
      people.set(p.id, {
        members: p.members,
        guests: p.guests,
        repeated: false,
      });
      continue;
    }
    const seen = listed.get(p.tour.id) ?? new Set<string>();
    listed.set(p.tour.id, seen);
    const members = p.members.filter((m) => !seen.has(m.id));
    const guests = p.guests.filter((g) => !seen.has(`guest:${g}`));
    members.forEach((m) => seen.add(m.id));
    guests.forEach((g) => seen.add(`guest:${g}`));
    const had = p.members.length + p.guests.length > 0;
    people.set(p.id, {
      members,
      guests,
      repeated: had && members.length + guests.length === 0,
    });
  }
  // Turn order over the places that show the line, top to bottom.
  const forgotIndex = new Map(
    days
      .flatMap((d) => d.places)
      .filter((p) => people.get(p.id)!.members.length + people.get(p.id)!.guests.length > 0)
      .map((p, i) => [p.id, i % FORGOT.length]),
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
      {days.length === 0 ? (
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
            {views.length} địa điểm · {days.length} ngày
          </p>
          <ol className="relative space-y-5 border-l-2 border-line pl-5">
            {/* The top of the timeline: the journey goes on. */}
            <li className="relative">
              <span className="absolute -left-[29px] top-1 h-4 w-4 animate-pulse rounded-full bg-gold ring-4 ring-bg" />
              <p className="text-sm font-semibold italic text-gold">
                🧭 Chúng mình vẫn đang cùng nhau khám phá thêm nhiều địa điểm mới lạ…
              </p>
            </li>
            {days.map(({ date, places }) => (
              <li key={date} className="relative">
                <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-ember ring-4 ring-bg" />
                <p className="mb-2 text-sm font-semibold text-gold">
                  {formatDateRange(date, date)}{" "}
                  <span className="font-normal capitalize text-dim">· {WEEKDAY.format(new Date(date + "T00:00:00Z"))}</span>
                </p>
                <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                  {places.map((p) => {
                    const { members, guests, repeated } = people.get(p.id)!;
                    return (
                      <div key={p.id} className="space-y-2 p-3.5">
                        <div className="flex items-start gap-2">
                          <p className="min-w-0 flex-1 font-semibold leading-snug">📍 {p.name}</p>
                          {isAdmin && (
                            <Link href={`/places/${p.id}/edit`} className="shrink-0 text-sm font-semibold text-ember">
                              Sửa
                            </Link>
                          )}
                        </div>
                        {(p.mapUrl || p.tour || isAdmin) && (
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
                            {p.tour ? (
                              <Link
                                href={`/tours/${p.tour.id}`}
                                className="rounded-full px-3 py-1 font-semibold text-gold ring-1 ring-gold/30 active:bg-gold/10"
                              >
                                🏍 Xem tour
                              </Link>
                            ) : (
                              isAdmin && (
                                <Link
                                  href={`/tours/new?place=${p.id}`}
                                  className="rounded-full px-3 py-1 font-semibold text-gold ring-1 ring-gold/40 active:bg-gold/10"
                                >
                                  + Tạo tour
                                </Link>
                              )
                            )}
                          </div>
                        )}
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
                              <span
                                key={g}
                                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs text-dim ring-1 ring-line"
                              >
                                {g}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-xs italic text-dim">
                          {members.length + guests.length > 0
                            ? FORGOT[forgotIndex.get(p.id) ?? 0]
                            : repeated
                              ? "👥 Vẫn là cả đoàn ở trên, không thiếu một ai"
                              : "Quá đông người tham gia, viết không hết được 😆"}
                        </p>
                        {albumShownAt.get(albumKey(p)) === p.id && (
                          <Link
                            href={`/places/${p.id}/album`}
                            className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold text-ember ring-1 ring-ember/30 active:bg-ember/10"
                          >
                            📷 Album{p.tour ? " tour" : ""}
                            {albums.get(albumKey(p))?.length ? ` · ${albums.get(albumKey(p))!.length} ảnh` : ""}
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              </li>
            ))}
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
