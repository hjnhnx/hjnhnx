"use client";

import { useCallback, useState } from "react";
import PhotoViewer from "@/components/PhotoViewer";
import { cldUrl } from "@/lib/cld-url";

/** Tour detail cover: the whole photo (no crop), tap to view it full screen. */
export default function CoverFull({ url, alt }: { url: string; alt: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Xem ảnh bìa" className="block w-full bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cldUrl(url, "c_limit,w_1200,h_1600")} alt={alt} className="mx-auto block h-auto max-h-[75dvh] w-full object-contain" />
      </button>
      {open && <PhotoViewer src={cldUrl(url, "c_limit,w_2048,h_2048")!} alt={alt} label="Ảnh bìa" onClose={close} />}
    </>
  );
}
