import { notFound, redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import ExpenseForm from "@/components/expenses/ExpenseForm";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { tourWithPeople } from "@/lib/tour-view";

export const metadata = { title: "Thêm khoản chi" };

export default async function NewExpensePage({ params }: PageProps<"/tours/[id]/expenses/new">) {
  const user = await requireUser();
  const { id } = await params;
  const found = await tourWithPeople(id);
  if (!found) notFound();
  const isAdmin = user.role === "admin";
  const inTour = found.people.some((p) => p.id === user.id);
  if (found.tour.closedAt || (!isAdmin && !inTour)) redirect(`/tours/${id}?tab=costs`);

  return (
    <>
      <PageHeader title="Thêm khoản chi" back={<BackLink href={`/tours/${id}?tab=costs`} />} />
      <ExpenseForm
        tourId={id}
        people={found.people}
        isAdmin={isAdmin}
        defaults={{
          id: "",
          title: "",
          amount: 0,
          date: "",
          paidBy: inTour ? user.id : "",
          participants: [],
          receiptUrl: "",
          receiptPublicId: "",
        }}
      />
    </>
  );
}
