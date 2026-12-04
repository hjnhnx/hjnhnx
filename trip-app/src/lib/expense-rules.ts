/**
 * Who may edit/delete an expense:
 * - its creator, while it is pending or rejected (fix and resubmit);
 * - an admin, once it is approved.
 * An admin reviewing someone's pending entry may only approve or reject it.
 */
export function canEditExpense(user: { id: string; role: string }, e: { createdBy: string; status: string }) {
  if (e.status === "approved") return user.role === "admin";
  return e.createdBy === user.id;
}
