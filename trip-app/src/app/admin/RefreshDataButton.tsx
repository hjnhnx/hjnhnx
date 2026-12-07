"use client";

import { useState, useTransition } from "react";
import { refreshSheetData } from "@/app/actions/admin";

/** Re-reads the Google Sheet now (the app caches it for a few minutes). */
export default function RefreshDataButton() {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await refreshSheetData();
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        })
      }
      className="rounded-full px-3 py-1.5 text-sm font-semibold text-dim ring-1 ring-line active:bg-raised disabled:opacity-50"
      title="Đọc lại dữ liệu từ Google Sheet"
    >
      {pending ? "Đang làm mới…" : done ? "✓ Đã làm mới" : "↻ Làm mới dữ liệu"}
    </button>
  );
}
