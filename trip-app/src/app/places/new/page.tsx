import BackLink from "@/components/BackLink";
import PlaceForm from "@/components/places/PlaceForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { toursWithPeople } from "@/lib/tour-view";
import { placeMembers, placeTourOptions } from "@/lib/place-members";

export const metadata = { title: "Thêm địa điểm" };

export default async function NewPlacePage({ searchParams }: PageProps<"/places/new">) {
  await requireAdmin();
  // "+ Thêm điểm" on a tour page: linked to that tour, its people ticked.
  const { tour: tourId } = await searchParams;
  const tours = await placeTourOptions();
  const tour = typeof tourId === "string" ? (await toursWithPeople()).find((t) => t.tour.id === tourId) : undefined;
  return (
    <>
      <PageHeader title="Thêm địa điểm" back={<BackLink href={tour ? `/tours/${tour.tour.id}` : "/places"} />} />
      <PlaceForm
        members={await placeMembers()}
        tours={tours}
        defaults={
          tour && {
            tourId: tour.tour.id,
            date: tour.tour.endDate || tour.tour.startDate,
            memberIds: tour.people.filter((p) => !p.guest).map((p) => p.id),
            guests: tour.people.filter((p) => p.guest).map((p) => p.name),
          }
        }
      />
    </>
  );
}
