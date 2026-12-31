import { getCurrentUser } from "@/lib/auth";
import { listExpenses, myOpenExpenses } from "@/lib/db/expenses";
import { listJoinRequests } from "@/lib/db/joins";
import { reviewableTours } from "@/lib/join-view";
import { listTours } from "@/lib/db/tours";
import { listUsers } from "@/lib/db/users";
import SosButton from "@/components/sos/SosButton";
import { sosButtonProps } from "@/components/sos/SosLauncher";
import ChatNavButton from "@/components/chat/ChatNavButton";
import { listChat } from "@/lib/db/chat";
import BottomNavClient, { type NavItem } from "./BottomNavClient";

export default async function BottomNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <BottomNavClient
        items={[
          { href: "/", label: "Trang chủ", icon: "home" },
          { href: "/moments", label: "Khoảnh khắc", icon: "moments" },
          { href: "/places", label: "Đã ghé qua", icon: "places" },
          { href: "/guide", label: "Hướng dẫn", icon: "guide" },
          { href: "/login", label: "Đăng nhập", icon: "login" },
        ]}
      />
    );
  }

  const items: NavItem[] = [
    { href: "/", label: "Trang chủ", icon: "home" },
    { href: "/moments", label: "Khoảnh khắc", icon: "moments" },
    { href: "/places", label: "Đã ghé qua", icon: "places" },
    { href: "/members", label: "Thành viên", icon: "members" },
    // Hướng dẫn moved to the "?" button on the home header and the Hồ sơ page (6 tabs max).
  ];
  if (user.role !== "admin") {
    // Members: their own entries waiting for review; the badge counts rejected ones to fix.
    const rejected = (await myOpenExpenses(user.id)).filter((e) => e.status === "rejected").length;
    items.push({ href: "/pending", label: "Chờ duyệt", icon: "pending", badge: rejected });
  }
  if (user.role === "admin") {
    const [users, expenses, tours, joins] = await Promise.all([listUsers(), listExpenses(), listTours(), listJoinRequests()]);
    const openTours = new Set(tours.filter((t) => !t.closedAt).map((t) => t.id));
    const joinable = reviewableTours(tours, expenses); // closed tours without expenses still take people
    const pending =
      users.filter((u) => u.status === "pending").length +
      expenses.filter((e) => e.status === "pending" && openTours.has(e.tourId)).length +
      joins.filter((r) => r.status === "pending" && joinable.has(r.tourId)).length;
    items.push({ href: "/admin", label: "Duyệt", icon: "approve", badge: pending });
  }
  items.push({ href: "/profile", label: "Hồ sơ", icon: "profile" });

  const sos = await sosButtonProps(user);
  // the group chat in the middle (a dot while there's something new from someone else); SOS floating over the pages
  const last = (await listChat()).filter((m) => m.userId !== user.id).at(-1);
  return (
    <BottomNavClient
      items={items}
      center={!user.isFirstLogin && <ChatNavButton lastAt={last?.createdAt ?? ""} />}
      floating={sos && <SosButton {...sos} />}
      nudge={!user.isFirstLogin}
    />
  );
}
