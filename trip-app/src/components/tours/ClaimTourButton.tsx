"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelJoin, requestJoin } from "@/app/actions/join";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";

/**
 * "Điểm danh": a member who went on a tour (started or ended, no expenses yet) but is
 * not on its list asks an admin to add them. Shows the pending request once sent.
 */
export default function ClaimTourButton({
  tourId,
  tourName,
  dates,
  requestId,
}: {
  tourId: string;
  tourName: string;
  dates: string;
  requestId?: string; // set while the request waits for an admin
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ error: string } | { ok: true }>) =>
    start(async () => {
      const r = await fn();
      if ("error" in r) return setError(r.error);
      setError(null);
      setOpen(false);
      router.refresh();
    });

  if (requestId) {
    return (
      <span className="flex items-center gap-2 text-sm">
        <span className="font-semibold text-gold">⏳ Chờ bổ sung</span>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => cancelJoin(requestId))}
          className="font-semibold text-dim underline disabled:opacity-50"
        >
          Huỷ
        </button>
        {error && <span className="text-danger">{error}</span>}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-gold ring-1 ring-gold/40 active:bg-gold/10"
      >
        🙋 Điểm danh
      </button>
      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          setError(null);
        }}
        title="Điểm danh"
        locked={pending}
      >
        <div className="space-y-4 pt-2">
          <p className="text-center text-sm text-dim">
            Bạn đã đi <b className="text-ink">{tourName}</b> ({dates}) mà chưa có tên?
            <br />
            Gửi yêu cầu để admin bổ sung bạn vào danh sách.
          </p>
          {error && <Alert>{error}</Alert>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={pending} onClick={() => setOpen(false)}>
              Thôi
            </Button>
            <Button disabled={pending} onClick={() => run(() => requestJoin(tourId))}>
              {pending ? "Đang gửi…" : "Gửi yêu cầu"}
            </Button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
