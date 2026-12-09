"use client";

import { useCallback, useState } from "react";
import { cldUrl, DEFAULT_AVATAR } from "@/lib/cld-url";
import PhotoViewer from "./PhotoViewer";

/**
 * Round avatar that opens the full (uncropped) photo on tap.
 * Without a photo it is just the default avatar, not tappable.
 */
export default function AvatarZoom({ url, size, alt = "" }: { url?: string; size: number; alt?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const thumb = cldUrl(url, `c_fill,g_center,w_${size * 2},h_${size * 2}`) || DEFAULT_AVATAR;

  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={thumb}
      alt={alt}
      width={size}
      height={size}
      className="rounded-full bg-raised object-cover"
      style={{ width: size, height: size }}
    />
  );

  if (!url) return img;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Xem ảnh đại diện" className="rounded-full transition active:scale-95">
        {img}
      </button>
      {open && <PhotoViewer src={cldUrl(url, "c_limit,w_1600,h_1600")!} alt={alt} label="Ảnh đại diện" onClose={close} />}
    </>
  );
}
