import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import { CostsTab, SummaryTab } from "@/components/expenses/TourCosts";
import TourMoments from "@/components/moments/TourMoments";
import CloseTourButton from "@/components/tours/CloseTourButton";
import CoverFull from "@/components/tours/CoverFull";
import TourCover from "@/components/tours/TourCover";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { findTourById } from "@/lib/db/tours";
import { formatDateRange } from "@/lib/format";
import { defaultTourDescription } from "@/lib/tour-text";
import { toursWithPeople } from "@/lib/tour-view";

const TABS = [
  { key: "moments", label: "Khoảnh khắc" },
  { key: "costs", label: "Chi phí" },
  { key: "summary", label: "Tổng kết" },
] as const;

export async function generateMetadata({ params }: PageProps<"/tours/[id]">): Promise<Metadata> {
  const tour = await findTourById((await params).id);
  return { title: tour?.name ?? "Tour" };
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

  return (
    <>
      <PageHeader
        title={tour.name}
        back={<BackLink href="/" />}
        action={
          isAdmin ? (
            <Link href={`/tours/${id}/edit`} className="rounded-full px-3 py-1.5 text-sm font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10">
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
          {tour.closedAt && (
            <span className="inline-block rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-dim ring-1 ring-line">
              🏁 Đã kết thúc
            </span>
          )}
        </div>
        <h2 className="text-2xl font-bold leading-tight">{tour.name}</h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-dim">
          <span>📅 {formatDateRange(tour.startDate, tour.endDate)}</span>
          {tour.location && <span>📍 {tour.location}</span>}
        </p>
        <p className="whitespace-pre-line text-ink/90">
          {tour.description || defaultTourDescription(tour.name, tour.location)}
        </p>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold">{people.length} người tham gia</p>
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
        {isAdmin && !tour.closedAt && (
          <div className="pt-2">
            <CloseTourButton tourId={tour.id} name={tour.name} />
          </div>
        )}
      </div>

      <nav className="sticky top-14 z-[5] flex border-b border-line bg-bg/95 backdrop-blur">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "moments" ? `/tours/${id}` : `/tours/${id}?tab=${t.key}`}
            replace
            scroll={false}
            className={`flex-1 border-b-2 py-3 text-center text-sm font-semibold ${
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
