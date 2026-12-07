import { todayVN } from "./format";

export type TourStatus = "upcoming" | "ongoing" | "awaiting" | "closed";

/** Where a tour is in its life, from its dates and whether an admin closed it. */
export function tourStatus(t: { startDate: string; endDate: string; closedAt: string }, today = todayVN()): TourStatus {
  if (t.closedAt) return "closed";
  if (today < t.startDate) return "upcoming";
  if (today <= (t.endDate || t.startDate)) return "ongoing";
  return "awaiting";
}

export const STATUS_LABEL: Record<TourStatus, { icon: string; label: string; cls: string }> = {
  upcoming: { icon: "🗓", label: "Sắp diễn ra", cls: "text-sky-300" },
  ongoing: { icon: "🏍", label: "Đang diễn ra", cls: "text-emerald-300" },
  awaiting: { icon: "⏳", label: "Chờ tổng kết", cls: "text-gold" },
  closed: { icon: "🏁", label: "Đã kết thúc", cls: "text-ink/80" },
};

/** "Bạn và 8 người khác" when the viewer is in the tour, else "9 người". */
export function peopleLabel(ids: string[], viewerId?: string | null) {
  if (viewerId && ids.includes(viewerId)) {
    return ids.length === 1 ? "Bạn" : `Bạn và ${ids.length - 1} người khác`;
  }
  return `${ids.length} người`;
}
