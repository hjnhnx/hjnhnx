import { notFound, redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import MomentComposer from "@/components/moments/MomentComposer";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { tourWithPeople } from "@/lib/tour-view";

export const metadata = { title: "Đăng khoảnh khắc" };

export default async function NewMomentPage({ params }: PageProps<"/tours/[id]/moments/new">) {
  const user = await requireUser();
  const { id } = await params;
  const found = await tourWithPeople(id);
  if (!found) notFound();
  if (!found.people.some((p) => p.id === user.id)) redirect(`/tours/${id}`);
  return (
    <>
      <PageHeader title="Đăng khoảnh khắc" back={<BackLink href={`/tours/${id}`} />} />
      <p className="px-4 pt-3 text-sm text-dim">
        Trong tour <b className="text-gold">{found.tour.name}</b>
      </p>
      <MomentComposer tourId={id} />
    </>
  );
}
