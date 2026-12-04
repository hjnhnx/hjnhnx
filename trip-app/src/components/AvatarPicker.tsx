"use client";

import { useEffect, useRef, useState } from "react";
import { discardUpload as discard, uploadImage, type UploadedImage } from "@/lib/upload-client";
import { cldUrl, DEFAULT_AVATAR } from "@/lib/cld-url";

type Props = {
  value?: { url: string; publicId: string } | null;
  onChange: (img: UploadedImage) => void;
  onUploadingChange?: (uploading: boolean) => void;
  size?: number;
};

/** Round avatar; tap to pick a photo, which is compressed and uploaded to Cloudinary. */
export default function AvatarPicker({ value, onChange, onUploadingChange, size = 112 }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The upload made in this form that is not saved yet (null = showing the saved avatar).
  const unsaved = useRef<string | null>(null);

  // Leaving the form (navigation or closing the tab): drop the unsaved upload.
  useEffect(() => {
    const flush = () => {
      if (unsaved.current) discard(unsaved.current);
      unsaved.current = null;
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  async function handleFile(file: File) {
    setError(null);
    setPreview(URL.createObjectURL(file));
    setProgress(0);
    onUploadingChange?.(true);
    try {
      const img = await uploadImage(file, "avatar", setProgress);
      // Picked another photo before saving: the previous unsaved one is garbage.
      if (unsaved.current) discard(unsaved.current);
      unsaved.current = img.publicId;
      onChange(img);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload thất bại");
      setPreview(null);
    } finally {
      setProgress(null);
      onUploadingChange?.(false);
    }
  }

  const src = preview ?? cldUrl(value?.url, `c_fill,g_center,w_${size * 2},h_${size * 2}`) ?? DEFAULT_AVATAR;

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={progress !== null}
        className="relative overflow-hidden rounded-full ring-2 ring-line active:scale-95 transition"
        style={{ width: size, height: size }}
        aria-label="Chọn ảnh đại diện"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-full w-full object-cover" />
        {progress !== null && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
            {progress}%
          </span>
        )}
        <span className="absolute bottom-0 inset-x-0 bg-black/45 py-1 text-[11px] text-white">
          Đổi ảnh
        </span>
      </button>
      {error && <p className="text-sm text-danger">{error}</p>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
