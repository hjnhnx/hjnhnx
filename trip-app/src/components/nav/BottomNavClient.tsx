"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import BgMusic from "@/components/BgMusic";
import OfflineSaver from "@/components/OfflineSaver";
import PushNudge from "@/components/PushNudge";

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number };

const HIDDEN_ON = ["/login", "/register", "/onboarding"];
/** Full-screen pages: no menu, no SOS button, no nudges (the music player stays, paused by the game). */
const FULLSCREEN = ["/game"];

const ICONS = {
  home: "M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z",
  moments: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15.5 8.5h.01",
  members: "M16 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 10a3 3 0 100-6 3 3 0 000 6zM22 19v-1a4 4 0 00-3-3.87M16 4.13a3 3 0 010 5.74",
  approve: "M9 12l2 2 4-4M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z",
  pending: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  places: "M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  profile: "M20 21v-1a5 5 0 00-5-5H9a5 5 0 00-5 5v1M12 11a4 4 0 100-8 4 4 0 000 8z",
  guide: "M12 7v14M3 18V5a1 1 0 011-1h5a3 3 0 013 3 3 3 0 013-3h5a1 1 0 011 1v13a1 1 0 01-1 1h-6a2 2 0 00-2 2 2 2 0 00-2-2H4a1 1 0 01-1-1z",
  login: "M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3",
};

/**
 * `center`: something put between the two halves of the tabs (the group chat's button).
 * `nudge`: logged in, so show the "install the app / turn on notifications" line above the menu
 * and play the background music.
 */
export default function BottomNavClient({
  items,
  center,
  floating,
  nudge = false,
}: {
  items: NavItem[];
  center?: ReactNode;
  /** over the pages, not in the bar (the SOS button): hidden with the bar */
  floating?: ReactNode;
  nudge?: boolean;
}) {
  const path = usePathname();
  if (HIDDEN_ON.some((p) => path.startsWith(p))) return null;
  if (FULLSCREEN.some((p) => path === p || path.startsWith(`${p}/`))) return nudge ? <BgMusic /> : null;
  // 6 items (admin) don't fit equal-width cells on a 360px phone ("Khoảnh khắc" alone
  // needs ~70px): size cells by their label instead, with a slightly smaller font.
  const crowded = items.length > 5;

  return (
    <>
      {nudge && (
        <>
          <PushNudge />
          <OfflineSaver />
          <BgMusic />
        </>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto flex max-w-md">
          {items.map((it, i) => {
            const middle = center && i === Math.ceil(items.length / 2) && (
              <li key="center" className="relative w-16 shrink-0">
                {center}
              </li>
            );
            const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
            return [
              middle,
              <li key={it.href} className={crowded ? "flex-auto" : "flex-1"}>
                <Link
                  href={it.href}
                  className={`relative flex flex-col items-center gap-0.5 whitespace-nowrap px-0.5 py-2 font-medium ${
                    crowded ? "text-[10px] tracking-tight" : "text-[11px]"
                  } ${active ? "text-ember" : "text-dim"}`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? 2.2 : 1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={ICONS[it.icon]} />
                  </svg>
                  {it.label}
                  {!!it.badge && (
                    <span className="absolute right-1/2 top-1 translate-x-4 rounded-full bg-danger px-1.5 text-[10px] font-bold leading-4 text-white">
                      {it.badge > 99 ? "99+" : it.badge}
                    </span>
                  )}
                </Link>
              </li>,
            ];
          })}
        </ul>
      </nav>
      {floating}
    </>
  );
}
