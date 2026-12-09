import Link from "next/link";
import { listMoments } from "@/lib/db/moments";
import type { TourRow } from "@/lib/db/tours";
import { listUsers, type PublicUser } from "@/lib/db/users";
import { momentSocial, toMomentViews } from "@/lib/moment-view";
import type { TourPerson } from "@/lib/tour-view";
import MomentCard from "./MomentCard";

/** Tour tab: newest first. Public; only logged-in people of the tour get a post button. */
export default async function TourMoments({ tour, people, viewer }: { tour: TourRow; people: TourPerson[]; viewer: PublicUser | null }) {
  const [moments, users, social] = await Promise.all([listMoments(tour.id), listUsers(), momentSocial(viewer)]);
  const canPost = !!viewer && !viewer.isFirstLogin && people.some((p) => p.id === viewer.id);
  const views = toMomentViews(moments, viewer, users, social);
  return (
    <div className="space-y-3">
      {canPost && (
        <Link
          href={`/tours/${tour.id}/moments/new`}
          className="flex items-center justify-center gap-2 rounded-2xl bg-ember py-3 font-semibold text-white shadow-lg shadow-ember/25"
        >
          📸 Đăng khoảnh khắc
        </Link>
      )}
      {views.length === 0 ? (
        <p className="py-8 text-center text-dim">Chưa có khoảnh khắc nào</p>
      ) : (
        views.map((m) => <MomentCard key={m.id} m={m} />)
      )}
    </div>
  );
}
