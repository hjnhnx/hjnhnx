"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toggleMomentLike } from "@/app/actions/moment-social";
import { copyText } from "@/lib/clipboard";

/** Under a moment: ♥ (logged in only, no count), 💬 comments → the moment's page, and share. */
export default function MomentActions({
  id,
  liked: initialLiked,
  canLike,
  comments,
  shareTitle,
  onDetail = false,
}: {
  id: string;
  liked: boolean;
  canLike: boolean;
  comments: number;
  shareTitle: string;
  onDetail?: boolean; // already on the moment's page: 💬 jumps to the comment box
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [copied, setCopied] = useState(false);
  const [, start] = useTransition();
  const href = `/moments/${id}`;

  const like = () => {
    const next = !liked;
    setLiked(next); // at once; put back if the server says otherwise
    start(async () => {
      const r = await toggleMomentLike(id).catch(() => ({ error: "x" }));
      setLiked("error" in r ? !next : r.liked);
    });
  };

  const share = async () => {
    const url = `${location.origin}${href}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: `📸 ${shareTitle} · Ride or Die`, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const btn = "flex flex-1 items-center justify-center gap-1.5 py-2.5 text-sm font-semibold active:bg-raised";
  return (
    <div className="relative flex border-t border-line text-dim">
      {/* only for logged-in people */}
      {canLike && (
        <button type="button" onClick={like} aria-pressed={liked} aria-label={liked ? "Bỏ yêu thích" : "Yêu thích"} className={btn}>
          <svg
            viewBox="0 0 24 24"
            className={`h-5 w-5 transition-transform ${liked ? "scale-110 text-danger" : ""}`}
            fill={liked ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
          >
            <path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 5 6.4 5c2 0 3.4 1.1 4.1 2.3h3C14.2 6.1 15.6 5 17.6 5 21 5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21z" />
          </svg>
          <span className={liked ? "text-danger" : ""}>Yêu thích</span>
        </button>
      )}
      {onDetail ? (
        <a href="#binh-luan" className={btn}>
          💬 Bình luận
        </a>
      ) : (
        <Link href={href} className={btn}>
          💬 {comments > 0 ? `${comments} bình luận` : "Bình luận"}
        </Link>
      )}
      <button type="button" onClick={share} className={btn}>
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" />
        </svg>
        Chia sẻ
      </button>
      {copied && (
        <span className="absolute bottom-full right-2 mb-1.5 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-semibold text-bg shadow-lg">
          Đã copy link
        </span>
      )}
    </div>
  );
}
