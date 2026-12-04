"use client";

import { useState, useTransition } from "react";
import { logout } from "@/app/actions/account";
import ConfirmSheet from "./ConfirmSheet";

export default function LogoutButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        Đăng xuất
      </button>
      <ConfirmSheet
        open={open}
        title="Đăng xuất?"
        message="Bạn sẽ cần nhập lại số điện thoại và mật khẩu để vào lại."
        confirmLabel="Đăng xuất"
        danger
        pending={pending}
        onConfirm={() => start(() => logout())}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
