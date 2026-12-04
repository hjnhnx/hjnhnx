"use client";

import { useState, useTransition } from "react";
import { deleteTour, saveTour } from "@/app/actions/tours";
import Avatar from "@/components/Avatar";
import PasswordConfirmSheet from "@/components/members/PasswordConfirmSheet";
import { useFormAction } from "@/components/forms/useFormAction";
import { Alert, Button, Field, SectionTitle } from "@/components/ui";
import { todayVN } from "@/lib/format";
import CoverPicker from "./CoverPicker";
import TourMemberPicker, { type PastTour, type PickPerson } from "./TourMemberPicker";

export type TourDefaults = {
  id: string;
  name: string;
  tag: string;
  location: string;
  description: string;
  startDate: string;
  endDate: string;
  coverUrl: string;
  coverPublicId: string;
  memberIds: string[];
  closed?: boolean;
};

export default function TourForm({
  defaults,
  people,
  pastTours,
}: {
  defaults?: TourDefaults;
  people: PickPerson[];
  pastTours: PastTour[];
}) {
  const { state, pending, onSubmit } = useFormAction(saveTour);
  const [uploading, setUploading] = useState(false);
  const [start, setStart] = useState(defaults?.startDate ?? "");
  const [end, setEnd] = useState(defaults?.endDate ?? "");
  // No start date in the past. An existing tour that already began keeps its own date selectable.
  const [today] = useState(todayVN);
  const minStart = defaults?.startDate && defaults.startDate < today ? defaults.startDate : today;
  // Checked as soon as a date is picked (iOS ignores `min` in its picker, so it can't be relied on).
  const startError = start && start < today && start !== defaults?.startDate ? "Ngày bắt đầu không được ở quá khứ" : null;
  const endError = start && end && end < start ? "Ngày kết thúc không được trước ngày bắt đầu" : null;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const editing = !!defaults?.id;

  return (
    <>
    <form onSubmit={onSubmit} className="space-y-4 p-4">
      {editing && <input type="hidden" name="id" value={defaults.id} />}
      <CoverPicker
        defaultValue={defaults?.coverUrl ? { url: defaults.coverUrl, publicId: defaults.coverPublicId } : null}
        onUploadingChange={setUploading}
      />
      <Field label="Tên tour" name="name" required maxLength={80} defaultValue={defaults?.name} placeholder="VD: Đà Lạt mùa hoa" />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Bắt đầu"
          name="startDate"
          type="date"
          required
          min={minStart}
          error={startError}
          value={start}
          onChange={(e) => {
            const v = e.target.value;
            setStart(v);
            // Keep the range valid: an end before the new start (or none yet) moves to the start day.
            if (v && (!end || end < v)) setEnd(v);
          }}
        />
        <Field
          label="Kết thúc"
          name="endDate"
          type="date"
          required
          min={start || minStart}
          error={endError}
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
      </div>
      <Field label="Địa điểm" name="location" maxLength={80} defaultValue={defaults?.location} placeholder="VD: Đà Lạt, Lâm Đồng" />
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink/85">Mô tả</span>
        <textarea
          name="description"
          rows={3}
          maxLength={2000}
          defaultValue={defaults?.description}
          placeholder="Lịch trình, ghi chú… Để trống sẽ dùng đoạn giới thiệu mặc định."
          className="block w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-base outline-none transition focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
      </label>
      {editing ? (
        <Field
          label="Tag"
          name="tag"
          defaultValue={defaults.tag}
          maxLength={50}
          autoCapitalize="none"
          autoCorrect="off"
          hint="Dùng để lọc khoảnh khắc. Chữ thường không dấu, số và dấu gạch ngang."
        />
      ) : (
        <p className="text-xs text-dim">Tag của tour (VD #dalat-mua-hoa-2026) được tạo tự động từ tên và năm, có thể sửa sau.</p>
      )}

      <SectionTitle>Người tham gia</SectionTitle>
      {defaults?.closed ? (
        <div className="space-y-2">
          <p className="rounded-xl bg-raised px-3.5 py-2.5 text-sm text-dim ring-1 ring-line">
            🏁 Tour đã kết thúc, không thể thay đổi người tham gia.
          </p>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            {people
              .filter((p) => defaults.memberIds.includes(p.id))
              .map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Avatar url={p.avatarUrl} size={32} />
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  {p.guest && <span className="text-xs text-faint">Khách</span>}
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <TourMemberPicker people={people} pastTours={pastTours} defaultIds={defaults?.memberIds ?? []} />
      )}

      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending || uploading || deleting || !!startError || !!endError} className="w-full">
        {uploading ? "Đang tải ảnh…" : pending ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Tạo tour"}
      </Button>

      {editing && (
        <>
          <Button type="button" variant="ghost" className="w-full !text-danger" onClick={() => setConfirmDelete(true)}>
            Xoá tour
          </Button>
        </>
      )}
    </form>
    {/* Outside <form>: the sheet has its own form, and React submit events bubble through portals. */}
    {editing && (
      <PasswordConfirmSheet
        open={confirmDelete}
        title="Xoá tour?"
        message={
          <>
            Tour <b className="text-ink">{defaults.name}</b> sẽ biến mất khỏi trang chủ cùng các khoảnh khắc và chi phí của
            nó. <b className="text-danger">Không thể hoàn tác.</b>
          </>
        }
        confirmLabel="Xoá tour"
        danger
        pending={deleting}
        error={deleteError}
        onCancel={() => {
          setConfirmDelete(false);
          setDeleteError(null);
        }}
        onConfirm={(password) =>
          startDelete(async () => {
            const r = await deleteTour(defaults.id, password);
            if (r?.error) setDeleteError(r.error);
          })
        }
      />
    )}
    </>
  );
}
