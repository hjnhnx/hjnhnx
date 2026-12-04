"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { previewUnmerge, unmergeGuest } from "@/app/actions/merge";
import type { UndoPreview } from "@/lib/db/merge";
import PasswordConfirmSheet from "./PasswordConfirmSheet";

export type MergedGuest = { mergeId: string; name: string; when: string };

/** Admin: guests merged into this account, each with a "Tách" (undo merge) button. */
export default function MergedGuests({ userName, merges }: { userName: string; merges: MergedGuest[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<MergedGuest | null>(null);
  const [preview, setPreview] = useState<UndoPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const open = (g: MergedGuest) =>
    start(async () => {
      setPicked(g);
      setPreview(null);
      setError(null);
      const r = await previewUnmerge(g.mergeId);
      if ("error" in r) setError(r.error);
      else setPreview(r.preview);
    });
  const close = () => {
    setPicked(null);
    setPreview(null);
    setError(null);
  };
  const confirm = (password: string) =>
    start(async () => {
      if (!picked) return;
      const r = await unmergeGuest(picked.mergeId, password);
      if ("error" in r) return setError(r.error);
      close();
      router.refresh();
    });

  return (
    <div className="space-y-1.5">
      <p className="px-1 text-sm font-semibold text-dim">Khách đã ghép vào tài khoản này</p>
      <ul className="divide-y divide-line rounded-2xl bg-surface ring-1 ring-line">
        {merges.map((g) => (
          <li key={g.mergeId} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{g.name}</span>
              <span className="block text-xs text-dim">Ghép lúc {g.when}</span>
            </span>
            <button
              type="button"
              disabled={pending}
              onClick={() => open(g)}
              className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-danger ring-1 ring-danger/50 active:bg-danger/10 disabled:opacity-50"
            >
              Tách
            </button>
          </li>
        ))}
      </ul>

      <PasswordConfirmSheet
        open={!!picked}
        title={`Tách ${picked?.name ?? "khách"}`}
        danger
        pending={pending}
        error={error}
        confirmLabel="Tách khách"
        onCancel={close}
        onConfirm={confirm}
        message={
          !preview ? (
            !error && <p>Đang kiểm tra…</p>
          ) : (
            <div className="space-y-2 rounded-2xl bg-bg/60 p-3 text-left text-sm text-ink ring-1 ring-line">
              <p>
                <b>{picked?.name}</b> trở lại làm khách, tách khỏi <b className="text-gold">{userName}</b>.
              </p>
              <p>
                Trả lại {preview.tours.length} tour
                {preview.tours.length > 0 && <span className="text-dim">: {preview.tours.join(", ")}</span>}
              </p>
              <p>Trả lại {preview.expenses} khoản chi như trước khi ghép.</p>
              {preview.lostTours.length > 0 && (
                <p className="font-semibold text-gold">
                  ⚠ {userName} đã bị bỏ khỏi: {preview.lostTours.join(", ")} sau khi ghép, khách sẽ không được thêm lại
                  vào các tour này.
                </p>
              )}
              {preview.conflicts > 0 && (
                <p className="font-semibold text-gold">
                  ⚠ {preview.conflicts} chỗ trong khoản chi đã bị sửa sau khi ghép, sẽ giữ nguyên như hiện tại.
                </p>
              )}
            </div>
          )
        }
      />
    </div>
  );
}
