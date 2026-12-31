"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { CHAT_SEEN_KEY } from "@/lib/chat";

const seenNow = () => {
  try {
    return localStorage.getItem(CHAT_SEEN_KEY) ?? "";
  } catch {
    return "";
  }
};
const subscribe = (cb: () => void) => {
  addEventListener("storage", cb);
  addEventListener("rod-chat-seen", cb);
  return () => {
    removeEventListener("storage", cb);
    removeEventListener("rod-chat-seen", cb);
  };
};

/**
 * The middle of the bottom nav: the group chat, a circle standing out above the bar. A dot while someone else has said
 * something since I last looked (kept on this phone).
 */
export default function ChatNavButton({ lastAt }: { lastAt: string }) {
  const path = usePathname();
  const seen = useSyncExternalStore(subscribe, seenNow, () => lastAt);
  const here = path === "/chat";
  const unread = !here && !!lastAt && lastAt > seen;
  return (
    <Link
      href="/chat"
      aria-label={unread ? "Nhắn tin nhóm (có tin mới)" : "Nhắn tin nhóm"}
      className={`absolute left-1/2 top-0 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/3 flex-col items-center justify-center rounded-full bg-ember text-white shadow-lg shadow-ember/40 ring-4 ring-bg active:scale-95 ${
        here ? "ring-ember/40" : ""
      }`}
    >
      <span className="text-xl leading-none">💬</span>
      <span className="text-[10px] font-black leading-tight">MSG</span>
      {unread && <span className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-danger ring-2 ring-bg" />}
    </Link>
  );
}
