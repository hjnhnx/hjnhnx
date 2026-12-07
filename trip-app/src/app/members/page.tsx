import AddMemberButton from "@/components/members/AddMemberButton";
import MemberList from "@/components/members/MemberList";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listMembers, isTrue } from "@/lib/db/users";
import { fold } from "@/lib/format";
import { isFounder } from "@/lib/roles";
import { birthdayMonthDay, currentMonthVN } from "@/lib/birthday";

export const metadata = { title: "Thành viên" };

export default async function MembersPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const month = currentMonthVN();
  const members = (await listMembers())
    .map((m) => ({
      id: m.id,
      name: m.name,
      avatarUrl: m.avatarUrl,
      role: m.role,
      joinedSince: m.joinedSince,
      founder: isFounder(m.id),
      leader: isTrue(m.leader),
      isFirstLogin: isTrue(m.isFirstLogin),
      birthdayDay: birthdayMonthDay(m.birthday)?.month === month ? birthdayMonthDay(m.birthday)!.day : null,
    }))
    .sort((a, b) => fold(a.name).localeCompare(fold(b.name)));

  return (
    <>
      <PageHeader title="Thành viên" action={isAdmin ? <AddMemberButton /> : undefined} />
      <MemberList month={month} members={members} currentUserId={user.id} isAdmin={isAdmin} />
    </>
  );
}
