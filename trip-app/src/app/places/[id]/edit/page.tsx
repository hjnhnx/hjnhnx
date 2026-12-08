import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import PlaceForm from "@/components/places/PlaceForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { placeMembers, placeTourOptions } from "@/lib/place-members";
import { placeViews } from "@/lib/place-view";

export const metadata = { title: "Sửa địa điểm" };

export default async function EditPlacePage({ params }: PageProps<"/places/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const p = (await placeViews()).find((v) => v.id === id);
  if (!p) notFound();
  return (
    <>
      <PageHeader title="Sửa địa điểm" back={<BackLink href="/places" />} />
      <PlaceForm
        members={await placeMembers(p.members.map((m) => m.id))}
        tours={await placeTourOptions()}
        defaults={{
          id: p.id,
          name: p.name,
          date: p.date,
          mapUrl: p.mapUrl,
          memberIds: p.members.map((m) => m.id),
          guests: p.guests,
          followsTour: p.followsTour ? p.tour?.name : undefined,
          tourId: p.tour?.id,
          lat: p.ownPin ? String(p.pin?.lat) : "",
          lng: p.ownPin ? String(p.pin?.lng) : "",
        }}
      />
    </>
  );
}
