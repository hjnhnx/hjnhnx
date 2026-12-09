"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { isMusicOn, musicVolume, setMusicOn, setMusicVolume } from "@/lib/bg-music";

/** Profile: background music on/off and its volume (this device; off by default). */
export default function MusicToggle() {
  const [s, setS] = useState<{ on: boolean; volume: number } | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setS({ on: isMusicOn(), volume: musicVolume() }), 0); // localStorage: after hydration
    return () => clearTimeout(t);
  }, []);
  if (!s) return null;

  const toggle = () => {
    setMusicOn(!s.on);
    setS({ ...s, on: !s.on });
  };
  const changeVolume = (v: number) => {
    setMusicVolume(v);
    setS({ ...s, volume: v });
  };

  return (
    <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
      <div className="flex items-center gap-3">
        <span className="text-2xl">🎵</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Nhạc nền</p>
          <p className="text-sm text-dim">{s.on ? "Đang bật trên máy này" : "Đang tắt trên máy này"}</p>
        </div>
        <Button variant={s.on ? "secondary" : "primary"} className="!px-3 !py-2 text-sm" onClick={toggle}>
          {s.on ? "Tắt" : "Bật"}
        </Button>
      </div>
      <label className={`flex items-center gap-3 text-sm ${s.on ? "" : "opacity-50"}`}>
        <span aria-hidden>🔈</span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(s.volume * 100)}
          disabled={!s.on}
          onChange={(e) => changeVolume(Number(e.target.value) / 100)}
          aria-label="Âm lượng nhạc nền"
          className="h-2 min-w-0 flex-1 cursor-pointer accent-ember"
        />
        <span aria-hidden>🔊</span>
        <span className="w-9 text-right tabular-nums text-dim">{Math.round(s.volume * 100)}%</span>
      </label>
    </div>
  );
}
