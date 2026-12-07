import { STATUS_LABEL, type TourStatus } from "@/lib/tour-status";

/** Small pill: Sắp diễn ra / Đang diễn ra / Chờ tổng kết / Đã kết thúc. */
export default function TourStatusBadge({ status, overlay = false }: { status: TourStatus; overlay?: boolean }) {
  const s = STATUS_LABEL[status];
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls} ${
        overlay ? "bg-black/60 backdrop-blur" : "bg-raised ring-1 ring-line"
      }`}
    >
      {s.icon} {s.label}
    </span>
  );
}
