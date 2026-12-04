import { notFound, redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import MomentComposer from "@/components/moments/MomentComposer";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { findMomentById, parseImages } from "@/lib/db/moments";

export const metadata = { title: "Sửa khoảnh khắc" };

export default async function EditMomentPage({ params }: PageProps<"/moments/[id]/edit">) {
  const user = await requireUser();
  const { id } = await params;
  const m = await findMomentById(id);
  if (!m) notFound();
  if (m.authorId !== user.id) redirect(`/tours/${m.tourId}`);
  return (
    <>
      <PageHeader title="Sửa khoảnh khắc" back={<BackLink href={`/tours/${m.tourId}`} />} />
      <MomentComposer tourId={m.tourId} edit={{ id: m.id, content: m.content, images: parseImages(m.images) }} />
    </>
  );
}
