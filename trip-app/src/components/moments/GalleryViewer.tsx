"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cldUrl } from "@/lib/cld-url";

/** Full-screen photos, swipe left/right (scroll-snap). Tap × or press Esc to close. */
export default function GalleryViewer({ urls, start, onClose }: { urls: string[]; start: number; onClose: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);

  useEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth; // open on the tapped photo
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") el?.scrollBy({ left: el.clientWidth, behavior: "smooth" });
      if (e.key === "ArrowLeft") el?.scrollBy({ left: -el.clientWidth, behavior: "smooth" });
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [start, onClose]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Xem ảnh" className="fixed inset-0 z-50 bg-black">
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain [scrollbar-width:none]"
      >
        {urls.map((u, i) => (
          <div key={i} className="flex h-full w-full shrink-0 snap-center items-center justify-center p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cldUrl(u, "c_limit,w_2048,h_2048")}
              alt=""
              loading={Math.abs(i - start) <= 1 ? "eager" : "lazy"}
              className="max-h-full max-w-full object-contain"
            />
          </div>
        ))}
      </div>
      {urls.length > 1 && (
        <span className="absolute left-1/2 top-[calc(1.25rem+env(safe-area-inset-top))] -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-sm text-white">
          {index + 1}/{urls.length}
        </span>
      )}
      <button
        type="button"
        aria-label="Đóng"
        onClick={onClose}
        className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white active:bg-white/20"
      >
        ×
      </button>
    </div>,
    document.body,
  );
}
