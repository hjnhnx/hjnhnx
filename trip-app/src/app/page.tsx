import Link from "next/link";
import TourCard from "@/components/tours/TourCard";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { momentPreviews } from "@/lib/db/moments";
import { toursWithPeople } from "@/lib/tour-view";

export default async function HomePage() {
  const [user, tours, previews] = await Promise.all([getCurrentUser(), toursWithPeople(), momentPreviews()]);
  const isAdmin = user?.role === "admin";

  return (
    <>
      <PageHeader
        title="Chuyến đi"
        action={
          <div className="flex items-center gap-2">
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
              <Link href="/tours/new" className="rounded-full bg-ember px-3.5 py-1.5 text-sm font-semibold text-white shadow-lg shadow-ember/25">
                + Tạo tour
              </Link>
            )}
          </div>
        }
      />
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
          {tours.map((t) => (
            <TourCard key={t.tour.id} {...t} moments={previews.get(t.tour.id)} />
          ))}
        </div>
      )}
    </>
  );
}
