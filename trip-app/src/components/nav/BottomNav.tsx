import { getCurrentUser } from "@/lib/auth";
import { listExpenses, myOpenExpenses } from "@/lib/db/expenses";
import { listTours } from "@/lib/db/tours";
import { listUsers } from "@/lib/db/users";
import BottomNavClient, { type NavItem } from "./BottomNavClient";

export default async function BottomNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <BottomNavClient
        items={[
          { href: "/", label: "Trang chủ", icon: "home" },
          { href: "/moments", label: "Khoảnh khắc", icon: "moments" },
          { href: "/guide", label: "Hướng dẫn", icon: "guide" },
          { href: "/login", label: "Đăng nhập", icon: "login" },
        ]}
      />
    );
  }

  const items: NavItem[] = [
    { href: "/", label: "Trang chủ", icon: "home" },
    { href: "/moments", label: "Khoảnh khắc", icon: "moments" },
    { href: "/members", label: "Thành viên", icon: "members" },
    { href: "/guide", label: "Hướng dẫn", icon: "guide" },
  ];
  if (user.role !== "admin") {
    // Members: their own entries waiting for review; the badge counts rejected ones to fix.
    const rejected = (await myOpenExpenses(user.id)).filter((e) => e.status === "rejected").length;
    items.push({ href: "/pending", label: "Chờ duyệt", icon: "pending", badge: rejected });
  }
  if (user.role === "admin") {
    const [users, expenses, tours] = await Promise.all([listUsers(), listExpenses(), listTours()]);
    const openTours = new Set(tours.filter((t) => !t.closedAt).map((t) => t.id));
    const pending =
      users.filter((u) => u.status === "pending").length +
      expenses.filter((e) => e.status === "pending" && openTours.has(e.tourId)).length;
    items.push({ href: "/admin", label: "Duyệt", icon: "approve", badge: pending });
  }
  items.push({ href: "/profile", label: "Hồ sơ", icon: "profile" });

  return <BottomNavClient items={items} />;
}
