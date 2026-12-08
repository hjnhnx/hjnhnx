import Link from "next/link";
import { notFound } from "next/navigation";
import AvatarZoom from "@/components/AvatarZoom";
import BackLink from "@/components/BackLink";
import JoinedSinceEditor from "@/components/members/JoinedSinceEditor";
import JoinedTours from "@/components/members/JoinedTours";
import MemberAdminActions from "@/components/members/MemberAdminActions";
import SocialLinks from "@/components/SocialLinks";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import MergeGuestSheet from "@/components/members/MergeGuestSheet";
import MergedGuests from "@/components/members/MergedGuests";
import { activeMergesInto, mergeableGuests } from "@/lib/db/merge";
import { findUserById, isTrue, listUsers } from "@/lib/db/users";
import { formatDate, formatMonth } from "@/lib/format";
import { isFounder, isSuperAdmin } from "@/lib/roles";
import { joinedTours } from "@/lib/tour-view";

export default async function MemberDetailPage({ params }: PageProps<"/members/[id]">) {
  const viewer = await requireUser();
  const { id } = await params;
  const m = await findUserById(id);
  if (!m || m.role === "guest" || m.status !== "active" || m.mergedInto) notFound();

  const isSelf = m.id === viewer.id;
  const guests = viewer.role === "admin" ? await mergeableGuests(await listUsers()) : [];
  const merges = viewer.role === "admin" ? await mergedGuestsOf(m.id) : [];
  const suggested = guests.filter((g) => g.phone && g.phone === m.phone).length;
  const isAdmin = viewer.role === "admin";
  const targetIsAdmin = m.role === "admin";
  const viewerIsOwner = isSuperAdmin(viewer.id);
  // Mirrors the server-side checks in actions/members.ts (which remain authoritative).
  const canManage = !isSuperAdmin(m.id) && (!targetIsAdmin || viewerIsOwner);
  const canPromote = !targetIsAdmin;
  const canDemote = targetIsAdmin && viewerIsOwner && !isSuperAdmin(m.id);

  return (
    <>
      <PageHeader title={m.name} back={<BackLink href="/members" />} />
      <div className="space-y-4 p-4">
        <Card className="flex flex-col items-center gap-2 py-6 text-center">
          <AvatarZoom url={m.avatarUrl} size={112} alt={m.name} />
          <h2 className="mt-1 text-xl font-bold">{m.name}</h2>
          {(m.role === "admin" || isTrue(m.leader)) && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {m.role === "admin" && (
                <span className="rounded-full bg-ember/15 px-2.5 py-0.5 text-xs font-semibold text-ember">Admin</span>
              )}
              {isTrue(m.leader) && (
                <span className="rounded-full bg-ember/15 px-2.5 py-0.5 text-xs font-semibold text-ember">🚩 Dẫn đoàn</span>
              )}
            </div>
          )}
          <div className="mt-2">
            <SocialLinks user={m} />
          </div>
        </Card>

        <Card className="divide-y divide-line p-0">
          <Row
            label="Số điện thoại"
            value={
              <a href={`tel:${m.phone}`} className="text-ember">
                {m.phone}
              </a>
            }
          />
          <Row label="Ngày sinh" value={formatDate(m.birthday)} />
          {isFounder(m.id) ? (
            <Row label="Ride or Die" value={<span className="font-semibold text-gold">Người sáng lập</span>} />
          ) : isAdmin ? (
            <JoinedSinceEditor userId={m.id} name={m.name} value={m.joinedSince} />
          ) : (
            m.joinedSince && <Row label="Tham gia Ride or Die từ" value={formatMonth(m.joinedSince)} />
          )}
          {isAdmin && isTrue(m.isFirstLogin) && (
            <Row label="Trạng thái" value={<span className="text-gold">Chưa đăng nhập lần đầu</span>} />
          )}
        </Card>

        <JoinedTours tours={await joinedTours(m.id)} />

        {isSelf ? (
          <Link href="/profile/edit" className="block text-center text-sm font-semibold text-ember">
            Sửa thông tin của bạn
          </Link>
        ) : (
          isAdmin && (
            <MemberAdminActions
              userId={m.id}
              name={m.name}
              isLeader={isTrue(m.leader)}
              canManage={canManage}
              canPromote={canPromote}
              canDemote={canDemote}
            />
          )
        )}
        {isAdmin && merges.length > 0 && <MergedGuests userName={m.name} merges={merges} />}
        {isAdmin && guests.length > 0 && (
          <div className="space-y-1.5">
            <MergeGuestSheet
              userId={m.id}
              userName={m.name}
              userPhone={m.phone}
              guests={guests}
              label={suggested ? `Ghép khách vào tài khoản này (${suggested} trùng SĐT)` : "Ghép khách vào tài khoản này"}
              className="w-full"
            />
            <p className="text-center text-xs text-dim">
              Dùng khi người này từng đi tour với tư cách khách: lịch sử tour và chi phí được chuyển sang tài khoản.
            </p>
          </div>
        )}
      </div>
    </>
  );
}

/** Guests merged into this account (not undone), for the admin's "Tách" list. */
async function mergedGuestsOf(userId: string) {
  const [merges, users] = await Promise.all([activeMergesInto(userId), listUsers()]);
  const fmt = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return merges.flatMap((x) => {
    const g = users.find((u) => u.id === x.guestId && u.mergedInto === userId);
    return g ? [{ mergeId: x.id, name: g.name, when: fmt.format(new Date(x.createdAt)) }] : [];
  });
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <span className="text-sm text-dim">{label}</span>
      <span className="truncate text-right font-medium">{value}</span>
    </div>
  );
}
