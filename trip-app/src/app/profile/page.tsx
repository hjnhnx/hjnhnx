import Link from "next/link";
import AvatarZoom from "@/components/AvatarZoom";
import DesignCredit from "@/components/DesignCredit";
import LogoutButton from "@/components/LogoutButton";
import MusicToggle from "@/components/MusicToggle";
import PushToggle from "@/components/PushToggle";
import SocialLinks from "@/components/SocialLinks";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMonth } from "@/lib/format";
import { joinedTours } from "@/lib/tour-view";
import JoinedTours from "@/components/members/JoinedTours";
import { isFounder } from "@/lib/roles";

export const metadata = { title: "Hồ sơ" };

export default async function ProfilePage() {
  const user = await requireUser();
  const myTours = await joinedTours(user.id);

  return (
    <>
      <PageHeader title="Hồ sơ của tôi" />
      <div className="space-y-4 p-4">
        <Card className="flex flex-col items-center gap-2 py-6 text-center">
          <AvatarZoom url={user.avatarUrl} size={96} alt={user.name} />
          <h2 className="mt-1 text-xl font-bold">{user.name}</h2>
          {user.role === "admin" && <span className="rounded-full bg-ember/15 px-2.5 py-0.5 text-xs font-semibold text-ember">Admin</span>}
          <div className="mt-2">
            <SocialLinks user={user} />
          </div>
        </Card>

        <Card className="divide-y divide-line p-0">
          <Row label="Số điện thoại" value={user.phone} />
          <Row label="Ngày sinh" value={formatDate(user.birthday)} />
          {isFounder(user.id) ? (
            <Row label="Ride or Die" value={<span className="font-semibold text-gold">Người sáng lập</span>} />
          ) : (
            user.joinedSince && <Row label="Tham gia Ride or Die từ" value={formatMonth(user.joinedSince)} />
          )}
        </Card>

        <JoinedTours tours={myTours} />

        <PushToggle />

        <MusicToggle />

        <Card className="divide-y divide-line p-0">
          <MenuLink href="/profile/edit">Sửa thông tin cá nhân</MenuLink>
          <MenuLink href="/profile/password">Đổi mật khẩu</MenuLink>
          <MenuLink href="/guide">Hướng dẫn sử dụng</MenuLink>
          <MenuLink href="/about">Về Ride or Die</MenuLink>
          <LogoutButton className="w-full px-4 py-3.5 text-left font-medium text-danger active:bg-raised" />
        </Card>

        <DesignCredit className="pt-2" />
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <span className="text-sm text-dim">{label}</span>
      <span className="truncate text-right font-medium">{value}</span>
    </div>
  );
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center justify-between px-4 py-3.5 font-medium active:bg-raised">
      {children}
      <span className="text-faint">›</span>
    </Link>
  );
}
