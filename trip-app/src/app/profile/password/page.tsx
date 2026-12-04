import BackLink from "@/components/BackLink";
import { ChangePasswordForm } from "@/components/forms/AccountForms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Đổi mật khẩu" };

export default async function PasswordPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Đổi mật khẩu" back={<BackLink href="/profile" />} />
      <div className="p-4">
        <ChangePasswordForm />
      </div>
    </>
  );
}
