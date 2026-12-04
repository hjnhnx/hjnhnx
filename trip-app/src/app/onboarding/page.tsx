import { redirect } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { OnboardingForm } from "@/components/forms/AccountForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Hoàn thiện hồ sơ" };

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/reset");
  if (!user.isFirstLogin) redirect("/");

  return (
    <main className="px-5 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <h1 className="text-2xl font-bold">Chào {user.name} 👋</h1>
      <p className="mb-6 mt-1 text-dim">
        Đây là lần đăng nhập đầu tiên. Hãy thêm ảnh đại diện, kiểm tra thông tin và đặt mật khẩu của riêng bạn.
      </p>
      <OnboardingForm defaults={user} />
      <div className="mt-4 text-center">
        <LogoutButton className="text-sm text-dim underline" />
      </div>
    </main>
  );
}
