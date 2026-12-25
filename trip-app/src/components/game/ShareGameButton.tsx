"use client";

import { useState } from "react";
import { copyText } from "@/lib/clipboard";

/**
 * Shares a game: the phone's share sheet (Zalo, Messenger…) with a line about it and its link, or (no share sheet, a
 * computer's) the two copied to paste. `path`: the game's address on this site.
 */
export default function ShareGameButton({
  title,
  text,
  path,
  label = "Chia sẻ",
  iconOnly = false,
  light = false,
  className = "",
}: {
  title: string;
  text: string;
  path: string;
  label?: string;
  /** just the share mark, round (a tight spot: a card in a list) */
  iconOnly?: boolean;
  /** on a coloured card: white, not orange */
  light?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = `${location.origin}${path}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // closed the share sheet
      }
    }
    if (await copyText(`${text} ${url}`)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <span className={`relative inline-flex ${className}`}>
      <button
        type="button"
        onClick={share}
        aria-label={`Chia sẻ ${title}`}
        className={`flex items-center justify-center gap-1.5 rounded-full text-sm font-semibold ${iconOnly ? "h-10 w-10" : "w-full px-3 py-1.5"} ${
          light ? "text-white ring-1 ring-white/50 active:bg-white/15" : "text-ember ring-1 ring-ember/40 active:bg-ember/10"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className={iconOnly ? "h-5 w-5" : "h-4 w-4"}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" />
        </svg>
        {!iconOnly && label}
      </button>
      {copied && (
        <span className="absolute bottom-full right-0 z-10 mb-1.5 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-semibold text-bg shadow-lg">
          Đã copy link, dán gửi bạn bè nhé
        </span>
      )}
    </span>
  );
}
