"use client";

import { useState } from "react";
import { copyText } from "@/lib/clipboard";

/** Shares a tour's link with the phone's share sheet (Zalo, Messenger…), or copies it. */
export default function ShareTourButton({ tourId, name, className = "" }: { tourId: string; name: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = `${location.origin}/tours/${tourId}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text: `🏍️ ${name} · Ride or Die`, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // closed the share sheet
      }
    }
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <span className={`relative ${className}`}>
      <button
        type="button"
        onClick={share}
        aria-label={`Chia sẻ tour ${name}`}
        className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
      >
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
        <span className="absolute bottom-full right-0 mb-1.5 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-semibold text-bg shadow-lg">
          Đã copy link tour
        </span>
      )}
    </span>
  );
}
