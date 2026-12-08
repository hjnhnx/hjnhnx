import "server-only";
import { nanoid } from "nanoid";
import { appendRow, readTable, updateRow, type Stored } from "./sheets";
import type { Row } from "./schema";
import { listTours } from "./tours";

export type ExpenseRow = Stored<"Expenses">;
export type ExpenseStatus = "pending" | "approved" | "rejected";

/** Live expenses (not deleted), optionally of one tour; newest date first. */
export async function listExpenses(tourId?: string) {
  return (await readTable("Expenses"))
    .filter((e) => !e.deletedAt && (!tourId || e.tourId === tourId))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

/** Tours that have any expense (rejected ones aside), from an already loaded list. */
export function tourIdsWithExpenses(expenses: ExpenseRow[]) {
  return new Set(expenses.filter((e) => e.status !== "rejected").map((e) => e.tourId));
}

/** A tour with any expense (rejected ones aside) is final once closed: its member list backs the summary. */
export async function tourHasExpenses(tourId: string) {
  return (await listExpenses(tourId)).some((e) => e.status !== "rejected");
}

export async function findExpenseById(id: string) {
  return (await readTable("Expenses")).find((e) => e.id === id && !e.deletedAt) ?? null;
}

export async function createExpense(data: Partial<Row<"Expenses">>) {
  const now = new Date().toISOString();
  const row = { id: nanoid(10), createdAt: now, updatedAt: now, ...data };
  await appendRow("Expenses", row);
  return row as Row<"Expenses">;
}

export async function updateExpense(e: ExpenseRow, patch: Partial<Row<"Expenses">>) {
  return updateRow("Expenses", e, { ...patch, updatedAt: new Date().toISOString() });
}

/** Explicit participant ids, or [] meaning "everyone in the tour". */
export function parseParticipants(raw: string): string[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * A member's own entries not approved yet (pending or rejected), in tours still open:
 * rejected first (they need fixing), then oldest first. An entry leaves this list once
 * it is approved, deleted, or its tour is closed.
 */
export async function myOpenExpenses(userId: string) {
  const [expenses, tours] = await Promise.all([listExpenses(), listTours()]);
  const open = new Set(tours.filter((t) => !t.closedAt).map((t) => t.id));
  return expenses
    .filter((e) => e.status !== "approved" && e.createdBy === userId && open.has(e.tourId))
    .sort((a, b) => Number(b.status === "rejected") - Number(a.status === "rejected") || a.createdAt.localeCompare(b.createdAt));
}
