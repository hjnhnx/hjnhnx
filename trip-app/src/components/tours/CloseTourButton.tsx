"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { closeTour } from "@/app/actions/tours";
import PasswordConfirmSheet from "@/components/members/PasswordConfirmSheet";
import { Button } from "@/components/ui";

/** Admin only: close the tour for good (asks for the admin's password). */
export default function CloseTourButton({ tourId, name }: { tourId: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <>
      <Button variant="secondary" className="w-full !text-gold" onClick={() => setOpen(true)}>
        🏁 Xác nhận đã kết thúc
      </Button>
      <PasswordConfirmSheet
        open={open}
        title="Xác nhận tour đã kết thúc?"
        message={
          <div className="space-y-2 text-left text-sm">
            <p>
              Sau khi xác nhận <b className="text-ink">{name}</b>:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Không thể sửa thông tin tour, người tham gia và chi phí nữa.</li>
              <li>Vẫn có thể đăng thêm khoảnh khắc.</li>
              <li>Tổng kết chi phí được chốt và đánh dấu Done.</li>
            </ul>
            <p className="font-semibold text-danger">Đã xác nhận thì không thể hoàn tác.</p>
          </div>
        }
        confirmLabel="Xác nhận đã kết thúc"
        danger
        pending={pending}
        error={error}
        onCancel={() => {
          setOpen(false);
          setError(null);
        }}
        onConfirm={(password) =>
          start(async () => {
            const r = await closeTour(tourId, password);
            if ("error" in r) return setError(r.error);
            setOpen(false);
            router.refresh();
          })
        }
      />
    </>
  );
}
