"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteExpense, saveExpense } from "@/app/actions/expenses";
import Avatar from "@/components/Avatar";
import ConfirmSheet from "@/components/ConfirmSheet";
import { useFormAction } from "@/components/forms/useFormAction";
import CoverPicker from "@/components/tours/CoverPicker";
import { Alert, Button, Field } from "@/components/ui";
import { formatVND, groupDigits, todayVN } from "@/lib/format";
import { perPerson } from "@/lib/settle";

export type ExpensePerson = { id: string; name: string; avatarUrl: string; guest: boolean };
export type ExpenseDefaults = {
  id: string;
  title: string;
  amount: number;
  date: string;
  paidBy: string;
  participants: string[]; // [] = everyone
  receiptUrl: string;
  receiptPublicId: string;
};

export default function ExpenseForm({
  tourId,
  people,
  defaults,
  isAdmin,
  status,
  rejectReason = "",
  back = "",
}: {
  tourId: string;
  people: ExpensePerson[];
  defaults: ExpenseDefaults;
  isAdmin: boolean;
  status?: string; // of the expense being edited
  rejectReason?: string;
  back?: string; // "pending": opened from the Chờ duyệt tab, return there
}) {
  const router = useRouter();
  const { state, pending, onSubmit } = useFormAction(saveExpense);
  const [uploading, setUploading] = useState(false);
  const [amount, setAmount] = useState(defaults.amount ? groupDigits(String(defaults.amount)) : "");
  const [custom, setCustom] = useState(defaults.participants.length > 0);
  const [chosen, setChosen] = useState<Set<string>>(
    () => new Set(defaults.participants.length ? defaults.participants : people.map((p) => p.id)),
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const editing = !!defaults.id;

  const value = Number(amount.replace(/\D/g, "")) || 0;
  const count = custom ? chosen.size : people.length;
  const perHead = perPerson(value, count);

  const toggle = (id: string) =>
    setChosen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4 p-4">
        <input type="hidden" name="tourId" value={tourId} />
        {editing && <input type="hidden" name="id" value={defaults.id} />}
        {back && <input type="hidden" name="back" value={back} />}
        <input type="hidden" name="split" value={custom ? "custom" : "all"} />
        <input type="hidden" name="participants" value={JSON.stringify([...chosen])} />

        {editing && status === "rejected" && (
          <Alert>
            Admin đã từ chối khoản chi này
            {rejectReason ? (
              <>
                : <b>{rejectReason}</b>
              </>
            ) : (
              "."
            )}{" "}
            Sửa rồi lưu để gửi lại, hoặc xoá nếu không cần nữa.
          </Alert>
        )}
        {!isAdmin && (
          <Alert kind="info">
            {editing && status === "rejected"
              ? "Sau khi sửa, khoản chi sẽ được gửi lại để admin duyệt."
              : "Khoản chi bạn thêm sẽ chờ admin duyệt rồi mới được tính vào tổng kết."}
          </Alert>
        )}

        <Field
          label="Nội dung"
          name="title"
          required
          maxLength={100}
          defaultValue={defaults.title}
          placeholder="VD: Xăng xe, tiền phòng, ăn tối…"
        />

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-ink/85">
            Số tiền <span className="text-danger">*</span>
          </span>
          <span className="relative block">
            <input
              name="amount"
              inputMode="numeric"
              required
              value={amount}
              onChange={(e) => setAmount(groupDigits(e.target.value))}
              placeholder="0"
              className="block w-full rounded-xl border border-line bg-surface py-3 pl-3.5 pr-10 text-lg font-semibold tabular-nums outline-none transition focus:border-ember focus:ring-2 focus:ring-ember/25"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-dim">đ</span>
          </span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Ngày chi" name="date" type="date" required defaultValue={defaults.date || todayVN()} />
          <label className="block min-w-0">
            <span className="mb-1 block text-sm font-medium text-ink/85">
              Người trả <span className="text-danger">*</span>
            </span>
            <select
              name="paidBy"
              required
              defaultValue={defaults.paidBy}
              className="block h-[3.125rem] w-full min-w-0 rounded-xl border border-line bg-surface px-3 text-base outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
            >
              <option value="" disabled>
                Chọn người
              </option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.guest ? " (khách)" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <span className="mb-1 block text-sm font-medium text-ink/85">Chia cho</span>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1 ring-1 ring-line">
            {[
              { on: false, label: `Tất cả (${people.length})` },
              { on: true, label: "Chọn người" },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                onClick={() => setCustom(o.on)}
                className={`rounded-lg py-2 text-sm font-semibold transition ${custom === o.on ? "bg-ember text-white" : "text-dim"}`}
              >
                {o.label}
              </button>
            ))}
          </div>
          {custom && (
            <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
              {people.map((p) => {
                const on = chosen.has(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => toggle(p.id)}
                      aria-pressed={on}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-raised"
                    >
                      <Avatar url={p.avatarUrl} size={32} />
                      <span className="min-w-0 flex-1 truncate">
                        {p.name}
                        {p.guest && <span className="ml-1 text-xs text-faint">khách</span>}
                      </span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                          on ? "border-ember bg-ember text-white" : "border-line"
                        }`}
                      >
                        {on && "✓"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-1.5 text-sm text-dim">
            {count === 0 ? (
              <span className="text-danger">Chọn ít nhất 1 người</span>
            ) : value ? (
              <>
                {count} người · khoảng <b className="text-gold">{formatVND(perHead)}</b>/người
              </>
            ) : (
              `${count} người cùng chịu`
            )}
          </p>
        </div>

        <CoverPicker
          kind="receipt"
          name="receipt"
          label="Ảnh hoá đơn"
          required={false}
          hint="Không bắt buộc"
          defaultValue={defaults.receiptUrl ? { url: defaults.receiptUrl, publicId: defaults.receiptPublicId } : null}
          onUploadingChange={setUploading}
        />

        {state.error && <Alert>{state.error}</Alert>}
        <Button type="submit" className="w-full" disabled={pending || uploading || deleting || count === 0}>
          {uploading ? "Đang tải ảnh…" : pending ? "Đang lưu…" : editing ? "Lưu thay đổi" : isAdmin ? "Thêm khoản chi" : "Gửi duyệt"}
        </Button>
        {editing && (
          <Button type="button" variant="ghost" className="w-full !text-danger" onClick={() => setConfirmDelete(true)}>
            Xoá khoản chi
          </Button>
        )}
        {deleteError && <Alert>{deleteError}</Alert>}
      </form>

      <ConfirmSheet
        open={confirmDelete}
        title="Xoá khoản chi?"
        message={
          <>
            <b className="text-ink">{defaults.title}</b> sẽ bị xoá khỏi tour.
          </>
        }
        confirmLabel="Xoá"
        danger
        pending={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() =>
          startDelete(async () => {
            const r = await deleteExpense(defaults.id);
            if ("error" in r) {
              setDeleteError(r.error);
              setConfirmDelete(false);
            } else {
              router.replace(back === "pending" ? "/pending" : `/tours/${tourId}?tab=costs`);
              router.refresh();
            }
          })
        }
      />
    </>
  );
}
