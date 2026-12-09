import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import MomentCard from "@/components/moments/MomentCard";
import MomentComments from "@/components/moments/MomentComments";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { cldUrl } from "@/lib/cld-url";
import { COMMENT_EDIT_MS } from "@/lib/comment-limits";
import { listComments } from "@/lib/db/moment-social";
import { findMomentById, parseImages } from "@/lib/db/moments";
import { findTourById } from "@/lib/db/tours";
import { listUsers } from "@/lib/db/users";
import { momentSocial, timeAgo, toMomentViews } from "@/lib/moment-view";

async function load(id: string) {
  const m = await findMomentById(id);
  const tour = m ? await findTourById(m.tourId) : null;
  return m && tour && !tour.deletedAt ? { m, tour } : null;
}

export async function generateMetadata({ params }: PageProps<"/moments/[id]">): Promise<Metadata> {
  const found = await load((await params).id);
  if (!found) return { title: "Khoảnh khắc" };
  const { m, tour } = found;
  const author = (await listUsers()).find((u) => u.id === m.authorId)?.name ?? "";
  const photo = parseImages(m.images)[0];
  // Link preview when the moment is shared (Zalo, Messenger…).
  const title = `Khoảnh khắc của ${author} · ${tour.name}`;
  const description = m.content ? m.content.slice(0, 150) : `📸 ${tour.name} · Ride or Die`;
  return {
    title,
    description,
    openGraph: { title, description, images: [(photo && cldUrl(photo.url, "c_fill,g_auto,w_1200,h_630")) || "/logo.jpg"] },
  };
}

/** One moment with its comments. Anyone can look; logged-in people heart and comment. */
export default async function MomentPage({ params }: PageProps<"/moments/[id]">) {
  const { id } = await params;
  const found = await load(id);
  if (!found) notFound();
  const { m, tour } = found;
  const viewer = await getCurrentUser();
  const me = viewer && !viewer.isFirstLogin ? viewer : null;
  const [users, social, comments] = await Promise.all([listUsers(), momentSocial(me), listComments(m.id)]);
  const [view] = toMomentViews([m], me, users, social, new Map([[tour.id, tour]]));
  const byId = new Map(users.map((u) => [u.id, u]));

  return (
    <>
      <PageHeader title="Khoảnh khắc" back={<BackLink href={`/tours/${tour.id}`} />} />
      <div className="space-y-4 p-4">
        <MomentCard m={view} detail />
        <MomentComments
          momentId={m.id}
          canComment={!!me}
          comments={comments.map((c) => {
            const a = byId.get(c.authorId);
            return {
              id: c.id,
              parentId: c.parentId,
              author: { id: c.authorId, name: a?.name ?? "?", avatarUrl: a?.status === "active" ? a.avatarUrl : "" },
              content: c.content,
              when: timeAgo(c.createdAt),
              canDelete: !!me && (me.id === c.authorId || me.role === "admin"),
              // the author may fix it for 5 minutes (the page hides the button when time is up)
              editUntil: me?.id === c.authorId ? Date.parse(c.createdAt) + COMMENT_EDIT_MS : 0,
            };
          })}
        />
      </div>
    </>
  );
}
