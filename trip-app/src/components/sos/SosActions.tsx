"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { comingToHelp, resolveSos } from "@/app/actions/sos";
import { Alert, Button } from "@/components/ui";

/** "🏍 Tôi đang tới" for the others; "✅ Đã ổn" for the sender or an admin. */
export default function SosActions({
  id,
  canHelp,
  helping,
  canResolve,
}: {
  id: string;
  canHelp: boolean;
  helping: boolean;
  canResolve: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error: string } | { ok: true }>) =>
    start(async () => {
      const r = await fn();
      if ("error" in r) return setError(r.error);
      setError(null);
      router.refresh();
    });
  return (
    <div className="space-y-2">
      {canHelp &&
        (helping ? (
          <p className="rounded-xl bg-emerald-500/10 py-3 text-center font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            🏍 Bạn đã báo là đang tới
          </p>
        ) : (
          <Button className="w-full !py-4 text-lg" disabled={pending} onClick={() => run(() => comingToHelp(id))}>
            🏍 Tôi đang tới
          </Button>
        ))}
      {canResolve && (
        <Button variant="secondary" className="w-full" disabled={pending} onClick={() => run(() => resolveSos(id))}>
          ✅ Đã ổn, kết thúc SOS
        </Button>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
