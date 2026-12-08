import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import SosActions from "@/components/sos/SosActions";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { parseList } from "@/lib/db/places";
import { findSos } from "@/lib/db/sos";
import { listUsers } from "@/lib/db/users";
import { directionsUrl, isSosKind, mapsUrl, SOS_KINDS } from "@/lib/sos";
import { canSeeSos, isActiveSos } from "@/lib/sos-view";
import { toursWithPeople } from "@/lib/tour-view";

export const metadata = { title: "SOS" };

const time = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });

/** One SOS: who, what, where (map + directions), who is coming; for the tour's people and admins. */
export default async function SosPage({ params }: PageProps<"/sos/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const [s, tours, users] = await Promise.all([findSos(id), toursWithPeople(), listUsers()]);
  if (!s || !canSeeSos(user, s, tours)) notFound();
  const sender = users.find((u) => u.id === s.userId);
  const tour = tours.find((t) => t.tour.id === s.tourId)?.tour;
  const helpers = parseList(s.helpers).flatMap((hid) => users.find((u) => u.id === hid) ?? []);
  const k = isSosKind(s.kind) ? SOS_KINDS[s.kind] : { icon: "🆘", label: s.kind };
  const active = isActiveSos(s);
  const mine = s.userId === user.id;
  const hasLoc = !!s.lat && !!s.lng;

  return (
    <>
      <PageHeader title="SOS" back={<BackLink href="/" />} />
      <div className="space-y-4 p-4">
        <section className={`space-y-3 rounded-2xl p-4 ring-1 ${active ? "bg-danger/15 ring-danger/40" : "bg-surface ring-line"}`}>
          <p className="text-2xl font-bold">
            {k.icon} {k.label}
          </p>
          <div className="flex items-center gap-3">
            <Avatar url={sender?.avatarUrl ?? ""} size={48} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{mine ? "Bạn" : (sender?.name ?? "?")}</p>
              <p className="text-sm text-dim">
                {tour?.name ?? "Tour"} · lúc {time(s.createdAt)}
              </p>
            </div>
            {!mine && sender?.phone && (
              <a
                href={`tel:${sender.phone}`}
                className="shrink-0 rounded-full bg-emerald-600 px-4 py-2 font-semibold text-white active:bg-emerald-700"
              >
                📞 Gọi
              </a>
            )}
          </div>
          <p className={`text-sm font-semibold ${active ? "text-danger" : "text-emerald-300"}`}>
            {active ? "🔴 Đang cần hỗ trợ" : s.resolvedAt ? `✅ Đã ổn lúc ${time(s.resolvedAt)}` : "Đã hết hạn"}
          </p>
        </section>

        {hasLoc ? (
          <section className="space-y-2">
            <iframe
              title="Vị trí SOS"
              src={`https://maps.google.com/maps?q=${s.lat},${s.lng}&z=15&output=embed`}
              className="h-64 w-full rounded-2xl border-0 ring-1 ring-line"
              loading="lazy"
            />
            <p className="text-xs text-dim">Sai số khoảng {s.accuracy}m.</p>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={directionsUrl(s.lat, s.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center rounded-xl bg-sky-600 py-3 font-semibold text-white active:bg-sky-700"
              >
                🧭 Chỉ đường
              </a>
              <a
                href={mapsUrl(s.lat, s.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center rounded-xl py-3 font-semibold ring-1 ring-line active:bg-raised"
              >
                🗺 Google Maps
              </a>
            </div>
          </section>
        ) : (
          <p className="rounded-xl bg-raised px-3 py-2.5 text-sm text-gold ring-1 ring-line">
            ⚠️ SOS này không kèm vị trí. Hãy gọi điện để hỏi chỗ.
          </p>
        )}

        <section className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">🏍 Đang tới hỗ trợ ({helpers.length})</p>
          {helpers.length === 0 ? (
            <p className="text-sm text-dim">Chưa ai báo đang tới.</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {helpers.map((h) => (
                <li
                  key={h.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-raised py-0.5 pl-0.5 pr-2.5 text-sm ring-1 ring-line"
                >
                  <Avatar url={h.avatarUrl} size={22} />
                  {h.name}
                </li>
              ))}
            </ul>
          )}
        </section>

        {active && (
          <SosActions
            id={s.id}
            canHelp={!mine}
            helping={helpers.some((h) => h.id === user.id)}
            canResolve={mine || user.role === "admin"}
          />
        )}
      </div>
    </>
  );
}
