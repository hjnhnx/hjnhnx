import Link from "next/link";
import EntryGate from "@/components/EntryGate";
import AddTourPeopleButton from "@/components/tours/AddTourPeopleButton";
import ClaimTourButton from "@/components/tours/ClaimTourButton";
import JoinTourButton from "@/components/tours/JoinTourButton";
import TourCard from "@/components/tours/TourCard";
import WeekendWish from "@/components/tours/WeekendWish";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { listExpenses, tourIdsWithExpenses } from "@/lib/db/expenses";
import { momentPreviews } from "@/lib/db/moments";
import { formatDateRange } from "@/lib/format";
import { joinStates, type JoinState } from "@/lib/join-view";
import { toursWithPeople } from "@/lib/tour-view";
import { weekendIsFree, wishGroups } from "@/lib/weekend";

export default async function HomePage() {
  const [user, tours, previews] = await Promise.all([getCurrentUser(), toursWithPeople(), momentPreviews()]);
  const loggedIn = !!user && !user.isFirstLogin;
  const joins = await joinStates(user, tours);
  const isAdmin = user?.role === "admin";
  // Admins add people right here to tours without expenses (with expenses: the edit form).
  const withExpenses = isAdmin ? tourIdsWithExpenses(await listExpenses()) : null;
  // No tour this Saturday or Sunday: ask where people want to go.
  const wishes = loggedIn && weekendIsFree(tours) ? await wishGroups() : null;

  return (
    <>
      <EntryGate />
      <PageHeader
        title="Chuyến đi"
        action={
          <div className="flex items-center gap-2">
            {/* for everyone: the solo games need no login */}
            <Link
              href="/game"
              aria-label="Trò chơi"
              className="flex h-9 w-9 items-center justify-center rounded-full text-base ring-1 ring-gold/40 active:bg-gold/10"
            >
              🎮
            </Link>
            <Link
              href="/guide"
              aria-label="Hướng dẫn sử dụng"
              className="flex h-9 w-9 items-center justify-center rounded-full text-base font-bold text-gold ring-1 ring-gold/40 active:bg-gold/10"
            >
              ?
            </Link>
            <Link
              href="/about"
              aria-label="Giới thiệu Ride or Die"
              className="flex h-9 w-9 items-center justify-center rounded-full text-gold ring-1 ring-gold/40 active:bg-gold/10"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5M12 8h.01" />
              </svg>
            </Link>
            {isAdmin && (
              <Link
                href="/tours/new"
                className="rounded-full bg-ember px-3.5 py-1.5 text-sm font-semibold text-white shadow-lg shadow-ember/25"
              >
                + Tour
              </Link>
            )}
          </div>
        }
      />
      {wishes && user && (
        <div className="px-4 pt-4">
          <WeekendWish viewer={{ id: user.id, name: user.name }} isAdmin={isAdmin} groups={wishes} />
        </div>
      )}
      {tours.length === 0 ? (
        <div className="space-y-2 py-16 text-center">
          <p className="text-dim">Chưa có chuyến đi nào</p>
          {isAdmin && (
            <Link href="/tours/new" className="font-semibold text-ember">
              Tạo tour đầu tiên
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4 p-4">
          {tours.map((t) => {
            const join = joins.get(t.tour.id);
            const claim = join && (join.kind === "claim" || (join.kind === "pending" && join.claim));
            return (
              <TourCard
                key={t.tour.id}
                {...t}
                moments={previews.get(t.tour.id)}
                viewerId={loggedIn ? user.id : null}
                start={
                  withExpenses &&
                  !withExpenses.has(t.tour.id) && (
                    <AddTourPeopleButton tourId={t.tour.id} tourName={t.tour.name} currentIds={t.people.map((p) => p.id)} />
                  )
                }
                claim={claim && <Claim tour={t.tour} state={join} />}
                footer={
                  join &&
                  !claim && (
                    <div className="border-t border-line p-3">
                      <JoinTourButton tourId={t.tour.id} tourName={t.tour.name} state={join} loggedIn={loggedIn} />
                    </div>
                  )
                }
              />
            );
          })}
        </div>
      )}
    </>
  );
}

/** "Điểm danh" for a tour that has started or ended, or the viewer's waiting request. */
function Claim({ tour, state }: { tour: { id: string; name: string; startDate: string; endDate: string }; state: JoinState }) {
  return (
    <ClaimTourButton
      tourId={tour.id}
      tourName={tour.name}
      dates={formatDateRange(tour.startDate, tour.endDate)}
      requestId={state.kind === "pending" ? state.requestId : undefined}
    />
  );
}
