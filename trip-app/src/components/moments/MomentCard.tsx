"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { deleteMoment } from "@/app/actions/moments";
import Avatar from "@/components/Avatar";
import ConfirmSheet from "@/components/ConfirmSheet";
import Sheet from "@/components/Sheet";
import { Button } from "@/components/ui";
import { cldUrl } from "@/lib/cld-url";
import GalleryViewer from "./GalleryViewer";
import MomentActions from "./MomentActions";

export type MomentView = {
  id: string;
  author: { name: string; avatarUrl: string };
  when: string;
  content: string;
  images: { url: string; w: number; h: number }[];
  tour?: { id: string; name: string; tag: string }; // shown in the mixed feed
  canEdit: boolean;
  canDelete: boolean;
  canLike: boolean; // logged in
  liked: boolean; // by the viewer (always false when logged out)
  comments: number;
  latestComments: { id: string; author: string; content: string }[]; // the 2 newest, for feeds
};

const thumb = (url: string, w: number, h: number) => cldUrl(url, `c_fill,g_auto,w_${w},h_${h}`);

/** Facebook-like grid: 1 big, 2 side by side, 3 = big + 2, 4+ = 2×2 with "+N". */
function Grid({ images, onOpen }: { images: MomentView["images"]; onOpen: (i: number) => void }) {
  const n = images.length;
  const tile = (i: number, cls: string, w: number, h: number) => (
    <button key={i} type="button" onClick={() => onOpen(i)} className={`relative overflow-hidden bg-raised ${cls}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(images[i].url, w, h)} alt="" loading="lazy" className="h-full w-full object-cover" />
      {i === 3 && n > 4 && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-bold text-white">+{n - 4}</span>
      )}
    </button>
  );

  if (n === 1) {
    const { w, h } = images[0];
    // Keep the photo's shape, between 4:5 (portrait) and 16:9 (landscape).
    const ratio = w && h ? Math.min(Math.max(w / h, 0.8), 16 / 9) : 4 / 3;
    return (
      <button type="button" onClick={() => onOpen(0)} className="block w-full overflow-hidden bg-raised" style={{ aspectRatio: ratio }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cldUrl(images[0].url, "c_limit,w_1000,h_1250")} alt="" loading="lazy" className="h-full w-full object-cover" />
      </button>
    );
  }
  if (n === 2) return <div className="grid aspect-[2/1] grid-cols-2 gap-0.5">{[0, 1].map((i) => tile(i, "", 500, 500))}</div>;
  if (n === 3) {
    return (
      <div className="grid aspect-square grid-cols-2 grid-rows-2 gap-0.5">
        {tile(0, "row-span-2", 500, 1000)}
        {tile(1, "", 500, 500)}
        {tile(2, "", 500, 500)}
      </div>
    );
  }
  return <div className="grid aspect-square grid-cols-2 grid-rows-2 gap-0.5">{[0, 1, 2, 3].map((i) => tile(i, "", 500, 500))}</div>;
}

/** One moment. In a feed its text and time open the moment's page (comments); `detail` is that page. */
export default function MomentCard({ m, detail = false }: { m: MomentView; detail?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [menu, setMenu] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const close = useCallback(() => setOpen(null), []);

  if (deleted) return null;

  return (
    <article className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <header className="flex items-center gap-3 px-3.5 py-3">
        <Avatar url={m.author.avatarUrl} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{m.author.name}</p>
          <p className="truncate text-xs text-dim">
            {detail ? (
              m.when
            ) : (
              <Link href={`/moments/${m.id}`} className="active:underline">
                {m.when}
              </Link>
            )}
            {m.tour && (
              <>
                {" · "}
                <Link href={`/moments?tag=${m.tour.tag}`} className="font-semibold text-gold">
                  #{m.tour.tag}
                </Link>
              </>
            )}
          </p>
        </div>
        {(m.canEdit || m.canDelete) && (
          <button
            type="button"
            aria-label="Tuỳ chọn"
            onClick={() => setMenu(true)}
            className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-dim active:bg-raised"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
          </button>
        )}
      </header>
      {m.content &&
        (detail ? (
          <p className="whitespace-pre-line px-3.5 pb-3 text-ink/90">{m.content}</p>
        ) : (
          <Link href={`/moments/${m.id}`} className="block whitespace-pre-line px-3.5 pb-3 text-ink/90">
            {m.content}
          </Link>
        ))}
      <Grid images={m.images} onOpen={setOpen} />
      <MomentActions
        id={m.id}
        liked={m.liked}
        canLike={m.canLike}
        comments={m.comments}
        shareTitle={`Khoảnh khắc của ${m.author.name}${m.tour ? ` · ${m.tour.name}` : ""}`}
        onDetail={detail}
      />
      {!detail && m.latestComments.length > 0 && (
        <Link href={`/moments/${m.id}#binh-luan`} className="block space-y-1 px-3.5 pb-3 text-sm active:opacity-70">
          {m.comments > m.latestComments.length && <span className="block text-dim">Xem tất cả {m.comments} bình luận</span>}
          {m.latestComments.map((c) => (
            <span key={c.id} className="line-clamp-2 break-words text-ink/90">
              <b>{c.author}</b> {c.content}
            </span>
          ))}
        </Link>
      )}
      {m.tour && (
        <Link href={`/tours/${m.tour.id}`} className="block truncate border-t border-line px-3.5 py-2.5 text-sm text-dim active:bg-raised">
          Trong tour <b className="text-ink/90">{m.tour.name}</b> ›
        </Link>
      )}
      {error && <p className="px-3.5 pb-3 text-sm text-danger">{error}</p>}

      <Sheet open={menu} onClose={() => setMenu(false)} title="Tuỳ chọn">
        <div className="mt-4 space-y-2">
          {m.canEdit && (
            <Link
              href={`/moments/${m.id}/edit`}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-surface py-3 font-semibold ring-1 ring-line active:bg-raised"
            >
              ✏️ Sửa
            </Link>
          )}
          {m.canDelete && (
            <Button
              variant="danger"
              className="w-full"
              onClick={() => {
                setMenu(false);
                setConfirm(true);
              }}
            >
              🗑 Xoá
            </Button>
          )}
          <Button variant="secondary" className="w-full" onClick={() => setMenu(false)}>
            Huỷ
          </Button>
        </div>
      </Sheet>
      {open !== null && <GalleryViewer urls={m.images.map((i) => i.url)} start={open} onClose={close} />}
      <ConfirmSheet
        open={confirm}
        title="Xoá khoảnh khắc?"
        message={`Bài và ${m.images.length} ảnh sẽ bị xoá hẳn.`}
        confirmLabel="Xoá"
        danger
        pending={pending}
        onCancel={() => setConfirm(false)}
        onConfirm={() =>
          start(async () => {
            const r = await deleteMoment(m.id);
            setConfirm(false);
            if ("error" in r) setError(r.error);
            else {
              setDeleted(true);
              if (detail) router.replace(m.tour ? `/tours/${m.tour.id}` : "/moments"); // its page is gone
            }
          })
        }
      />
    </article>
  );
}
