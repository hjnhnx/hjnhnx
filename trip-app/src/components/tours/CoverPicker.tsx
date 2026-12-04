"use client";

import { useEffect, useRef, useState } from "react";
import { cldUrl } from "@/lib/cld-url";
import { discardUpload, uploadImage } from "@/lib/upload-client";

type Cover = { url: string; publicId: string };

/**
 * Wide image field (tour cover, expense receipt). Tap to pick a photo (compressed +
 * uploaded), or remove it. Posts `${name}Url` / `${name}PublicId` as hidden inputs.
 */
export default function CoverPicker({
  defaultValue,
  onUploadingChange,
  kind = "cover",
  name = "cover",
  label = "Ảnh bìa/Poster",
  required = true,
  hint = "Bắt buộc · hiển thị đầy đủ trong trang tour",
}: {
  defaultValue?: Cover | null;
  onUploadingChange?: (uploading: boolean) => void;
  kind?: "cover" | "receipt";
  name?: string;
  label?: string;
  required?: boolean;
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [cover, setCover] = useState<Cover | null>(defaultValue?.url ? defaultValue : null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Upload made in this form and not saved yet: deleted if replaced, removed or abandoned.
  const unsaved = useRef<string | null>(null);

  useEffect(() => {
    const flush = () => {
      if (unsaved.current) discardUpload(unsaved.current);
      unsaved.current = null;
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  function dropUnsaved() {
    if (unsaved.current) discardUpload(unsaved.current);
    unsaved.current = null;
  }

  async function handleFile(file: File) {
    setError(null);
    setPreview(URL.createObjectURL(file));
    setProgress(0);
    onUploadingChange?.(true);
    try {
      const img = await uploadImage(file, kind, setProgress);
      dropUnsaved();
      unsaved.current = img.publicId;
      setCover({ url: img.url, publicId: img.publicId });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload thất bại");
      setPreview(null);
    } finally {
      setProgress(null);
      onUploadingChange?.(false);
    }
  }

  const src = preview ?? cldUrl(cover?.url, "c_fill,g_auto,w_900,h_506");

  return (
    <div>
      <input type="hidden" name={`${name}Url`} value={cover?.url ?? ""} />
      <input type="hidden" name={`${name}PublicId`} value={cover?.publicId ?? ""} />
      <span className="mb-1 block text-sm font-medium text-ink/85">
        {label} {required && <span className="text-danger">*</span>}
      </span>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={progress !== null}
        className="relative block aspect-video w-full overflow-hidden rounded-2xl bg-raised ring-1 ring-line transition active:scale-[0.99]"
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-1 text-dim">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={1.6}>
              <path d="M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15.5 8.5h.01" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Chạm để chọn {label.toLowerCase()}
          </span>
        )}
        {progress !== null && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-semibold text-white">
            {progress}%
          </span>
        )}
        {src && progress === null && (
          <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Đổi ảnh</span>
        )}
      </button>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className="text-dim">{hint}</span>
        {cover && progress === null && (
          <button
            type="button"
            className="font-semibold text-danger"
            onClick={() => {
              dropUnsaved();
              setCover(null);
              setPreview(null);
            }}
          >
            Bỏ ảnh
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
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
