import "server-only";
import type { ExpenseView } from "@/components/expenses/ExpenseItem";
import { parseParticipants, type ExpenseRow } from "./db/expenses";
import { canEditExpense } from "./expense-rules";
import type { TourRow } from "./db/tours";
import type { PublicUser, UserRow } from "./db/users";

type TourInfo = { tour: TourRow; people: { id: string }[] };

/** Turn expense rows into what ExpenseItem shows, with the viewer's permissions. */
export function toExpenseViews(
  rows: ExpenseRow[],
  viewer: PublicUser,
  users: UserRow[],
  tours: Map<string, TourInfo>,
  withTourName = false,
): ExpenseView[] {
  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  const isAdmin = viewer.role === "admin";
  return rows.map((e) => {
    const info = tours.get(e.tourId);
    const open = !!info && !info.tour.closedAt;
    const parts = parseParticipants(e.participants);
    const amount = Number(e.amount) || 0;
    return {
      id: e.id,
      tourId: e.tourId,
      title: e.title,
      amount,
      date: e.date,
      status: e.status,
      rejectReason: e.rejectReason,
      payerName: nameOf.get(e.paidBy) ?? "?",
      splitLabel: parts.length ? `chia ${parts.length} người` : "chia đều tất cả",
      creatorName: e.createdBy === viewer.id ? "bạn" : (nameOf.get(e.createdBy) ?? "?"),
      receiptUrl: e.receiptUrl,
      canEdit: open && canEditExpense(viewer, e),
      canReview: open && isAdmin && e.status === "pending",
      // Rejected entries: an admin can remove them (pending ones get Xoá next to Duyệt).
      // The creator can drop their own entry while it is not approved yet.
      canDelete:
        open &&
        ((isAdmin && e.status === "rejected") || (e.status !== "approved" && e.createdBy === viewer.id && !isAdmin)),
      tourName: withTourName ? info?.tour.name : undefined,
    };
  });
}
