"use client";

import { useState, useTransition } from "react";
import { deleteTour, saveTour } from "@/app/actions/tours";
import PasswordConfirmSheet from "@/components/members/PasswordConfirmSheet";
import { useFormAction } from "@/components/forms/useFormAction";
import { Alert, Button, Field, SectionTitle } from "@/components/ui";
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
  /** new guests to add (names only), e.g. the guests of the place a tour is made from */
  newGuests?: { name: string; phone: string }[];
  /** made from a "đã ghé qua" place: link that place instead of making a new one; cover may stay empty (logo) */
  fromPlace?: string;
  /** made from a weekend wish: hide that wish once the tour is saved */
  wishKey?: string;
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
  // Past tours are allowed (logging an old trip). Checked as soon as a date is picked.
  const endError = start && end && end < start ? "Ngày kết thúc không được trước ngày bắt đầu" : null;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const editing = !!defaults?.id;
  // A tour made from a place starts with the logo as cover, and may keep it.
  const coverOptional = editing ? !defaults.coverUrl : !!defaults?.fromPlace;

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4 p-4">
        {editing && <input type="hidden" name="id" value={defaults.id} />}
        {!editing && defaults?.wishKey && <input type="hidden" name="wishKey" value={defaults.wishKey} />}
        {!editing && defaults?.fromPlace && <input type="hidden" name="fromPlace" value={defaults.fromPlace} />}
        <CoverPicker
          defaultValue={defaults?.coverUrl ? { url: defaults.coverUrl, publicId: defaults.coverPublicId } : null}
          onUploadingChange={setUploading}
          {...(coverOptional && { required: false, hint: "Không bắt buộc · để trống sẽ dùng logo Ride or Die" })}
        />
        <Field label="Tên tour" name="name" required maxLength={80} defaultValue={defaults?.name} placeholder="VD: Đà Lạt mùa hoa" />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Bắt đầu"
            name="startDate"
            type="date"
            required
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
            min={start || undefined}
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
        <TourMemberPicker
          people={people}
          pastTours={pastTours}
          defaultIds={defaults?.memberIds ?? []}
          defaultNewGuests={defaults?.newGuests}
        />

        {state.error && <Alert>{state.error}</Alert>}
        <Button type="submit" disabled={pending || uploading || deleting || !!endError} className="w-full">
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
              Tour <b className="text-ink">{defaults.name}</b> sẽ biến mất khỏi trang chủ cùng các khoảnh khắc và chi phí của nó.{" "}
              <b className="text-danger">Không thể hoàn tác.</b>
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
