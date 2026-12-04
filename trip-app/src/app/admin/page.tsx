import Link from "next/link";
import Avatar from "@/components/Avatar";
import { Card, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import ExpenseItem from "@/components/expenses/ExpenseItem";
import MergeGuestSheet from "@/components/members/MergeGuestSheet";
import { listExpenses } from "@/lib/db/expenses";
import { mergeableGuests } from "@/lib/db/merge";
import { listUsers, toPublicUser } from "@/lib/db/users";
import { toExpenseViews } from "@/lib/expense-view";
import { toursWithPeople } from "@/lib/tour-view";
import { formatDate } from "@/lib/format";
import PendingUserActions from "./PendingUserActions";

export const metadata = { title: "Duyệt" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const { tab = "users" } = await searchParams;
  const [users, expenses, tours] = await Promise.all([listUsers(), listExpenses(), toursWithPeople()]);
  const tourById = new Map(tours.map((x) => [x.tour.id, x]));
  // Pending expenses of live, open tours (oldest first, so nothing waits forever).
  const pendingExpenses = toExpenseViews(
    expenses
      .filter((e) => e.status === "pending" && tourById.get(e.tourId) && !tourById.get(e.tourId)!.tour.closedAt)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    admin,
    users,
    tourById,
    true,
  );
  const guests = await mergeableGuests(users);
  const pendingUsers = users
    .filter((u) => u.status === "pending")
    .map(toPublicUser)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <>
      <PageHeader title="Duyệt" />
      <div className="sticky top-14 z-10 flex gap-1 border-b border-line bg-surface px-4">
        <Tab href="/admin?tab=users" active={tab === "users"} count={pendingUsers.length}>
          Đăng ký thành viên mới
        </Tab>
        <Tab href="/admin?tab=expenses" active={tab === "expenses"} count={pendingExpenses.length}>
          Chi phí
        </Tab>
      </div>

      <div className="space-y-3 p-4">
        {tab === "users" ? (
          pendingUsers.length === 0 ? (
            <Empty>Không có đăng ký nào đang chờ</Empty>
          ) : (
            pendingUsers.map((u) => (
              <Card key={u.id}>
                <div className="flex items-center gap-3">
                  <Avatar url={u.avatarUrl} size={52} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{u.name}</p>
                    <p className="text-sm text-dim">{u.phone}</p>
                    <p className="text-xs text-faint">
                      Sinh ngày {formatDate(u.birthday)} · Đăng ký{" "}
                      {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                </div>
                <PendingUserActions userId={u.id} name={u.name} />
                {guests.some((g) => g.phone === u.phone) && (
                  <div className="mt-3 space-y-2 rounded-xl bg-gold/10 p-3 text-sm ring-1 ring-gold/30">
                    {guests
                      .filter((g) => g.phone === u.phone)
                      .map((g) => (
                        <p key={g.id} className="text-gold">
                          <b className="text-danger">Trùng SĐT {g.phone}</b> với khách <b>{g.name}</b>
                          {g.tours.length > 0 && <> ({g.tours.length} tour: {g.tours.join(", ")})</>}. Ghép vào tài khoản này?
                        </p>
                      ))}
                    <MergeGuestSheet
                      userId={u.id}
                      userName={u.name}
                      userPhone={u.phone}
                      guests={guests.filter((g) => g.phone === u.phone)}
                      approve
                      label="Duyệt và ghép khách"
                      className="w-full py-2.5"
                    />
                  </div>
                )}
              </Card>
            ))
          )
        ) : (
          pendingExpenses.length === 0 ? (
            <Empty>Không có khoản chi nào đang chờ duyệt</Empty>
          ) : (
            <ul className="space-y-2">
              {pendingExpenses.map((e) => (
                <ExpenseItem key={e.id} e={e} />
              ))}
            </ul>
          )
        )}
      </div>
    </>
  );
}

function Tab({ href, active, count, children }: { href: string; active: boolean; count?: number; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`-mb-px border-b-2 px-3 py-3 text-sm font-semibold ${
        active ? "border-ember text-ember" : "border-transparent text-dim"
      }`}
    >
      {children}
      {!!count && <span className="ml-1.5 rounded-full bg-danger px-1.5 text-xs text-white">{count}</span>}
    </Link>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-12 text-center text-dim">{children}</p>;
}
