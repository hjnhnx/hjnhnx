"use client";

import { useState, useTransition, type ReactNode } from "react";
import { findSpots } from "@/app/actions/geo";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";

export type PickedSpot = { lat: number; lng: number; label: string };

/**
 * Admin: search OpenStreetMap and pick a spot (a place's map pin, a tour's forecast spot).
 * `onPick` gets the spot, or null to clear; it may return an error to show.
 */
export default function SpotPicker({
  query,
  current,
  title,
  hint,
  onPick,
  className,
  children,
}: {
  query: string; // searched when the sheet opens
  current: string; // the picked spot's name, "" if none
  title: string;
  hint?: string;
  onPick: (spot: PickedSpot | null) => Promise<string | void> | string | void;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(query);
  const [results, setResults] = useState<PickedSpot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const search = (text: string) =>
    start(async () => {
      setError(null);
      try {
        setResults(await findSpots(text));
      } catch {
        setError("Không tìm được, thử lại sau");
      }
    });

  const pick = (spot: PickedSpot | null) =>
    start(async () => {
      const err = await onPick(spot);
      if (err) return setError(err);
      setOpen(false);
    });

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          setOpen(true);
          setQ(query);
          setResults(null);
          if (query.trim()) search(query);
        }}
      >
        {children}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title} locked={pending}>
        <div className="space-y-3">
          {hint && <p className="text-sm text-dim">{hint}</p>}
          <div className="flex gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault(); // inside another form: search, don't submit it
                  if (q.trim()) search(q);
                }
              }}
              placeholder="VD: Tà Xùa, Sơn La"
              className="min-w-0 flex-1 rounded-xl bg-raised px-3 py-2.5 ring-1 ring-line focus:outline-none focus:ring-ember"
            />
            <Button type="button" disabled={pending || !q.trim()} className="!px-4" onClick={() => search(q)}>
              Tìm
            </Button>
          </div>
          {pending && results === null && <p className="text-sm text-dim">Đang tìm…</p>}
          {results && results.length === 0 && (
            <p className="text-sm text-dim">Không thấy nơi nào. Thử tên xã, huyện hoặc tỉnh (VD: &quot;Mèo Vạc, Hà Giang&quot;).</p>
          )}
          {results && results.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line">
              {results.map((r) => (
                <li key={`${r.lat},${r.lng}`} className="flex items-center gap-2 bg-surface px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{r.label}</span>
                    <a
                      href={`https://www.google.com/maps?q=${r.lat},${r.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-sky-300"
                    >
                      xem trên bản đồ ›
                    </a>
                  </span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => pick(r)}
                    className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
                  >
                    Chọn
                  </button>
                </li>
              ))}
            </ul>
          )}
          {current && (
            <button type="button" disabled={pending} onClick={() => pick(null)} className="block w-full py-1 text-center text-sm text-dim">
              Bỏ vị trí đang chọn ({current})
            </button>
          )}
          {error && <Alert>{error}</Alert>}
        </div>
      </Sheet>
    </>
  );
}
