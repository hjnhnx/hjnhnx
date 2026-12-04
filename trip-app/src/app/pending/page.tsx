import { redirect } from "next/navigation";
import ExpenseItem from "@/components/expenses/ExpenseItem";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { myOpenExpenses } from "@/lib/db/expenses";
import { listUsers } from "@/lib/db/users";
import { toExpenseViews } from "@/lib/expense-view";
import { toursWithPeople } from "@/lib/tour-view";

export const metadata = { title: "Chờ duyệt" };

/** A member's own expenses waiting for an admin (or rejected), with Sửa / Xoá. */
export default async function PendingPage() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin?tab=expenses");
  const [rows, users, tours] = await Promise.all([myOpenExpenses(user.id), listUsers(), toursWithPeople()]);
  const views = toExpenseViews(rows, user, users, new Map(tours.map((x) => [x.tour.id, x])), true);
  const rejected = views.filter((e) => e.status === "rejected");
  const waiting = views.filter((e) => e.status === "pending");

  return (
    <>
      <PageHeader title="Chờ duyệt" />
      <div className="space-y-5 p-4">
        {views.length === 0 ? (
          <div className="py-12 text-center">
            <div className="text-4xl">✅</div>
            <p className="mt-3 font-semibold">Không có khoản chi nào đang chờ</p>
            <p className="mt-1 text-sm text-dim">Khoản chi bạn thêm vào tour sẽ hiện ở đây cho tới khi admin duyệt.</p>
          </div>
        ) : (
          <>
            {rejected.length > 0 && (
              <Group title={`Bị từ chối (${rejected.length})`} hint="Sửa lại để gửi duyệt lại, hoặc xoá nếu không cần nữa." danger>
                {rejected.map((e) => (
                  <ExpenseItem key={e.id} e={e} back="pending" />
                ))}
              </Group>
            )}
            {waiting.length > 0 && (
              <Group title={`Đang chờ admin duyệt (${waiting.length})`} hint="Được duyệt rồi sẽ tính vào tổng kết của tour.">
                {waiting.map((e) => (
                  <ExpenseItem key={e.id} e={e} back="pending" />
                ))}
              </Group>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Group({ title, hint, danger, children }: { title: string; hint: string; danger?: boolean; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="px-1">
        <h2 className={`font-semibold ${danger ? "text-danger" : "text-gold"}`}>{title}</h2>
        <p className="text-xs text-dim">{hint}</p>
      </div>
      <ul className="space-y-3">{children}</ul>
    </section>
  );
}
