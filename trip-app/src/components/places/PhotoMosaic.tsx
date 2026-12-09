"use client";

import { useCallback, useState } from "react";
import GalleryViewer from "@/components/moments/GalleryViewer";
import { cldUrl } from "@/lib/cld-url";

/** A grid of square photos; tap one to view them all full screen. */
export default function PhotoMosaic({ urls }: { urls: string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  return (
    <>
      <div className="grid grid-cols-4 gap-1">
        {urls.map((u, i) => (
          <button
            key={u}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={`Xem ảnh ${i + 1}`}
            className="aspect-square overflow-hidden rounded-md bg-raised"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cldUrl(u, "c_fill,g_auto,w_240,h_240")}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition active:opacity-80"
            />
          </button>
        ))}
      </div>
      {open !== null && <GalleryViewer urls={urls} start={open} onClose={close} />}
    </>
  );
}
