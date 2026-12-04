"use client";

import { useState, useTransition } from "react";
import { approveUser, rejectUser } from "@/app/actions/admin";
import { Button } from "@/components/ui";

export default function PendingUserActions({ userId, name }: { userId: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      const res = await fn();
      setError(res.error ?? null);
    });

  return (
    <div className="mt-3 space-y-2">
      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="flex-1 py-2.5"
          disabled={pending}
          onClick={() => {
            const reason = prompt(`Lý do từ chối ${name}? (có thể để trống)`);
            if (reason !== null) run(() => rejectUser(userId, reason));
          }}
        >
          Từ chối
        </Button>
        <Button className="flex-1 py-2.5" disabled={pending} onClick={() => run(() => approveUser(userId))}>
          {pending ? "…" : "Duyệt"}
        </Button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
