import BackLink from "@/components/BackLink";
import TourForm from "@/components/tours/TourForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { tourFormData } from "@/lib/tour-view";

export const metadata = { title: "Tạo tour" };

export default async function NewTourPage() {
  const admin = await requireAdmin();
  const { people, pastTours } = await tourFormData();
  return (
    <>
      <PageHeader title="Tạo tour" back={<BackLink href="/" />} />
      <TourForm
        people={people}
        pastTours={pastTours}
        defaults={{
          id: "",
          name: "",
          tag: "",
          location: "",
          description: "",
          startDate: "",
          endDate: "",
          coverUrl: "",
          coverPublicId: "",
          memberIds: [admin.id], // the creator usually goes too; untick if not
        }}
      />
    </>
  );
}
