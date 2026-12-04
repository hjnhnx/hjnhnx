"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

/** Full-screen black overlay showing one whole photo. Tap anywhere, × or Esc to close. */
export default function PhotoViewer({ src, alt = "", label, onClose }: { src: string; alt?: string; label: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
      onClick={onClose}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="max-h-full max-w-full rounded-2xl object-contain" />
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
