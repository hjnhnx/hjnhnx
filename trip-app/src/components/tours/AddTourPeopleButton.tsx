"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveTourPeople, tourPickerData } from "@/app/actions/tours";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import TourMemberPicker, { type PastTour, type PickPerson } from "./TourMemberPicker";

/** Admin, home page: add people to a tour without opening its edit form (tours without expenses). */
export default function AddTourPeopleButton({ tourId, tourName, currentIds }: { tourId: string; tourName: string; currentIds: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ people: PickPerson[]; pastTours: PastTour[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const show = () => {
    setError(null);
    setOpen(true);
    // the pick list is loaded on demand, so the home page stays light
    start(async () => {
      try {
        setData(await tourPickerData(tourId));
      } catch {
        setError("Không tải được danh sách, thử lại sau");
      }
    });
  };

  const save = (form: FormData) =>
    start(async () => {
      setError(null);
      const r = await saveTourPeople(tourId, String(form.get("members") ?? ""));
      if ("error" in r) return setError(r.error);
      setOpen(false);
      setData(null);
      router.refresh();
    });

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
      >
        + Thêm người
      </button>
      <Sheet open={open} onClose={() => !pending && setOpen(false)} title={`Người tham gia · ${tourName}`}>
        {data ? (
          <form action={save} className="mt-4 space-y-3">
            <TourMemberPicker people={data.people} pastTours={data.pastTours} defaultIds={currentIds} />
            {error && <Alert>{error}</Alert>}
            <div className="sticky bottom-0 flex gap-2 bg-bg pb-1 pt-2">
              <Button type="button" variant="secondary" disabled={pending} onClick={() => setOpen(false)} className="flex-1">
                Huỷ
              </Button>
              <Button type="submit" disabled={pending} className="flex-1">
                {pending ? "Đang lưu…" : "Lưu"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="py-10 text-center text-sm text-dim">{error ? <Alert>{error}</Alert> : "Đang tải…"}</div>
        )}
      </Sheet>
    </>
  );
}
