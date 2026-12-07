import BackLink from "@/components/BackLink";
import TourForm from "@/components/tours/TourForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { todayVN } from "@/lib/format";
import { tourFormData } from "@/lib/tour-view";
import { thisWeekend, wishGroups } from "@/lib/weekend";

export const metadata = { title: "Tạo tour" };

export default async function NewTourPage({ searchParams }: PageProps<"/tours/new">) {
  const admin = await requireAdmin();
  const { people, pastTours } = await tourFormData();
  // From a "cuối tuần này muốn đi…" wish: the place, this weekend and the people who want to go.
  const wishKey = (await searchParams).wish;
  const wish = typeof wishKey === "string" ? (await wishGroups()).find((g) => g.key === wishKey) : undefined;
  const { sat, sun } = thisWeekend();
  const today = todayVN();
  return (
    <>
      <PageHeader title="Tạo tour" back={<BackLink href="/" />} />
      <TourForm
        people={people}
        pastTours={pastTours}
        defaults={{
          id: "",
          name: wish?.place ?? "",
          tag: "",
          location: wish?.place ?? "",
          description: "",
          startDate: wish ? (sat < today ? today : sat) : "",
          endDate: wish ? sun : "",
          coverUrl: "",
          coverPublicId: "",
          memberIds: wish ? wish.people.map((p) => p.id) : [admin.id], // the creator usually goes too; untick if not
          wishKey: wish?.key,
        }}
      />
    </>
  );
}
