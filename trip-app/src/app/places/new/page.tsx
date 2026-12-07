import BackLink from "@/components/BackLink";
import PlaceForm from "@/components/places/PlaceForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { placeMembers } from "@/lib/place-members";

export const metadata = { title: "Thêm địa điểm" };

export default async function NewPlacePage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Thêm địa điểm" back={<BackLink href="/places" />} />
      <PlaceForm members={await placeMembers()} />
    </>
  );
}
