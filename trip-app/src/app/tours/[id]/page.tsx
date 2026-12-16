import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import { CostsTab, SummaryTab } from "@/components/expenses/TourCosts";
import TourMoments from "@/components/moments/TourMoments";
import CloseTourButton from "@/components/tours/CloseTourButton";
import Formation from "@/components/tours/Formation";
import TourPrompts from "@/components/tours/TourPrompts";
import DeleteTourButton from "@/components/tours/DeleteTourButton";
import ClaimTourButton from "@/components/tours/ClaimTourButton";
import JoinTourButton from "@/components/tours/JoinTourButton";
import TourStatusBadge from "@/components/tours/TourStatusBadge";
import CoverFull from "@/components/tours/CoverFull";
import TourCover from "@/components/tours/TourCover";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { tourHasExpenses } from "@/lib/db/expenses";
import { placeViews } from "@/lib/place-view";
import { findTourById } from "@/lib/db/tours";
import { cldUrl } from "@/lib/cld-url";
import { formatDateRange } from "@/lib/format";
import { fitFormation, parseFormation } from "@/lib/formation";
import { joinStates } from "@/lib/join-view";
import { peopleLabel, tourStatus } from "@/lib/tour-status";
import TourWeather from "@/components/tours/TourWeather";
import { defaultTourDescription } from "@/lib/tour-text";
import { toursWithPeople } from "@/lib/tour-view";

const TABS = [
  { key: "moments", label: "Khoảnh khắc" },
  { key: "formation", label: "Đội hình" },
  { key: "costs", label: "Chi phí" },
  { key: "summary", label: "Tổng kết" },
] as const;

export async function generateMetadata({ params }: PageProps<"/tours/[id]">): Promise<Metadata> {
  const tour = await findTourById((await params).id);
  if (!tour) return { title: "Tour" };
  // Link preview when the tour is shared (Zalo, Messenger…).
  const description = [`📅 ${formatDateRange(tour.startDate, tour.endDate)}`, tour.location && `📍 ${tour.location}`]
    .filter(Boolean)
    .join(" · ");
  return {
    title: tour.name,
    description,
    openGraph: {
      title: `${tour.name} · Ride or Die`,
      description,
      images: [(tour.coverUrl && cldUrl(tour.coverUrl, "c_fill,g_auto,w_1200,h_630")) || "/logo.jpg"],
    },
  };
}

