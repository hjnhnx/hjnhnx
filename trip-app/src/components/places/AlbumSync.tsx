"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { syncAlbumFromTour, unsyncAlbum } from "@/app/actions/album";
import PasswordConfirmSheet from "@/components/members/PasswordConfirmSheet";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { MAX_ALBUM_PHOTOS } from "@/lib/album-limits";
import { cldUrl } from "@/lib/cld-url";

export type SyncTour = { id: string; name: string; dates: string; photos: number; thumbs: string[] };

/**
 * Admin: bring a tour's moment photos into this album. The first time, pick the tour and
 * check a preview; after that the album remembers it (`synced`) and one tap syncs again.
 * "Gỡ đồng bộ" (password) undoes a sync into the wrong album.
 */
export default function AlbumSync({
  placeId,
  tours,
  defaultTourId,
  synced,
  syncedCount,
}: {
  placeId: string;
  tours: SyncTour[];
  defaultTourId?: string;
  synced?: { id: string; name: string }; // the tour synced last time
  syncedCount: number; // album photos that came from it
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"pick" | "confirm">("pick");
  const [tourId, setTourId] = useState(tours.some((t) => t.id === defaultTourId) ? defaultTourId! : (tours[0]?.id ?? ""));
  const [result, setResult] = useState<{ kind: "success" | "info" | "error"; text: string } | null>(null);
  const [unsyncing, setUnsyncing] = useState(false);
  const [unsyncError, setUnsyncError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const chosen = tours.find((t) => t.id === tourId);

  const sync = (id: string) =>
    start(async () => {
      const r = await syncAlbumFromTour(placeId, id);
      if ("error" in r) return setResult({ kind: "error", text: r.error });
      const parts = [
        r.added ? `Đã thêm ${r.added} ảnh vào album.` : "Không có ảnh mới để thêm.",
        r.skipped ? `${r.skipped} ảnh đã có sẵn.` : "",
        r.full ? `${r.full} ảnh không thêm được vì album đã đủ ${MAX_ALBUM_PHOTOS} ảnh.` : "",
      ];
      setResult({ kind: r.added ? "success" : "info", text: parts.filter(Boolean).join(" ") });
      setOpen(false);
      router.refresh();
    });

  const unsync = (password: string) =>
    start(async () => {
      const r = await unsyncAlbum(placeId, password);
      if ("error" in r) return setUnsyncError(r.error);
      setUnsyncing(false);
      setUnsyncError(null);
      setResult({ kind: "success", text: `Đã gỡ ${r.removed} ảnh của tour khỏi album. Có thể chọn lại tour để đồng bộ.` });
      router.refresh();
    });

  const pick = () => {
    setResult(null);
    setStep("pick");
    setOpen(true);
  };

  return (
    <>
      {synced ? (
        <div className="space-y-1">
          <Button variant="secondary" className="w-full text-sm" disabled={pending} onClick={() => sync(synced.id)}>
            <span className="truncate">{pending ? "Đang xử lý…" : `🔄 Đồng bộ ảnh từ “${synced.name}”`}</span>
          </Button>
          <button
            type="button"
            disabled={pending}
            onClick={() => (setResult(null), setUnsyncError(null), setUnsyncing(true))}
            className="block w-full py-1 text-center text-xs font-semibold text-danger disabled:opacity-50"
          >
            Đồng bộ nhầm? Gỡ đồng bộ
          </button>
        </div>
      ) : (
        <Button variant="secondary" className="w-full" onClick={pick}>
          🔄 Đồng bộ ảnh từ tour
        </Button>
      )}
      {!open && result && <Alert kind={result.kind}>{result.text}</Alert>}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={step === "pick" ? "Lấy ảnh khoảnh khắc từ tour" : "Kiểm tra trước khi lấy"}
        locked={pending}
      >
        {tours.length === 0 ? (
          <p className="py-6 text-center text-sm text-dim">Chưa tour nào có ảnh khoảnh khắc.</p>
        ) : step === "pick" ? (
          <div className="space-y-3">
            <div
              role="radiogroup"
              aria-label="Chọn tour"
              className="max-h-[45dvh] divide-y divide-line overflow-y-auto overscroll-contain rounded-xl bg-surface ring-1 ring-line"
            >
              {tours.map((t) => (
                <label key={t.id} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 active:bg-raised">
                  <input
                    type="radio"
                    name="sync-tour"
                    checked={tourId === t.id}
                    onChange={() => (setTourId(t.id), setResult(null))}
                    className="h-4 w-4 accent-[var(--color-ember)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{t.name}</span>
                    <span className="text-xs text-dim">
                      {t.dates} · {t.photos} ảnh
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <Button className="w-full" disabled={!chosen} onClick={() => setStep("confirm")}>
              Tiếp tục
            </Button>
          </div>
        ) : (
          chosen && (
            <div className="space-y-3">
              <div className="rounded-xl bg-raised p-3 ring-1 ring-line">
                <p className="font-semibold">{chosen.name}</p>
                <p className="text-sm text-dim">
                  📅 {chosen.dates} · sẽ lấy tối đa <b className="text-ink">{chosen.photos}</b> ảnh
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {chosen.thumbs.map((u) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={u} src={cldUrl(u, "c_fill,g_auto,w_200,h_200")} alt="" className="aspect-square w-full rounded-lg object-cover" />
                ))}
              </div>
              {chosen.photos > chosen.thumbs.length && (
                <p className="text-center text-xs text-dim">… và {chosen.photos - chosen.thumbs.length} ảnh khác</p>
              )}
              <p className="text-xs text-dim">
                Đúng tour chưa? Ảnh đã có trong album sẽ được bỏ qua. Ảnh vẫn thuộc người đăng khoảnh khắc, họ tự xoá được khỏi album.
              </p>
              {result && <Alert kind={result.kind}>{result.text}</Alert>}
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" disabled={pending} onClick={() => setStep("pick")}>
                  Quay lại
                </Button>
                <Button disabled={pending} onClick={() => sync(chosen.id)}>
                  {pending ? "Đang lấy ảnh…" : "Xác nhận lấy ảnh"}
                </Button>
              </div>
            </div>
          )
        )}
      </Sheet>

      {synced && (
        <PasswordConfirmSheet
          open={unsyncing}
          title="Gỡ đồng bộ tour"
          message={
            <>
              Gỡ <b className="text-ink">{syncedCount} ảnh</b> lấy từ tour <b className="text-ink">{synced.name}</b> khỏi album này?
              <br />
              Ảnh mọi người tự đăng vẫn giữ nguyên, ảnh trong khoảnh khắc của tour không bị mất. Sau đó tour có thể đồng bộ vào album khác.
            </>
          }
          confirmLabel="Gỡ đồng bộ"
          danger
          pending={pending}
          error={unsyncError}
          onConfirm={unsync}
          onCancel={() => setUnsyncing(false)}
        />
      )}
    </>
  );
}
