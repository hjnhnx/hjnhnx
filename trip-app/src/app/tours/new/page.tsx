import BackLink from "@/components/BackLink";
import TourForm from "@/components/tours/TourForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { placeViews } from "@/lib/place-view";
import { todayVN } from "@/lib/format";
import { tourFormData } from "@/lib/tour-view";
import { thisWeekend, wishGroups } from "@/lib/weekend";

export const metadata = { title: "Tạo tour" };

export default async function NewTourPage({ searchParams }: PageProps<"/tours/new">) {
  const admin = await requireAdmin();
  const { people, pastTours } = await tourFormData();
  // From a "cuối tuần này muốn đi…" wish: the place, this weekend and the people who want to go.
  const { wish: wishKey, place: placeId } = await searchParams;
  const wish = typeof wishKey === "string" ? (await wishGroups()).find((g) => g.key === wishKey) : undefined;
  // From a "đã ghé qua" place without a tour: its name, day and people (guests become tour guests).
  const place = typeof placeId === "string" ? (await placeViews()).find((p) => p.id === placeId && !p.tour) : undefined;
  const { sat, sun } = thisWeekend();
  const today = todayVN();
  return (
    <>
      <PageHeader title={place ? "Tạo tour từ địa điểm" : "Tạo tour"} back={<BackLink href={place ? "/places" : "/"} />} />
      <TourForm
        people={people}
        pastTours={pastTours}
        defaults={{
          id: "",
          name: place?.name ?? wish?.place ?? "",
          tag: "",
          location: place?.name ?? wish?.place ?? "",
          description: "",
          startDate: place?.date ?? (wish ? (sat < today ? today : sat) : ""),
          endDate: place?.date ?? (wish ? sun : ""),
          coverUrl: "",
          coverPublicId: "",
          // the creator usually goes too; untick if not
          memberIds: place ? place.members.map((m) => m.id) : wish ? wish.people.map((p) => p.id) : [admin.id],
          newGuests: place?.guests.map((name) => ({ name, phone: "" })),
          wishKey: wish?.key,
          fromPlace: place?.id,
        }}
      />
    </>
  );
}