export default async function TourPage({ params, searchParams }: PageProps<"/tours/[id]">) {
  const { id } = await params;
  const requested = (await searchParams).tab;
  const tab = TABS.find((t) => t.key === requested)?.key ?? "moments";
  const [viewer, all] = await Promise.all([getCurrentUser(), toursWithPeople()]);
  const found = all.find((x) => x.tour.id === id);
  if (!found) notFound();
  const { tour, people } = found;
  const loggedIn = !!viewer && !viewer.isFirstLogin;
  const isAdmin = loggedIn && viewer.role === "admin";
  const status = tourStatus(tour);
  const join = (await joinStates(viewer, [found])).get(tour.id);
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  // "Đã ghé qua" places of this tour: they share one album with the tour's moment photos.
  const places = (await placeViews()).filter((p) => p.tour?.id === id).sort((a, b) => a.date.localeCompare(b.date));
  // Closed tours stay editable until they have expenses (to add forgotten members).
  const canEdit = isAdmin && (!tour.closedAt || !(await tourHasExpenses(id)));

  return (
    <>
      <PageHeader
        title={tour.name}
        back={<BackLink href="/" />}
        action={
          canEdit ? (
            <Link
              href={`/tours/${id}/edit`}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
            >
              Sửa
            </Link>
          ) : undefined
        }
      />

      {tour.coverUrl ? <CoverFull url={tour.coverUrl} alt={tour.name} /> : <TourCover url="" />}
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-block rounded-full bg-gold/10 px-2.5 py-0.5 text-xs font-semibold text-gold ring-1 ring-gold/30">
            #{tour.tag}
          </span>
          <TourStatusBadge status={status} />
        </div>
        <h2 className="text-2xl font-bold leading-tight">{tour.name}</h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-dim">
          <span>📅 {formatDateRange(tour.startDate, tour.endDate)}</span>
          {tour.location && <span>📍 {tour.location}</span>}
        </p>
        <p className="whitespace-pre-line text-ink/90">{tour.description || defaultTourDescription(tour.name, tour.location)}</p>
        <TourWeather tour={tour} isAdmin={isAdmin} />

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold">
            {peopleLabel(
              people.map((p) => p.id),
              loggedIn ? viewer.id : null,
            )}{" "}
            tham gia
          </p>
          <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {people.map((p) => {
              const inner = (
                <>
                  <Avatar url={p.avatarUrl} size={52} />
                  <span className="mt-1 block w-16 truncate text-center text-xs">{p.name}</span>
                  {p.guest && <span className="block text-center text-[10px] text-faint">Khách</span>}
                </>
              );
              return (
                <li key={p.id} className="flex shrink-0 flex-col items-center">
                  {loggedIn && p.member ? (
                    <Link href={`/members/${p.id}`} className="flex flex-col items-center">
                      {inner}
                    </Link>
                  ) : (
                    inner
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        {(places.length > 0 || isAdmin) && (
          <div className="space-y-2 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold">📍 Các điểm đã ghé ({places.length})</p>
              {isAdmin && (
                <Link href={`/places/new?tour=${id}`} className="shrink-0 text-sm font-semibold text-ember">
                  + Thêm điểm
                </Link>
              )}
            </div>
            {places.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {places.map((p) => (
                  <li key={p.id} className="rounded-full bg-raised px-2.5 py-1 text-sm ring-1 ring-line">
                    {p.name} <span className="text-xs text-dim">· {formatDateRange(p.date, p.date)}</span>
                  </li>
                ))}
              </ul>
            )}
            {places.length > 0 && (
              <Link
                href={`/places/${places[0].id}/album`}
                className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold text-ember ring-1 ring-ember/30 active:bg-ember/10"
              >
                📷 Xem album tour
              </Link>
            )}
          </div>
        )}
        {isAdmin && (
          <TourPrompts
            tourId={tour.id}
            tour={{
              name: tour.name,
              dates: formatDateRange(tour.startDate, tour.endDate),
              location: tour.location,
              tag: tour.tag,
              description: tour.description || defaultTourDescription(tour.name, tour.location),
            }}
            bikes={fitFormation(
              parseFormation(tour.formation),
              people.map((p) => p.id),
            ).map((b) => ({ rider: nameOf.get(b.rider) ?? "?", pillion: b.pillion ? nameOf.get(b.pillion) : undefined }))}
          />
        )}
        {join &&
          (join.kind === "claim" || (join.kind === "pending" && join.claim) ? (
            <div className="flex justify-end">
              <ClaimTourButton
                tourId={tour.id}
                tourName={tour.name}
                dates={formatDateRange(tour.startDate, tour.endDate)}
                requestId={join.kind === "pending" ? join.requestId : undefined}
              />
            </div>
          ) : (
            <JoinTourButton tourId={tour.id} tourName={tour.name} state={join} loggedIn={loggedIn} />
          ))}
        {isAdmin && !tour.closedAt && (
          <div className="pt-2">
            <CloseTourButton tourId={tour.id} name={tour.name} />
          </div>
        )}
        {isAdmin && tour.closedAt && <DeleteTourButton tourId={tour.id} name={tour.name} />}
      </div>

      <nav className="sticky top-14 z-[5] flex border-b border-line bg-bg/95 backdrop-blur">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "moments" ? `/tours/${id}` : `/tours/${id}?tab=${t.key}`}
            replace
            scroll={false}
            className={`flex-1 whitespace-nowrap border-b-2 px-1 py-3 text-center text-[13px] font-semibold min-[380px]:text-sm ${
              tab === t.key ? "border-ember text-ember" : "border-transparent text-dim"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="p-4">
        {tab === "moments" ? (
          <TourMoments tour={tour} people={people} viewer={loggedIn ? viewer : null} />
        ) : tab === "formation" ? (
          <Formation
            key={tour.formation}
            tourId={tour.id}
            people={people.map(({ id, name, avatarUrl, guest }) => ({ id, name, avatarUrl, guest }))}
            initial={fitFormation(
              parseFormation(tour.formation),
              people.map((p) => p.id),
            )}
            editable={isAdmin} // also after the tour is closed: the formation is only a record
            arranged={!!tour.formation}
          />
        ) : !loggedIn ? (
          <Empty
            icon="🔒"
            text="Đăng nhập để xem chi phí của tour"
            action={
              <Link href={`/login?next=/tours/${id}?tab=${tab}`} className="font-semibold text-ember">
                Đăng nhập
              </Link>
            }
          />
        ) : (
          viewer &&
          (tab === "costs" ? (
            <CostsTab tour={tour} people={people} viewer={viewer} />
          ) : (
            <SummaryTab tour={tour} people={people} viewer={viewer} />
          ))
        )}
      </div>
    </>
  );
}

function Empty({ icon, text, sub, action }: { icon: string; text: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="space-y-1 py-10 text-center">
      <div className="text-4xl">{icon}</div>
      <p className="font-semibold">{text}</p>
      {sub && <p className="text-sm text-dim">{sub}</p>}
      {action}
    </div>
  );
}
