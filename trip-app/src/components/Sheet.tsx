"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Mobile bottom sheet. Tap the backdrop or press Esc to close (unless `locked`).
 * Rendered into <body> through a portal: an ancestor with backdrop-filter/transform
 * (e.g. the sticky blurred PageHeader) would otherwise become the containing block
 * of `position: fixed` and trap the sheet inside it.
 */
export default function Sheet({
  open,
  onClose,
  title,
  locked,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  locked?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !locked && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // stop the page scrolling behind the sheet
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, locked, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button
        aria-label="Đóng"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => !locked && onClose()}
      />
      <div className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <h2 className="text-center text-lg font-bold">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}
