"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { deleteExpense, reviewExpense } from "@/app/actions/expenses";
import ConfirmSheet from "@/components/ConfirmSheet";
import PhotoViewer from "@/components/PhotoViewer";
import Sheet from "@/components/Sheet";
import { Button } from "@/components/ui";
import { cldUrl } from "@/lib/cld-url";
import { formatVND } from "@/lib/format";

export type ExpenseView = {
  id: string;
  tourId: string;
  title: string;
  amount: number;
  date: string;
  status: string;
  rejectReason: string;
  payerName: string;
  splitLabel: string;
  creatorName: string;
  receiptUrl: string;
  canEdit: boolean;
  canReview: boolean;
  canDelete: boolean;
  tourName?: string; // shown in the admin review list
};

export default function ExpenseItem({ e, back }: { e: ExpenseView; back?: "pending" }) {
  const router = useRouter();
  const [viewing, setViewing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const closeViewer = useCallback(() => setViewing(false), []);

  const review = (approve: boolean) =>
    start(async () => {
      const r = await reviewExpense(e.id, approve, reason);
      if ("error" in r) return setError(r.error);
      setRejecting(false);
      // Approved the last one waiting: jump to the tour's costs tab.
      // In the admin queue (tourName shown) that means the whole queue; in a tour, that tour.
      const left = e.tourName !== undefined ? r.pendingAll : r.pendingInTour;
      if (approve && left === 0) router.push(`/tours/${e.tourId}?tab=costs`);
    });

  return (
    <li className="rounded-2xl bg-surface p-3.5 ring-1 ring-line">
      {e.tourName && (
        <Link href={`/tours/${e.tourId}?tab=costs`} className="mb-1 block truncate text-xs font-semibold text-gold">
          {e.tourName} ›
        </Link>
      )}
      <div className="flex gap-3">
        {e.receiptUrl && (
          <button type="button" onClick={() => setViewing(true)} aria-label="Xem hoá đơn" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cldUrl(e.receiptUrl, "c_fill,w_112,h_112")} alt="" className="h-14 w-14 rounded-xl object-cover ring-1 ring-line" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 font-semibold leading-snug">{e.title}</p>
            <p className="shrink-0 font-bold tabular-nums text-gold">{formatVND(e.amount)}</p>
          </div>
          <p className="mt-0.5 text-sm text-dim">
            <b className="font-medium text-ink/85">{e.payerName}</b> trả · {e.splitLabel}
          </p>
          <p className="text-xs text-faint">
            {e.date.slice(8, 10)}/{e.date.slice(5, 7)} · Thêm bởi {e.creatorName}
          </p>
          {e.status === "pending" && (
            <span className="mt-1.5 inline-block rounded-full bg-gold/15 px-2 py-0.5 text-xs font-semibold text-gold">Chờ duyệt</span>
          )}
          {e.status === "rejected" && (
            <p className="mt-1.5 text-xs text-danger">
              <b>Bị từ chối</b>
              {e.rejectReason ? `: ${e.rejectReason}` : ""}
            </p>
          )}
        </div>
      </div>

      {(e.canReview || e.canEdit || e.canDelete) && (
        <div className="mt-3 flex gap-2">
          {e.canEdit && (
            <Link
              href={`/tours/${e.tourId}/expenses/${e.id}/edit${back ? `?back=${back}` : ""}`}
              className="flex flex-1 items-center justify-center rounded-xl py-2 text-sm font-semibold text-ink ring-1 ring-line active:bg-raised"
            >
              Sửa
            </Link>
          )}
          {e.canDelete && (
            <Button variant="secondary" className="flex-1 py-2 text-sm !text-danger" disabled={pending} onClick={() => setDeleting(true)}>
              Xoá
            </Button>
          )}
          {e.canReview && (
            <>
              <Button variant="ghost" className="px-3 py-2 text-sm !text-danger" disabled={pending} onClick={() => setDeleting(true)}>
                Xoá
              </Button>
              <Button variant="secondary" className="flex-1 py-2 text-sm" disabled={pending} onClick={() => setRejecting(true)}>
                Từ chối vì…
              </Button>
              <Button className="flex-1 py-2 text-sm" disabled={pending} onClick={() => review(true)}>
                {pending && !rejecting && !deleting ? "…" : "Duyệt"}
              </Button>
            </>
          )}
        </div>
      )}
      <ConfirmSheet
        open={deleting}
        title="Xoá khoản chi?"
        message={
          <>
            <b className="text-ink">{e.title}</b> · {formatVND(e.amount)} sẽ bị xoá hẳn
            {e.creatorName === "bạn" ? "." : ", người tạo không gửi lại được."}
          </>
        }
        confirmLabel="Xoá"
        danger
        pending={pending}
        onCancel={() => setDeleting(false)}
        onConfirm={() =>
          start(async () => {
            const r = await deleteExpense(e.id);
            if ("error" in r) setError(r.error);
            setDeleting(false);
          })
        }
      />
      {error && !rejecting && <p className="mt-2 text-sm text-danger">{error}</p>}

      {viewing && <PhotoViewer src={cldUrl(e.receiptUrl, "c_limit,w_2048,h_2048")!} label="Hoá đơn" onClose={closeViewer} />}

      <Sheet open={rejecting} onClose={() => setRejecting(false)} title="Từ chối vì…" locked={pending}>
        <p className="mt-1 text-center text-sm text-dim">
          {e.title} · {formatVND(e.amount)}
        </p>
        <textarea
          value={reason}
          onChange={(ev) => setReason(ev.target.value)}
          maxLength={200}
          rows={3}
          placeholder="Lý do từ chối, VD: trùng với khoản đã có"
          className="mt-4 block w-full rounded-xl border border-line bg-bg px-3.5 py-3 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        <div className="mt-4 space-y-2">
          <Button variant="danger" className="w-full" disabled={pending || !reason.trim()} onClick={() => review(false)}>
            {pending ? "Đang xử lý…" : "Từ chối"}
          </Button>
          <Button variant="secondary" className="w-full" disabled={pending} onClick={() => setRejecting(false)}>
            Huỷ
          </Button>
        </div>
      </Sheet>
    </li>
  );
}
