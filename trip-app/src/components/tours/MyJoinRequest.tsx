"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelJoin } from "@/app/actions/join";

/** One of the member's own "Xin tham gia" requests, in the Chờ duyệt tab. */
export default function MyJoinRequest({
  id,
  tourId,
  tourName,
  dates,
  status,
  reason,
}: {
  id: string;
  tourId: string;
  tourName: string;
  dates: string;
  status: "pending" | "rejected";
  reason: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <li className="rounded-2xl bg-surface p-3.5 ring-1 ring-line">
      <Link href={`/tours/${tourId}`} className="block truncate font-semibold">
        {tourName} ›
      </Link>
      <p className="text-xs text-dim">📅 {dates}</p>
      {status === "pending" ? (
        <div className="mt-2 flex items-center gap-2">
          <span className="flex-1 rounded-full text-xs font-semibold text-gold">⏳ Chờ admin xác nhận</span>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await cancelJoin(id);
                if ("error" in r) return setError(r.error);
                router.refresh();
              })
            }
            className="rounded-xl px-3 py-1.5 text-sm font-semibold text-danger ring-1 ring-line active:bg-raised disabled:opacity-50"
          >
            Huỷ yêu cầu
          </button>
        </div>
      ) : (
        <p className="mt-2 text-sm text-danger">
          <b>Không được duyệt</b>
          {reason ? `: ${reason}` : ""}
        </p>
      )}
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </li>
  );
}
