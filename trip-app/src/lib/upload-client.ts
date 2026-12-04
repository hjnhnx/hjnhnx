"use client";

import type { UploadKind } from "@/lib/cloudinary";

/**
 * Ask the server to delete an upload that was never saved. The server refuses
 * if any row references it, so calling this after a successful save is harmless.
 * sendBeacon survives page unload/navigation, unlike fetch.
 */
export function discardUpload(publicId: string) {
  const body = JSON.stringify({ publicId });
  if (!navigator.sendBeacon?.("/api/upload/discard", body)) {
    fetch("/api/upload/discard", { method: "POST", body, keepalive: true }).catch(() => {});
  }
}

export type UploadedImage = { url: string; publicId: string; w: number; h: number };

/** Shrink a photo on the phone before upload: long side ≤ maxSide, JPEG. */
export async function compressImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Không nén được ảnh"))), "image/jpeg", quality),
  );
}

export async function uploadImage(
  file: File,
  kind: UploadKind,
  onProgress?: (percent: number) => void,
): Promise<UploadedImage> {
  const signRes = await fetch("/api/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
  });
  if (!signRes.ok) throw new Error("Không lấy được chữ ký upload");
  const { cloudName, signature, ...fields } = await signRes.json();

  if (file.size > 20 * 1024 * 1024) throw new Error("Ảnh quá lớn (tối đa 20MB)");
  // The browser may not decode some formats (e.g. HEIC on desktop Chrome);
  // Cloudinary can, so fall back to sending the original file.
  const blob = await compressImage(file, kind === "avatar" ? 1024 : 2048).catch(() => file);
  const form = new FormData();
  form.append("file", blob, blob === file ? file.name : "image.jpg");
  form.append("api_key", fields.apiKey);
  form.append("signature", signature);
  for (const k of ["allowed_formats", "folder", "timestamp", "transformation"]) {
    form.append(k, String(fields[k]));
  }

  // XHR instead of fetch so we can report upload progress.
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const data = JSON.parse(xhr.responseText || "{}");
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ url: data.secure_url, publicId: data.public_id, w: data.width, h: data.height });
      } else {
        reject(new Error(data.error?.message ?? "Upload thất bại"));
      }
    };
    xhr.onerror = () => reject(new Error("Lỗi mạng khi upload"));
    xhr.send(form);
  });
}
