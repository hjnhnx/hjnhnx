"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { backupNow } from "@/app/actions/admin";

const show = (stamp: string) => `${stamp.slice(11)} ${stamp.slice(8, 10)}/${stamp.slice(5, 7)}`;

/** Admin: when the database was last backed up, and "Sao lưu ngay". */
export default function BackupStatus({ last }: { last: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs text-dim">
      <span className="min-w-0 flex-1 truncate">
        💾{" "}
        {msg ? (
          <span className={msg.ok ? "text-emerald-300" : "text-danger"}>{msg.text}</span>
        ) : last ? (
          `Sao lưu gần nhất: ${show(last)}`
        ) : (
          "Chưa có bản sao lưu nào"
        )}
      </span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await backupNow();
            setMsg("error" in r ? { ok: false, text: r.error } : { ok: true, text: `Đã sao lưu lúc ${show(r.stamp)}` });
            router.refresh();
          })
        }
        className="shrink-0 rounded-full px-2.5 py-1 font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10 disabled:opacity-50"
      >
        {pending ? "Đang sao lưu…" : "Sao lưu ngay"}
      </button>
    </div>
  );
}
