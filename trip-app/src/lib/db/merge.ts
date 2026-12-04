import "server-only";
import { nanoid } from "nanoid";
import { guestPhone } from "@/lib/phone";
import { parseParticipants } from "./expenses";
import { appendRow, appendRows, clearRows, readTable, updateRow, type Stored } from "./sheets";
import { listTours } from "./tours";
import { updateUser, type UserRow } from "./users";

type ExpenseFields = { paidBy: string; createdBy: string; participants: string };

/** Everything one merge changed, kept so it can be undone exactly. */
export type MergeChanges = {
  /** Guest's tour links rewritten to the account (the account was not in that tour). */
  moved: { tourId: string; addedBy: string; addedAt: string }[];
  /** Guest's tour links removed because the account was already in that tour. */
  cleared: { tourId: string; addedBy: string; addedAt: string }[];
  /** Expenses touched, with their values before and after. */
  expenses: { id: string; before: ExpenseFields; after: ExpenseFields }[];
};

export type MergeRow = Stored<"Merges">;

/** Guests that can still be merged (in at least one live tour), with phone and tour names (newest first). */
export async function mergeableGuests(users: UserRow[]) {
  const [links, tours] = await Promise.all([readTable("TourMembers"), listTours()]);
  return users
    .filter((u) => u.role === "guest" && u.status === "active" && !u.mergedInto)
    .map((g) => ({
      id: g.id,
      name: g.name,
      phone: guestPhone(g),
      tours: tours.filter((t) => links.some((l) => l.userId === g.id && l.tourId === t.id)).map((t) => t.name),
    }))
    .filter((g) => g.tours.length > 0); // nothing to carry over: not worth merging
}

/** What merging `guestId` into `userId` would change, for the confirmation screen. */
export async function mergePreview(guestId: string, userId: string) {
  const [links, tours, expenses] = await Promise.all([readTable("TourMembers"), listTours(), readTable("Expenses")]);
  const tourById = new Map(tours.map((t) => [t.id, t]));
  const guestTours = [...new Set(links.filter((l) => l.userId === guestId && tourById.has(l.tourId)).map((l) => l.tourId))];
  const userTours = new Set(links.filter((l) => l.userId === userId).map((l) => l.tourId));
  const live = expenses.filter((e) => !e.deletedAt && tourById.has(e.tourId));
  return {
    tours: guestTours.map((id) => ({ id, name: tourById.get(id)!.name, both: userTours.has(id) })),
    paid: live.filter((e) => e.paidBy === guestId).length,
    shared: live.filter((e) => parseParticipants(e.participants).includes(guestId)).length,
  };
}

/**
 * Point everything that names the guest at the real account, then mark the guest merged.
 * Tours where both already appear keep one entry (the real account), and the guest is
 * removed from expense participant lists that already include the account.
 * The changes are logged first (Merges sheet) so the merge can be undone.
 */
export async function mergeGuestInto(guest: UserRow, user: UserRow, actorId: string) {
  const [links, expenses] = await Promise.all([readTable("TourMembers"), readTable("Expenses")]);
  const userTours = new Set(links.filter((l) => l.userId === user.id).map((l) => l.tourId));
  const guestLinks = links.filter((l) => l.userId === guest.id);
  const toClear = guestLinks.filter((l) => userTours.has(l.tourId));
  const toMove = guestLinks.filter((l) => !userTours.has(l.tourId));

  const touched = expenses.flatMap((e) => {
    const parts = parseParticipants(e.participants);
    if (e.paidBy !== guest.id && e.createdBy !== guest.id && !parts.includes(guest.id)) return [];
    const merged = [...new Set(parts.map((p) => (p === guest.id ? user.id : p)))];
    const after: ExpenseFields = {
      paidBy: e.paidBy === guest.id ? user.id : e.paidBy,
      createdBy: e.createdBy === guest.id ? user.id : e.createdBy,
      participants: parts.length ? JSON.stringify(merged) : "",
    };
    return [{ row: e, before: { paidBy: e.paidBy, createdBy: e.createdBy, participants: e.participants }, after }];
  });

  const pick = (l: (typeof links)[number]) => ({ tourId: l.tourId, addedBy: l.addedBy, addedAt: l.addedAt });
  const changes: MergeChanges = {
    moved: toMove.map(pick),
    cleared: toClear.map(pick),
    expenses: touched.map((t) => ({ id: t.row.id, before: t.before, after: t.after })),
  };
  await appendRow("Merges", {
    id: nanoid(10),
    guestId: guest.id,
    userId: user.id,
    changes: JSON.stringify(changes),
    createdBy: actorId,
    createdAt: new Date().toISOString(),
  });

  await clearRows("TourMembers", toClear);
  for (const l of toMove) await updateRow("TourMembers", l, { userId: user.id });
  for (const t of touched) await updateRow("Expenses", t.row, t.after);
  await updateUser(guest, { mergedInto: user.id });
}

