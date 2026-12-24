"use client";

import { useEffect, useRef, useState } from "react";
import { claimPlot } from "@/app/actions/city";
import { WORLD } from "@/lib/city/world";

// The first visit's draw: every plot laid out by block, those already someone's greyed; a light runs over the free
// ones, slowing, and stops on the one the server drew, theirs for good.

const SPIN_MS = 3200;

/** The plots by block (6 each, in the order they're numbered). */
const BLOCKS: number[][] = [];
for (const p of WORLD.plots) {
  const b = Math.floor((p.n - 1) / 6);
  (BLOCKS[b] ??= []).push(p.n);
}

export function PlotDraw({ owners, done }: { owners: Record<number, string>; done: (plot: number | null) => void }) {
  const [lit, setLit] = useState<number | null>(null);
  const [won, setWon] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const spin = async () => {
    setSpinning(true);
    setError("");
    const free = WORLD.plots.map((p) => p.n).filter((n) => !owners[n]);
    const t0 = performance.now();
    let result: number | null = null;
    let failed = "";
    // (the draw is the server's: the light only shows it)
    claimPlot()
      .then((r) => ("error" in r ? (failed = r.error) : (result = r.plot)))
      .catch(() => (failed = "Không quay được, thử lại nhé"));
    let i = Math.floor(Math.random() * free.length);
    const step = () => {
      const t = performance.now() - t0;
      if (failed) {
        setSpinning(false);
        setLit(null);
        setError(failed);
        return;
      }
      // slowing down; once the time is up and the answer is in, it stops on it
      if (t > SPIN_MS && result !== null && free[i] === result) {
        setLit(result);
        setWon(result);
        setSpinning(false);
        return;
      }
      i = (i + 1) % free.length;
      setLit(free[i]);
      timer.current = setTimeout(step, 45 + Math.min(1, t / SPIN_MS) ** 2 * 220);
    };
    step();
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-zinc-950 via-emerald-950 to-black px-4">
      <p className="text-xl font-black text-gold">🎲 Quay ô đất</p>
      <p className="-mt-2 max-w-md text-center text-xs text-white/70">
        Chào mừng đến Ride or Die City! Bạn được 1 suất quay thưởng 1 mảnh đất và quyền sở hữu vĩnh viễn.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {BLOCKS.map((ns, b) => (
          <div key={b} className="grid grid-cols-3 gap-1 rounded-xl bg-white/5 p-1.5 ring-1 ring-white/10">
            {ns.map((n) => {
              const owner = owners[n];
              const on = lit === n;
              return (
                <div
                  key={n}
                  className={`flex h-10 w-12 flex-col items-center justify-center rounded-md text-xs font-bold transition-colors ${
                    on
                      ? won === n
                        ? "scale-110 bg-gold text-black shadow-lg shadow-gold/50"
                        : "bg-ember text-white"
                      : owner
                        ? "bg-white/5 text-white/30"
                        : "bg-[#8b6b4a] text-white"
                  }`}
                >
                  {n}
                  {owner && <span className="max-w-full truncate px-0.5 text-[8px] font-normal">{owner}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {won ? (
        <>
          <p className="text-base font-bold">
            🎉 Bạn nhận được <span className="text-gold">Ô đất {won}</span>!
          </p>
          <button type="button" onClick={() => done(won)} className="rounded-full bg-ember px-6 py-2 text-sm font-bold active:scale-95">
            Vào thành phố
          </button>
        </>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={spin}
            disabled={spinning}
            className="rounded-full bg-ember px-6 py-2 text-sm font-bold shadow-lg shadow-black/40 active:scale-95 disabled:opacity-60"
          >
            {spinning ? "Đang quay…" : "Quay"}
          </button>
          {error && (
            <button type="button" onClick={() => done(null)} className="rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/20">
              Để sau
            </button>
          )}
        </div>
      )}
    </div>
  );
}
