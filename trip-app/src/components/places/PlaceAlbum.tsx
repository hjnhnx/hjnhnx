"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, useTransition } from "react";
import { addAlbumPhotos, deleteAlbumPhoto } from "@/app/actions/album";
import GalleryViewer from "@/components/moments/GalleryViewer";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { cldUrl } from "@/lib/cld-url";
import { discardUpload, uploadImage, type UploadedImage } from "@/lib/upload-client";

type Photo = { id: string; url: string; by: string; canDelete: boolean };
type Item = { key: string; preview: string; progress: number; img?: UploadedImage; error?: string };

const PARALLEL = 3;

/** Album grid: tap to view full screen; add photos (saved at once, no review); delete your own. */
export default function PlaceAlbum({
  placeId,
  canUpload,
  room,
  photos,
}: {
  placeId: string;
  canUpload: boolean;
  room: number; // photos the album can still take
  photos: Photo[];
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const [items, setItems] = useState<Item[]>([]);
  const [viewing, setViewing] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<Photo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const closeViewer = useCallback(() => setViewing(null), []); // stable: the viewer re-runs its effect on change

  const patch = (key: string, p: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));
  const busy = items.length > 0 || pending;

  async function addFiles(files: File[]) {
    setError(null);
    const picked = files.slice(0, Math.max(room, 0));
    setNotice(files.length > picked.length ? `Album còn chỗ cho ${room} ảnh, đã bỏ bớt ${files.length - picked.length} ảnh.` : null);
    if (picked.length === 0) return;
    const fresh = picked.map((f) => ({ key: `up-${++seq.current}`, preview: URL.createObjectURL(f), progress: 0 }));
    setItems(fresh);
    const done: UploadedImage[] = [];
    let next = 0;
    const worker = async () => {
      while (next < picked.length) {
        const i = next++;
        const key = fresh[i].key;
        try {
          const img = await uploadImage(picked[i], "place", (p) => patch(key, { progress: p }));
          done.push(img);
          patch(key, { img, progress: 100 });
        } catch (e) {
          patch(key, { error: e instanceof Error ? e.message : "Upload thất bại" });
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, picked.length) }, worker));
    const failed = picked.length - done.length;
    if (done.length === 0) {
      setItems([]);
      return setError("Không tải được ảnh nào lên, thử lại nhé.");
    }
    start(async () => {
      const r = await addAlbumPhotos(placeId, done);
      if ("error" in r) {
        done.forEach((img) => discardUpload(img.publicId));
        setError(r.error);
      } else if (failed > 0) {
        setError(`${failed} ảnh tải lên lỗi, các ảnh còn lại đã vào album.`);
      }
      setItems([]);
      fresh.forEach((f) => URL.revokeObjectURL(f.preview));
      router.refresh();
    });
  }

  const remove = (p: Photo) =>
    start(async () => {
      const r = await deleteAlbumPhoto(p.id);
      if ("error" in r) setError(r.error);
      setDeleting(null);
      router.refresh();
    });

  return (
    <div className="space-y-3">
      {canUpload && (
        <>
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              addFiles(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <Button className="w-full" disabled={busy || room <= 0} onClick={() => input.current?.click()}>
            {room <= 0 ? "Album đã đủ ảnh" : busy ? "Đang tải ảnh lên…" : "📷 Thêm ảnh"}
          </Button>
        </>
      )}
      {notice && <Alert kind="info">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {photos.length + items.length === 0 ? (
        <div className="space-y-2 py-12 text-center">
          <div className="text-4xl">📷</div>
          <p className="text-dim">Album chưa có ảnh nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {items.map((it) => (
            <div key={it.key} className="relative aspect-square overflow-hidden rounded-lg bg-raised">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.preview} alt="" className="h-full w-full object-cover opacity-60" />
              <span
                className={`absolute inset-0 flex items-center justify-center text-sm font-semibold text-white ${it.error ? "bg-danger/70" : "bg-black/40"}`}
              >
                {it.error ? "Lỗi" : it.img ? "✓" : `${it.progress}%`}
              </span>
            </div>
          ))}
          {photos.map((p, i) => (
            <div key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-raised">
              <button type="button" onClick={() => setViewing(i)} className="block h-full w-full" aria-label={`Xem ảnh ${i + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cldUrl(p.url, "c_fill,g_auto,w_300,h_300")} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
              {p.canDelete && (
                <button
                  type="button"
                  aria-label="Xoá ảnh"
                  onClick={() => setDeleting(p)}
                  className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {viewing !== null && <GalleryViewer urls={photos.map((p) => p.url)} start={viewing} onClose={closeViewer} />}

      <Sheet open={!!deleting} onClose={() => setDeleting(null)} title="Xoá ảnh này?" locked={pending}>
        {deleting && (
          <div className="space-y-4 pt-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cldUrl(deleting.url, "c_limit,w_600,h_600")} alt="" className="mx-auto max-h-56 rounded-xl" />
            {deleting.by && <p className="text-center text-sm text-dim">Đăng bởi {deleting.by}. Xoá rồi không khôi phục được.</p>}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" disabled={pending} onClick={() => setDeleting(null)}>
                Thôi
              </Button>
              <Button variant="danger" disabled={pending} onClick={() => remove(deleting)}>
                {pending ? "Đang xoá…" : "Xoá"}
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
