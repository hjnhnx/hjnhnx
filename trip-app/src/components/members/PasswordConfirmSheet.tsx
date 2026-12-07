"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import PasswordField from "@/components/forms/PasswordField";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { focusOnDesktop } from "@/lib/focus";

/** Confirmation that requires the acting user to re-type their own password. */
export default function PasswordConfirmSheet({
  open,
  title,
  message,
  confirmLabel,
  danger,
  pending,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  pending?: boolean;
  error?: string | null;
  onConfirm: (password: string) => void;
  onCancel: () => void;
}) {
  const [password, setPassword] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onConfirm(password);
  };
  const close = () => {
    setPassword("");
    onCancel();
  };

  return (
    <Sheet open={open} onClose={close} title={title} locked={pending}>
      <div className="mt-1 text-center text-dim">{message}</div>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <PasswordField
          label="Nhập mật khẩu của bạn để xác nhận"
          name="confirm-password"
          autoComplete="current-password"
          required
          ref={focusOnDesktop}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <Alert>{error}</Alert>}
        <Button type="submit" variant={danger ? "danger" : "primary"} className="w-full" disabled={pending || !password}>
          {pending ? "Đang xử lý…" : confirmLabel}
        </Button>
        <Button type="button" variant="secondary" className="w-full" disabled={pending} onClick={close}>
          Huỷ
        </Button>
      </form>
    </Sheet>
  );
}
