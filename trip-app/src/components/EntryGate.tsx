"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ENTRY_KEY } from "@/lib/entry-gate";
import logo from "../../public/logo.jpg";

/** On opening the app: the logo and a question, play a game or see the tours. */
export default function EntryGate() {
  const router = useRouter();
  const enter = (to?: string) => {
    try {
      sessionStorage.setItem(ENTRY_KEY, "1");
    } catch {}
    document.documentElement.dataset.entered = "1";
    if (to) router.push(to);
  };
  return (
    <div
      id="entry-gate"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-bg px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
    >
      <Image src={logo} alt="Ride or Die" priority sizes="160px" className="h-40 w-40 rounded-3xl shadow-lg shadow-black/30" />
      <p className="text-center text-lg font-semibold text-ink">Bạn muốn chơi game hay xem tour?</p>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <button
          type="button"
          onClick={() => enter()}
          className="rounded-2xl bg-ember py-3.5 text-base font-semibold text-white shadow-lg shadow-ember/25 active:scale-[0.98]"
        >
          🏍️ Xem tour
        </button>
        <button
          type="button"
          onClick={() => enter("/game")}
          className="rounded-2xl py-3.5 text-base font-semibold text-gold ring-1 ring-gold/40 active:bg-gold/10"
        >
          🎮 Chơi game
        </button>
      </div>
    </div>
  );
}
