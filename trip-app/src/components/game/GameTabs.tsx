"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export type GameTab = "offline" | "online";

/**
 * The game list's two tabs: Offline (the games played alone, on the phone) and Online (the room games, and a friend's
 * room code). The tab lives in the link (?tab=online), and an invite link (?code=) opens on Online.
 */
export default function GameTabs({ offline, online }: { offline: ReactNode; online: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const tab: GameTab = params.get("tab") === "online" || params.has("code") ? "online" : "offline";
  const pick = (t: GameTab) => router.replace(t === "online" ? `${path}?tab=online` : path, { scroll: false });
  return (
    <div className="space-y-4">
      {/* kept in view while scrolling down the games (just under the page's header) */}
      <div
        role="tablist"
        className="sticky top-[4.25rem] z-[9] flex gap-1 rounded-full bg-surface p-1 shadow-lg shadow-black/40 ring-1 ring-line"
      >
        {(
          [
            ["offline", "📴 Offline"],
            ["online", "🌐 Online"],
          ] as const
        ).map(([t, label]) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => pick(t)}
            className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
              tab === t ? "bg-ember text-white shadow shadow-ember/30" : "text-dim active:bg-raised"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="space-y-4">
        {tab === "offline" ? offline : online}
      </div>
    </div>
  );
}
