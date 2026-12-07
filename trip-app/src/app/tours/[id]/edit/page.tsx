import { notFound, redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import TourForm from "@/components/tours/TourForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { listPlaces } from "@/lib/db/places";
import { tourFormData } from "@/lib/tour-view";

export const metadata = { title: "Sửa tour" };

export default async function EditTourPage({ params }: PageProps<"/tours/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const { people, pastTours, current } = await tourFormData(id);
  if (!current) notFound();
  const t = current.tour;
  if (t.closedAt) redirect(`/tours/${id}`); // a finished tour is final
  return (
    <>
      <PageHeader title="Sửa tour" back={<BackLink href={`/tours/${id}`} />} />
      <TourForm
        people={people}
        pastTours={pastTours}
        defaults={{
          id: t.id,
          name: t.name,
          tag: t.tag,
          location: t.location,
          description: t.description,
          startDate: t.startDate,
          endDate: t.endDate,
          coverUrl: t.coverUrl,
          coverPublicId: t.coverPublicId,
          memberIds: current.people.map((p) => p.id),
          addPlace: (await listPlaces()).some((p) => p.tourId === t.id),
        }}
      />
    </>
  );
}
