"use client";

import { useEffect, useRef, useState } from "react";
import { editMoment, postMoment } from "@/app/actions/moments";
import { useFormAction } from "@/components/forms/useFormAction";
import { Alert, Button } from "@/components/ui";
import { cldUrl } from "@/lib/cld-url";
import { MAX_MOMENT_IMAGES } from "@/lib/moment-limits";
import { discardUpload, uploadImage, type UploadedImage } from "@/lib/upload-client";
import { focusOnDesktop } from "@/lib/focus";

type Item = { key: string; preview: string; progress: number; img?: UploadedImage; error?: string; saved?: boolean };

const PARALLEL = 3; // uploads at once: fast on 4G without choking the phone

/** New post (tourId) or edit of an existing one (edit: its id, text and saved photos). */
export default function MomentComposer({
  tourId,
  edit,
}: {
  tourId: string;
  edit?: { id: string; content: string; images: UploadedImage[] };
}) {
  const { state, pending, onSubmit } = useFormAction(edit ? editMoment : postMoment);
  const input = useRef<HTMLInputElement>(null);
  // Saved photos of the post being edited: removing one here only drops it from the list;
  // the server deletes it from Cloudinary once the edit is saved.
  const [items, setItems] = useState<Item[]>(() =>
    (edit?.images ?? []).map((img, i) => ({ key: `saved-${i}`, preview: "", progress: 100, img, saved: true })),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const uploaded = useRef(new Set<string>()); // publicIds uploaded in this form
  const seq = useRef(0);

  // Leaving without posting: drop every upload. After posting, the server refuses (in use).
  useEffect(() => {
    const ids = uploaded.current;
    const flush = () => {
      ids.forEach(discardUpload);
      ids.clear();
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const patch = (key: string, p: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));

  async function addFiles(files: File[]) {
    const room = MAX_MOMENT_IMAGES - items.length;
    const picked = files.slice(0, Math.max(room, 0));
    setNotice(
      files.length > picked.length
        ? `Mỗi bài tối đa ${MAX_MOMENT_IMAGES} ảnh, đã bỏ bớt ${files.length - picked.length} ảnh.`
        : null,
    );
    // Local keys only; crypto.randomUUID() is missing on plain http (e.g. testing via LAN IP).
    const fresh = picked.map((f) => ({ key: `img-${++seq.current}`, preview: URL.createObjectURL(f), progress: 0 }));
    setItems((list) => [...list, ...fresh]);
    // Small worker pool so a 15-photo pick doesn't open 15 uploads at once.
    let next = 0;
    const worker = async () => {
      while (next < picked.length) {
        const i = next++;
        const key = fresh[i].key;
        try {
          const img = await uploadImage(picked[i], "moment", (p) => patch(key, { progress: p }));
          uploaded.current.add(img.publicId);
          patch(key, { img, progress: 100 });
        } catch (e) {
          patch(key, { error: e instanceof Error ? e.message : "Upload thất bại" });
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, picked.length) }, worker));
  }

  function remove(item: Item) {
    if (item.img && !item.saved) {
      discardUpload(item.img.publicId);
      uploaded.current.delete(item.img.publicId);
    }
    setItems((list) => list.filter((i) => i.key !== item.key));
  }

  const ready = items.filter((i) => i.img).map((i) => i.img!);
  const uploading = items.some((i) => !i.img && !i.error);
  const failed = items.filter((i) => i.error).length;
  const blocked = uploading || failed > 0 || ready.length === 0;
  const full = items.length >= MAX_MOMENT_IMAGES;

  return (
    <form
      onSubmit={(e) => {
        // Second guard (e.g. a fast double tap): never post while photos are still loading.
        if (blocked) return e.preventDefault();
        onSubmit(e);
      }}
      className="space-y-4 p-4"
    >
      <input type="hidden" name="tourId" value={tourId} />
      {edit && <input type="hidden" name="id" value={edit.id} />}
      <input type="hidden" name="images" value={JSON.stringify(ready)} />
      <textarea
        name="content"
        rows={4}
        maxLength={2000}
        defaultValue={edit?.content}
        ref={edit ? undefined : focusOnDesktop}
        placeholder="Kể chút gì về khoảnh khắc này…"
        className="block w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-base outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
      />

      <div className="grid grid-cols-3 gap-2">
        {items.map((it) => (
          <div key={it.key} className="relative aspect-square overflow-hidden rounded-xl bg-raised ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.img ? cldUrl(it.img.url, "c_fill,w_300,h_300") : it.preview} alt="" className="h-full w-full object-cover" />
            {!it.img && !it.error && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
                {it.progress}%
              </span>
            )}
            {it.error && (
              <span className="absolute inset-0 flex items-center justify-center bg-danger/70 p-1 text-center text-xs font-semibold text-white">
                Lỗi upload
              </span>
            )}
            <button
              type="button"
              aria-label="Bỏ ảnh"
              onClick={() => remove(it)}
              className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
            >
              ×
            </button>
          </div>
        ))}
        {!full && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-dim active:bg-raised"
          >
            <span className="text-3xl leading-none">+</span>
            <span className="text-xs">Thêm ảnh</span>
          </button>
        )}
      </div>
      <p className="text-xs text-dim">
        {items.length}/{MAX_MOMENT_IMAGES} ảnh · ít nhất 1 ảnh
      </p>
      {notice && <p className="text-sm text-gold">{notice}</p>}
      {failed > 0 && (
        <p className="text-sm text-danger">
          {failed} ảnh tải lên bị lỗi. Bấm × để bỏ ảnh đó (có thể chọn lại) rồi mới đăng được.
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) addFiles(files);
        }}
      />

      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" className="w-full" disabled={pending || blocked}>
        {uploading
          ? `Đang tải ảnh… (${ready.length}/${items.length - failed})`
          : pending
            ? edit
              ? "Đang lưu…"
              : "Đang đăng…"
            : edit
              ? "Lưu thay đổi"
              : "Đăng"}
      </Button>
    </form>
  );
}