/* ---------------------------------- undo ---------------------------------- */

export function parseChanges(json: string): MergeChanges {
  try {
    const c = JSON.parse(json) as Partial<MergeChanges>;
    return { moved: c.moved ?? [], cleared: c.cleared ?? [], expenses: c.expenses ?? [] };
  } catch {
    return { moved: [], cleared: [], expenses: [] };
  }
}

/** Merges into `userId` that have not been undone, newest first. */
export async function activeMergesInto(userId: string) {
  return (await readTable("Merges"))
    .filter((m) => m.userId === userId && !m.undoneAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function findMerge(id: string) {
  return (await readTable("Merges")).find((m) => m.id === id) ?? null;
}

const FIELDS = ["paidBy", "createdBy", "participants"] as const;

/**
 * Work out what undoing a merge would do against the data as it is now.
 * A field is restored only if it still holds what the merge wrote; anything
 * changed since (edited, removed from the tour, deleted) is left alone and reported.
 */
async function planUndo(m: MergeRow) {
  const c = parseChanges(m.changes);
  const [links, expenses, tours] = await Promise.all([readTable("TourMembers"), readTable("Expenses"), listTours()]);
  const tourName = new Map(tours.map((t) => [t.id, t.name]));
  const has = (tourId: string, userId: string) => links.some((l) => l.tourId === tourId && l.userId === userId);

  // Tours the account took over: hand the same entry back to the guest.
  const relink = c.moved.flatMap((x) => {
    const row = links.find((l) => l.tourId === x.tourId && l.userId === m.userId && l.addedAt === x.addedAt);
    return row ? [row] : [];
  });
  const lostTours = c.moved.filter((x) => !relink.some((r) => r.tourId === x.tourId));
  // Tours both were in: put the guest back next to the account.
  const readd = c.cleared.filter((x) => !has(x.tourId, m.guestId));

  const byId = new Map(expenses.map((e) => [e.id, e]));
  const restore: { row: (typeof expenses)[number]; patch: Partial<ExpenseFields> }[] = [];
  let conflicts = 0;
  for (const x of c.expenses) {
    const row = byId.get(x.id);
    if (!row || row.deletedAt) continue; // gone: nothing to put back
    const patch: Partial<ExpenseFields> = {};
    for (const f of FIELDS) {
      if (x.before[f] === x.after[f]) continue;
      if (row[f] === x.after[f]) patch[f] = x.before[f];
      else conflicts++;
    }
    if (Object.keys(patch).length) restore.push({ row, patch });
  }

  const tourIds = [...new Set([...relink.map((r) => r.tourId), ...readd.map((x) => x.tourId)])];
  return {
    relink,
    readd,
    restore,
    summary: {
      tours: tourIds.filter((id) => tourName.has(id)).map((id) => tourName.get(id)!),
      expenses: restore.length,
      lostTours: lostTours.filter((x) => tourName.has(x.tourId)).map((x) => tourName.get(x.tourId)!),
      conflicts,
    },
  };
}

export type UndoPreview = Awaited<ReturnType<typeof planUndo>>["summary"];

export async function undoPreview(m: MergeRow): Promise<UndoPreview> {
  return (await planUndo(m)).summary;
}

/** Undo a merge: give the guest back their tours and expenses and make them a guest again. */
export async function undoMerge(m: MergeRow, guest: UserRow, actorId: string) {
  const plan = await planUndo(m);
  for (const r of plan.relink) await updateRow("TourMembers", r, { userId: m.guestId });
  await appendRows(
    "TourMembers",
    plan.readd.map((x) => ({ tourId: x.tourId, userId: m.guestId, addedBy: x.addedBy, addedAt: x.addedAt })),
  );
  for (const r of plan.restore) await updateRow("Expenses", r.row, r.patch);
  await updateUser(guest, { mergedInto: "" });
  await updateRow("Merges", m, { undoneBy: actorId, undoneAt: new Date().toISOString() });
  return plan.summary;
}
