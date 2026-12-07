"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { cancelJoin, requestJoin } from "@/app/actions/join";
import Sheet from "@/components/Sheet";
import { Alert, Button, Field } from "@/components/ui";
import type { JoinState } from "@/lib/join-view";

/** "Xin tham gia" an upcoming tour; visitors (not logged in) give their name and phone. */
export default function JoinTourButton({
  tourId,
  tourName,
  state,
  loggedIn,
}: {
  tourId: string;
  tourName: string;
  state: JoinState;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const ask = (visitor?: { name: string; phone: string }) =>
    start(async () => {
      const r = await requestJoin(tourId, visitor);
      if ("error" in r) return setError(r.error);
      setError(null);
      setSent(true);
      router.refresh();
    });

  const submitVisitor = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    ask({ name: String(f.get("name") ?? ""), phone: String(f.get("phone") ?? "") });
  };

  if (state.kind === "pending") {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-gold/10 px-3.5 py-2.5 text-sm ring-1 ring-gold/30">
        <span className="flex-1 font-semibold text-gold">⏳ Đã xin tham gia · chờ admin duyệt</span>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await cancelJoin(state.requestId);
              if ("error" in r) return setError(r.error);
              router.refresh();
            })
          }
          className="shrink-0 font-semibold text-dim underline disabled:opacity-50"
        >
          Huỷ
        </button>
        {error && <p className="text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <>
      <Button
        type="button"
        className="w-full"
        disabled={pending}
        onClick={() => (loggedIn ? ask() : setOpen(true))}
      >
        {pending && loggedIn ? "Đang gửi…" : "🙋 Xin tham gia"}
      </Button>
      {loggedIn && error && <p className="mt-1.5 text-sm text-danger">{error}</p>}

      {!loggedIn && (
        <Sheet
          open={open}
          onClose={() => {
            setOpen(false);
            setSent(false);
            setError(null);
          }}
          title="Xin tham gia tour"
          locked={pending}
        >
          {sent ? (
            <div className="space-y-3 py-4 text-center">
              <div className="text-4xl">🎉</div>
              <p className="font-semibold">Đã gửi yêu cầu tham gia {tourName}</p>
              <p className="text-sm text-dim">Admin sẽ duyệt và liên hệ với bạn qua số điện thoại đã nhập.</p>
              <Button variant="secondary" className="w-full" onClick={() => setOpen(false)}>
                Đóng
              </Button>
            </div>
          ) : (
            <form onSubmit={submitVisitor} className="mt-3 space-y-4">
              <p className="text-center text-sm text-dim">
                <b className="text-ink">{tourName}</b>
                <br />
                Để lại tên và số điện thoại, admin sẽ duyệt và liên hệ với bạn.
              </p>
              <Field label="Tên của bạn" name="name" required maxLength={60} autoComplete="name" />
              <Field label="Số điện thoại" name="phone" type="tel" inputMode="tel" required autoComplete="tel" />
              {error && <Alert>{error}</Alert>}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Đang gửi…" : "Gửi yêu cầu"}
              </Button>
              <p className="text-center text-xs text-dim">
                Đã là thành viên?{" "}
                <a href={`/login?next=/tours/${tourId}`} className="font-semibold text-ember">
                  Đăng nhập
                </a>{" "}
                để xin tham gia bằng tài khoản.
              </p>
            </form>
          )}
        </Sheet>
      )}
    </>
  );
}
