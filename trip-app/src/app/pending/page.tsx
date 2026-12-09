import { redirect } from "next/navigation";
import ExpenseItem from "@/components/expenses/ExpenseItem";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import MyJoinRequest from "@/components/tours/MyJoinRequest";
import { listExpenses, myOpenExpenses } from "@/lib/db/expenses";
import { listJoinRequests } from "@/lib/db/joins";
import { formatDateRange } from "@/lib/format";
import { tourStatus } from "@/lib/tour-status";
import { listUsers } from "@/lib/db/users";
import { toExpenseViews } from "@/lib/expense-view";
import { toursWithPeople } from "@/lib/tour-view";
import { reviewableTours } from "@/lib/join-view";

export const metadata = { title: "Chờ duyệt" };

/** A member's own expenses waiting for an admin (or rejected), with Sửa / Xoá. */
export default async function PendingPage() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin?tab=expenses");
  const [rows, users, tours] = await Promise.all([myOpenExpenses(user.id), listUsers(), toursWithPeople()]);
  const views = toExpenseViews(rows, user, users, new Map(tours.map((x) => [x.tour.id, x])), true);
  // My "Xin tham gia" / "Điểm danh" requests (waiting, or turned down) of tours that still take people.
  const open = reviewableTours(
    tours.map((x) => x.tour),
    await listExpenses(),
  );
  const myJoins = (await listJoinRequests())
    .filter((r) => r.userId === user.id && (r.status === "pending" || r.status === "rejected"))
    .flatMap((r) => {
      const t = open.get(r.tourId);
      // A turned-down request shows until the tour starts, as before.
      return t && (r.status === "pending" || tourStatus(t) === "upcoming") ? [{ r, t }] : [];
    });
  const rejected = views.filter((e) => e.status === "rejected");
  const waiting = views.filter((e) => e.status === "pending");

  return (
    <>
      <PageHeader title="Chờ duyệt" />
      <div className="space-y-5 p-4">
        {myJoins.length > 0 && (
          <Group title={`Chờ xác nhận tham gia (${myJoins.length})`} hint="Các tour bạn đã bấm “Xin tham gia” hoặc “Điểm danh”.">
            {myJoins.map(({ r, t }) => (
              <MyJoinRequest
                key={r.id}
                id={r.id}
                tourId={t.id}
                tourName={t.name}
                dates={formatDateRange(t.startDate, t.endDate)}
                status={r.status as "pending" | "rejected"}
                reason={r.rejectReason}
              />
            ))}
          </Group>
        )}
        {views.length === 0 ? (
          myJoins.length > 0 ? null : (
            <div className="py-12 text-center">
              <div className="text-4xl">✅</div>
              <p className="mt-3 font-semibold">Không có khoản chi/yêu cầu nào đang chờ duyệt</p>
              <p className="mt-1 text-sm text-dim">Khoản chi và yêu cầu tham gia tour của bạn sẽ hiện ở đây cho tới khi admin duyệt.</p>
            </div>
          )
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
