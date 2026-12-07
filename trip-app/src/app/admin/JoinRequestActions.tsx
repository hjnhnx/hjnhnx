"use client";

import { useState, useTransition } from "react";
import { reviewJoin } from "@/app/actions/join";
import Sheet from "@/components/Sheet";
import { Button } from "@/components/ui";

/** Admin: approve (adds to the tour) or reject a "Xin tham gia" request. */
export default function JoinRequestActions({ id, name, tourName }: { id: string; name: string; tourName: string }) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const run = (approve: boolean) =>
    start(async () => {
      const r = await reviewJoin(id, approve, reason);
      if ("error" in r) return setError(r.error);
      setRejecting(false);
    });

  return (
    <div className="mt-3 space-y-2">
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1 py-2.5" disabled={pending} onClick={() => setRejecting(true)}>
          Từ chối
        </Button>
        <Button className="flex-1 py-2.5" disabled={pending} onClick={() => run(true)}>
          {pending && !rejecting ? "…" : "Duyệt"}
        </Button>
      </div>
      {error && !rejecting && <p className="text-sm text-danger">{error}</p>}
      <Sheet open={rejecting} onClose={() => setRejecting(false)} title="Từ chối yêu cầu" locked={pending}>
        <p className="mt-1 text-center text-sm text-dim">
          {name} · {tourName}
        </p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={200}
          rows={3}
          placeholder="Lý do (không bắt buộc), VD: tour đã đủ người"
          className="mt-4 block w-full rounded-xl border border-line bg-bg px-3.5 py-3 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        <div className="mt-4 space-y-2">
          <Button variant="danger" className="w-full" disabled={pending} onClick={() => run(false)}>
            {pending ? "Đang xử lý…" : "Từ chối"}
          </Button>
          <Button variant="secondary" className="w-full" disabled={pending} onClick={() => setRejecting(false)}>
            Huỷ
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
