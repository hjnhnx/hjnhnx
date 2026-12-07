"use client";

import { useState, useTransition } from "react";
import { deleteTour } from "@/app/actions/tours";
import PasswordConfirmSheet from "@/components/members/PasswordConfirmSheet";

/** Admin: delete a tour (password required). Used on finished tours, which have no edit page. */
export default function DeleteTourButton({ tourId, name }: { tourId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="w-full py-2 text-sm font-semibold text-danger">
        Xoá tour
      </button>
      <PasswordConfirmSheet
        open={open}
        title="Xoá tour?"
        message={
          <>
            Tour <b className="text-ink">{name}</b> sẽ biến mất khỏi trang chủ cùng các khoảnh khắc và chi phí của nó.{" "}
            <b className="text-danger">Không thể hoàn tác.</b>
          </>
        }
        confirmLabel="Xoá tour"
        danger
        pending={pending}
        error={error}
        onCancel={() => {
          setOpen(false);
          setError(null);
        }}
        onConfirm={(password) =>
          start(async () => {
            const r = await deleteTour(tourId, password);
            if (r?.error) setError(r.error);
          })
        }
      />
    </>
  );
}
