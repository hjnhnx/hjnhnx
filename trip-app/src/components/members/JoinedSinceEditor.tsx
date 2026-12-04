"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { setMemberJoinedSince } from "@/app/actions/members";
import MonthYearField from "@/components/forms/MonthYearField";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { formatMonth } from "@/lib/format";

/** Admin-only row: shows the join month with an edit button opening a picker sheet. */
export default function JoinedSinceEditor({ userId, name, value }: { userId: string; name: string; value: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = (next: string) =>
    start(async () => {
      const res = await setMemberJoinedSince(userId, next);
      if ("error" in res) return setError(res.error);
      setError(null);
      setOpen(false);
      router.refresh();
    });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save(String(new FormData(e.currentTarget).get("joinedSince") ?? ""));
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="min-w-0 text-sm text-dim">Tham gia Ride or Die từ</span>
        <span className="flex shrink-0 items-center gap-3 whitespace-nowrap">
          <span className={`font-medium ${value ? "" : "text-faint"}`}>{value ? formatMonth(value) : "Chưa có"}</span>
          <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-ember">
            Sửa
          </button>
        </span>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Thời điểm tham gia" locked={pending}>
        <p className="mt-1 text-center text-sm text-dim">{name} tham gia Ride or Die từ tháng nào?</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <MonthYearField label="Tháng / năm" name="joinedSince" defaultValue={value} />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Đang lưu…" : "Lưu"}
          </Button>
          {value && (
            <Button type="button" variant="ghost" className="w-full" disabled={pending} onClick={() => save("")}>
              Xoá thời điểm tham gia
            </Button>
          )}
        </form>
      </Sheet>
    </>
  );
}
