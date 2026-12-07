"use client";

import Link from "next/link";
import { useState } from "react";
import { changePassword, completeOnboarding, login, register, updateProfile } from "@/app/actions/account";
import { Alert, Button, Field, SectionTitle } from "@/components/ui";
import PasswordField from "./PasswordField";
import ProfileFields, { type ProfileDefaults } from "./ProfileFields";
import { useFormAction } from "./useFormAction";
import { focusOnDesktop } from "@/lib/focus";

export function LoginForm({ next }: { next?: string }) {
  const { state, pending, onSubmit } = useFormAction(login);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {state.error && <Alert>{state.error}</Alert>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Số điện thoại" name="phone" type="tel" inputMode="tel" autoComplete="tel" required ref={focusOnDesktop} />
      <PasswordField label="Mật khẩu" name="password" autoComplete="current-password" required />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </Button>
      <p className="text-center text-sm text-dim">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="font-semibold text-ember">
          Đăng ký
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const { state, pending, onSubmit } = useFormAction(register);
  const [uploading, setUploading] = useState(false);

  if (state.ok) {
    return (
      <div className="space-y-4 text-center">
        <div className="text-5xl">🎉</div>
        <h2 className="text-lg font-bold">Đã gửi đăng ký</h2>
        <p className="text-dim">Admin sẽ duyệt tài khoản của bạn. Sau khi được duyệt, bạn có thể đăng nhập.</p>
        <Link href="/login" className="block font-semibold text-ember">
          Về trang đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ProfileFields onUploadingChange={setUploading} />
      <PasswordField label="Mật khẩu" name="newPassword" autoComplete="new-password" required minLength={6} />
      <PasswordField label="Nhập lại mật khẩu" name="confirmPassword" autoComplete="new-password" required />
      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending || uploading} className="w-full">
        {uploading ? "Đang tải ảnh…" : pending ? "Đang gửi…" : "Gửi đăng ký"}
      </Button>
    </form>
  );
}

export function OnboardingForm({ defaults }: { defaults: ProfileDefaults }) {
  const { state, pending, onSubmit } = useFormAction(completeOnboarding);
  const [uploading, setUploading] = useState(false);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ProfileFields defaults={defaults} onUploadingChange={setUploading} />
      <div className="space-y-4">
        <SectionTitle>Đặt mật khẩu mới</SectionTitle>
        <PasswordField label="Mật khẩu mới" name="newPassword" autoComplete="new-password" required minLength={6} />
        <PasswordField label="Nhập lại mật khẩu" name="confirmPassword" autoComplete="new-password" required />
      </div>
      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending || uploading} className="w-full">
        {uploading ? "Đang tải ảnh…" : pending ? "Đang lưu…" : "Hoàn tất"}
      </Button>
    </form>
  );
}

export function ProfileEditForm({ defaults }: { defaults: ProfileDefaults }) {
  const { state, pending, onSubmit } = useFormAction(updateProfile);
  const [uploading, setUploading] = useState(false);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ProfileFields defaults={defaults} onUploadingChange={setUploading} />
      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending || uploading} className="w-full">
        {uploading ? "Đang tải ảnh…" : pending ? "Đang lưu…" : "Lưu thay đổi"}
      </Button>
    </form>
  );
}

export function ChangePasswordForm() {
  const { state, pending, onSubmit } = useFormAction(changePassword);
  return (
    <form onSubmit={onSubmit} className="space-y-4" key={state.ok ? "done" : "form"}>
      {state.ok && <Alert kind="success">{state.message}</Alert>}
      <PasswordField label="Mật khẩu hiện tại" name="currentPassword" autoComplete="current-password" required />
      <PasswordField label="Mật khẩu mới" name="newPassword" autoComplete="new-password" required minLength={6} />
      <PasswordField label="Nhập lại mật khẩu mới" name="confirmPassword" autoComplete="new-password" required />
      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Đang lưu…" : "Đổi mật khẩu"}
      </Button>
    </form>
  );
}
