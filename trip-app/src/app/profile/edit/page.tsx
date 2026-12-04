import BackLink from "@/components/BackLink";
import { ProfileEditForm } from "@/components/forms/AccountForms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Sửa thông tin" };

export default async function EditProfilePage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Sửa thông tin cá nhân" back={<BackLink href="/profile" />} />
      <div className="p-4">
        <ProfileEditForm defaults={user} />
      </div>
    </>
  );
}
