import { notFound, redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import ExpenseForm from "@/components/expenses/ExpenseForm";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { findExpenseById, parseParticipants } from "@/lib/db/expenses";
import { canEditExpense } from "@/lib/expense-rules";
import { tourWithPeople } from "@/lib/tour-view";

export const metadata = { title: "Sửa khoản chi" };

export default async function EditExpensePage({ params, searchParams }: PageProps<"/tours/[id]/expenses/[eid]/edit">) {
  const user = await requireUser();
  const { id, eid } = await params;
  const back = (await searchParams).back === "pending" ? "pending" : "";
  const backHref = back ? "/pending" : `/tours/${id}?tab=costs`;
  const [found, e] = await Promise.all([tourWithPeople(id), findExpenseById(eid)]);
  if (!found || !e || e.tourId !== id) notFound();
  const isAdmin = user.role === "admin";
  if (found.tour.closedAt || !canEditExpense(user, e)) redirect(`/tours/${id}?tab=costs`);

  return (
    <>
      <PageHeader title="Sửa khoản chi" back={<BackLink href={backHref} />} />
      <ExpenseForm
        tourId={id}
        people={found.people}
        isAdmin={isAdmin}
        status={e.status}
        rejectReason={e.rejectReason}
        back={back}
        defaults={{
          id: e.id,
          title: e.title,
          amount: Number(e.amount),
          date: e.date,
          paidBy: e.paidBy,
          participants: parseParticipants(e.participants),
          receiptUrl: e.receiptUrl,
          receiptPublicId: e.receiptPublicId,
        }}
      />
    </>
  );
}
