"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import Sheet from "./Sheet";

type Props = {
  open: boolean;
  title: string;
  message?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Yes/no confirmation in a bottom sheet. */
export default function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Huỷ",
  danger,
  pending,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Sheet open={open} onClose={onCancel} title={title} locked={pending}>
      {message && <div className="mt-1 text-center text-dim">{message}</div>}
      <div className="mt-5 space-y-2">
        <Button variant={danger ? "danger" : "primary"} className="w-full" disabled={pending} onClick={onConfirm}>
          {pending ? "Đang xử lý…" : confirmLabel}
        </Button>
        <Button variant="secondary" className="w-full" disabled={pending} onClick={onCancel}>
          {cancelLabel}
        </Button>
      </div>
    </Sheet>
  );
}
