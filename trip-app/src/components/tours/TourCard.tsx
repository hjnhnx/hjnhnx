import Link from "next/link";
import type { ReactNode } from "react";
import { cldUrl } from "@/lib/cld-url";
import type { TourMomentPreview } from "@/lib/db/moments";
import { formatDateRange } from "@/lib/format";
import type { TourWithPeople } from "@/lib/tour-view";
import AvatarStack from "./AvatarStack";
import ShareTourButton from "./ShareTourButton";
import TourCover from "./TourCover";
import TourStatusBadge from "./TourStatusBadge";
import { peopleLabel, tourStatus } from "@/lib/tour-status";

export default function TourCard({
  tour,
  people,
  moments,
  viewerId,
  footer,
  claim,
}: TourWithPeople & {
  moments?: TourMomentPreview;
  viewerId?: string | null;
  footer?: ReactNode;
  claim?: ReactNode; // "Điểm danh", left of the share button
}) {
  const more = moments ? moments.photos - moments.thumbs.length : 0;
  return (
    <article className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <Link
        href={`/tours/${tour.id}`}
        className="block transition active:opacity-90"
      >
        <div className="relative">
          <TourCover url={tour.coverUrl} />
          <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-gold backdrop-blur">
            #{tour.tag}
          </span>
          <span className="absolute right-3 top-3">
            <TourStatusBadge status={tourStatus(tour)} overlay />
          </span>
        </div>
        <div className="space-y-2 p-4">
          <h2 className="text-lg font-bold leading-snug">{tour.name}</h2>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-dim">
            <span>📅 {formatDateRange(tour.startDate, tour.endDate)}</span>
            {tour.location && <span>📍 {tour.location}</span>}
          </p>
          {people.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              <AvatarStack people={people} />
              <span className="text-sm text-dim">
                {peopleLabel(
                  people.map((p) => p.id),
                  viewerId,
                )}
              </span>
            </div>
          )}
          {moments && moments.thumbs.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="grid grid-cols-4 gap-1.5">
                {moments.thumbs.map((url, i) => (
                  <div
                    key={url}
                    className="relative aspect-square overflow-hidden rounded-lg bg-raised"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cldUrl(url, "c_fill,g_auto,w_200,h_200")}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    {i === moments.thumbs.length - 1 && more > 0 && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-bold text-white">
                        +{more}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-dim">
                📸 {moments.count} khoảnh khắc · {moments.photos} ảnh
              </p>
            </div>
          )}
        </div>
      </Link>
      <div className="flex items-center justify-end gap-2 border-t border-line px-3 py-2">
        {claim}
        <ShareTourButton tourId={tour.id} name={tour.name} />
      </div>
      {footer}
    </article>
  );
}
