"use client";

import dynamic from "next/dynamic";
import type { Home } from "@/lib/city/home";
import type { CityLook } from "@/lib/city/look";

// The town's 3D code (three.js) loads in the browser only, and only on this page.
const CityGame = dynamic(() => import("./CityGame"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-2 bg-black text-white">
      <p className="text-2xl font-black text-gold">🏙️ Ride or Die City</p>
      <p className="animate-pulse text-sm text-white/70">Đang dựng thành phố…</p>
    </div>
  ),
});

type Props = {
  /** null: a guest */
  name: string | null;
  /** what a member wears (null: not picked yet, so they pick it first) */
  look: CityLook | null;
  /** a member's plot (null: none yet, so one is drawn for them) */
  plot: number | null;
  /** whose each plot is (by number) */
  owners: Record<number, string>;
  /** what stands on each plot (by number) */
  homes: Record<number, Home>;
  /** my account's id, the game server's address and my pass to it (null: a guest, or no server) */
  me: string | null;
  gameUrl: string | null;
  token: string | null;
  /** the race track's leaderboard */
  board: { name: string; ms: number }[];
  fixedHour?: number;
  testRide?: boolean;
};

export default function CityLoader(props: Props) {
  return <CityGame {...props} />;
}
