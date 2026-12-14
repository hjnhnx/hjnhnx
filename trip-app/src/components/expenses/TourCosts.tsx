import Link from "next/link";
import Avatar from "@/components/Avatar";
import { listExpenses, parseParticipants } from "@/lib/db/expenses";
import type { TourRow } from "@/lib/db/tours";
import { listUsers, type PublicUser } from "@/lib/db/users";
import { toExpenseViews } from "@/lib/expense-view";
import { formatDateRange, formatVND } from "@/lib/format";
import { debtsByPayer, netPairs, perPerson } from "@/lib/settle";
import { costsPrompt } from "@/lib/tour-prompts";
import type { TourPerson } from "@/lib/tour-view";
import CostsPrompt from "./CostsPrompt";
import ExpenseItem from "./ExpenseItem";

type Props = { tour: TourRow; people: TourPerson[]; viewer: PublicUser };

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

export async function CostsTab({ tour, people, viewer }: Props) {
  const [expenses, users] = await Promise.all([listExpenses(tour.id), listUsers()]);
  const isAdmin = viewer.role === "admin";
  const inTour = people.some((p) => p.id === viewer.id);
  const canAdd = !tour.closedAt && (isAdmin || inTour);
  // Members see approved entries plus their own; admins see everything.
  const visible = expenses.filter((e) => isAdmin || e.status === "approved" || e.createdBy === viewer.id);
  const views = toExpenseViews(visible, viewer, users, new Map([[tour.id, { tour, people }]]));
  const approved = expenses.filter((e) => e.status === "approved");
  const total = sum(approved.map((e) => Number(e.amount) || 0));
  const pendingCount = expenses.filter((e) => e.status === "pending").length;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-wider text-dim">Tổng chi đã duyệt</p>
          <p className="text-2xl font-bold tabular-nums text-gold">{formatVND(total)}</p>
          <p className="text-xs text-dim">
            {approved.length} khoản
            {pendingCount > 0 && <span className="text-gold"> · {pendingCount} chờ duyệt</span>}
          </p>
        </div>
        {canAdd && (
          <Link
            href={`/tours/${tour.id}/expenses/new`}
            className="shrink-0 rounded-full bg-ember px-3.5 py-2 text-sm font-semibold text-white shadow-lg shadow-ember/25"
          >
            + Thêm
          </Link>
        )}
      </div>
      {tour.closedAt && <p className="text-center text-sm text-dim">🏁 Tour đã kết thúc, không thể thay đổi chi phí.</p>}
      {views.length === 0 ? (
        <p className="py-8 text-center text-dim">Chưa có khoản chi nào</p>
      ) : (
        <ul className="space-y-2">
          {views.map((e) => (
            <ExpenseItem key={e.id} e={e} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** End-of-tour summary: approved expenses, settled per payer (no netting). */
export async function SummaryTab({ tour, people, viewer }: Props) {
  const [expenses, users] = await Promise.all([listExpenses(tour.id), listUsers()]);
  const approved = expenses.filter((e) => e.status === "approved");
  const pendingCount = expenses.filter((e) => e.status === "pending").length;
  const debts = debtsByPayer(
    people.map((p) => p.id),
    approved.map((e) => ({ amount: Number(e.amount) || 0, paidBy: e.paidBy, participants: parseParticipants(e.participants) })),
  );

  const userById = new Map(users.map((u) => [u.id, u]));
  const personOf = (id: string) => {
    const p = people.find((x) => x.id === id);
    return { id, name: p?.name ?? userById.get(id)?.name ?? "?", avatarUrl: p?.avatarUrl ?? "" };
  };
  const done = !!tour.closedAt;

  // the same summary as a prompt for an image AI: every expense, what each payer spent, who sends whom how much
  const everyone = people.map((p) => p.id);
  const prompt = costsPrompt({
    tour: tour.name,
    dates: formatDateRange(tour.startDate, tour.endDate),
    total: formatVND(sum(approved.map((e) => Number(e.amount) || 0))),
    people: people.length,
    items: approved.map((e) => {
      const amount = Number(e.amount) || 0;
      const parts = parseParticipants(e.participants);
      const whom = parts.length ? parts : everyone;
      return {
        title: e.title || "Khoản chi",
        amount: formatVND(amount),
        payer: personOf(e.paidBy).name,
        forWhom: parts.length ? parts.map((id) => personOf(id).name).join(", ") : "cả đoàn",
        count: whom.length,
        each: formatVND(perPerson(amount, whom.length)),
      };
    }),
    spent: [...debts.keys()].map((id) => ({
      name: personOf(id).name,
      amount: formatVND(sum(approved.filter((e) => e.paidBy === id).map((e) => Number(e.amount) || 0))),
    })),
    // (in the picture two people's back-and-forth is netted into one transfer)
    transfers: netPairs(debts).map((t) => ({ from: personOf(t.from).name, to: personOf(t.to).name, amount: formatVND(t.amount) })),
  });

  // What the viewer owes / is owed, for a one-line personal recap.
  const iOwe = sum([...debts].filter(([payer]) => payer !== viewer.id).map(([, m]) => m.get(viewer.id) ?? 0));
  const owedToMe = sum([...(debts.get(viewer.id)?.values() ?? [])]);

  const notes = (
    <>
      {pendingCount > 0 && (
        <p className="rounded-xl bg-gold/10 px-3.5 py-2.5 text-sm text-gold ring-1 ring-gold/30">
          Có {pendingCount} khoản chi đang chờ duyệt, chưa được tính vào tổng kết.
        </p>
      )}
    </>
  );

  if (debts.size === 0) {
    return (
      <div className="space-y-3">
        {notes}
        <p className="py-8 text-center text-dim">Chưa có khoản chi nào được duyệt để tổng kết</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {notes}
      {(iOwe > 0 || owedToMe > 0) && (
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-2xl bg-danger/10 p-3 ring-1 ring-danger/30">
            <p className="text-xs text-dim">Bạn cần trả</p>
            <p className="font-bold tabular-nums text-danger">{formatVND(iOwe)}</p>
          </div>
          <div className="rounded-2xl bg-emerald-500/10 p-3 ring-1 ring-emerald-500/30">
            <p className="text-xs text-dim">Bạn được nhận</p>
            <p className="font-bold tabular-nums text-emerald-300">{formatVND(owedToMe)}</p>
          </div>
        </div>
      )}

      {[...debts].map(([payerId, owed]) => {
        const payer = personOf(payerId);
        const spent = sum(approved.filter((e) => e.paidBy === payerId).map((e) => Number(e.amount) || 0));
        const toCollect = sum([...owed.values()]);
        return (
          <section key={payerId} className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <header className="flex items-center gap-3 border-b border-line bg-raised/50 px-3 py-2.5">
              <Avatar url={payer.avatarUrl} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  Trả cho {payer.name}
                  {payerId === viewer.id && <span className="font-normal text-dim"> (bạn)</span>}
                </p>
                <p className="text-xs text-dim">Đã chi {formatVND(spent)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-bold tabular-nums text-gold">{formatVND(toCollect)}</p>
                {done && <p className="text-xs font-semibold text-emerald-300">✓ Done</p>}
              </div>
            </header>
            <ul className="divide-y divide-line">
              {[...owed].map(([debtorId, amount]) => {
                const d = personOf(debtorId);
                return (
                  <li key={debtorId} className={`flex items-center gap-3 px-3 py-2 ${debtorId === viewer.id ? "bg-ember/5" : ""}`}>
                    <Avatar url={d.avatarUrl} size={28} />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {d.name}
                      {debtorId === viewer.id && <span className="text-dim"> (bạn)</span>}
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{formatVND(amount)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!done && <p className="text-xs text-dim">Đây là số tạm tính, sẽ chốt khi admin xác nhận tour đã kết thúc.</p>}
      <CostsPrompt text={prompt} />
    </div>
  );
}
