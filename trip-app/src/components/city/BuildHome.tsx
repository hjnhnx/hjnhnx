"use client";

import { useState } from "react";
import { buildHome } from "@/app/actions/city";
import {
  BUILD_COST,
  costOf,
  homeChanged,
  EDIT_COST,
  HOME_DOORS_PAINT,
  HOME_KINDS,
  HOME_ROOFS_PAINT,
  HOME_WALLS_PAINT,
  SIGN_MAX,
  type Home,
  type HomeKind,
} from "@/lib/city/home";
import { BK } from "@/lib/moto-shop";

// Building on my plot: what to put up (a tent, a house of one to three floors, a villa) and the name on its sign. Free
// for now (upgrades will cost bá khí later).

function Swatches({ label, list, value, set }: { label: string; list: string[]; value: string; set: (c: string) => void }) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-semibold text-white/60">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {list.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${c}`}
            aria-pressed={c === value}
            onClick={() => set(c)}
            className={`h-6 w-6 rounded-full ring-2 active:scale-90 ${c === value ? "ring-white" : "ring-white/15"}`}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}

export function BuildHome({
  plot,
  name,
  now,
  done,
  cancel,
}: {
  plot: number;
  name: string;
  /** what stands there now (null: nothing yet) */
  now: Home | null;
  done: (h: Home) => void;
  cancel: () => void;
}) {
  const [kind, setKind] = useState<HomeKind>(now?.kind ?? "h1");
  const [sign, setSign] = useState(now?.sign ?? `Nhà ${name}`.slice(0, SIGN_MAX));
  const [wall, setWall] = useState(now?.wall ?? HOME_WALLS_PAINT[plot % HOME_WALLS_PAINT.length]);
  const [roof, setRoof] = useState(now?.roof ?? HOME_ROOFS_PAINT[plot % HOME_ROOFS_PAINT.length]);
  const [door, setDoor] = useState(now?.door ?? HOME_DOORS_PAINT[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cost = costOf(now, { kind, sign: sign.trim(), wall, roof, door });
  const changed = homeChanged(now, { kind, sign: sign.trim(), wall, roof, door });
  const save = async () => {
    if (!changed) return cancel();
    const h: Home = { kind, sign: sign.trim(), wall, roof, door };
    if (!h.sign) return setError("Hãy ghi tên trên biển nhà");
    setBusy(true);
    setError("");
    const r = await buildHome(h).catch(() => ({ error: "Không lưu được, thử lại nhé" }));
    setBusy(false);
    if ("error" in r) setError(r.error);
    else done(h);
  };
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/55 px-4" onClick={cancel}>
      <div
        role="dialog"
        aria-label="Xây nhà"
        onClick={(e) => e.stopPropagation()}
        className="w-[min(94vw,34rem)] space-y-3 rounded-2xl bg-zinc-900/95 p-4 ring-1 ring-white/15"
      >
        <div className="flex items-baseline justify-between">
          <p className="text-lg font-black text-gold">🏗️ Xây trên ô đất {plot}</p>
          <p className="text-[11px] text-white/50">Trả bằng bá khí {BK}</p>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {HOME_KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-semibold ring-1 active:scale-95 ${
                kind === k.id ? "bg-ember/80 ring-white/70" : "bg-white/10 ring-white/15"
              }`}
            >
              <span className="text-2xl">{k.icon}</span>
              {k.name}
              <span className="font-normal text-gold">
                {now?.kind === k.id ? `Sửa ${EDIT_COST[k.id]}` : BUILD_COST[k.id]} {BK}
              </span>
            </button>
          ))}
        </div>
        {kind !== "tent" && <Swatches label="Màu tường" list={HOME_WALLS_PAINT} value={wall} set={setWall} />}
        <Swatches label={kind === "tent" ? "Màu lều" : "Màu mái"} list={HOME_ROOFS_PAINT} value={roof} set={setRoof} />
        {kind !== "tent" && <Swatches label="Màu cửa" list={HOME_DOORS_PAINT} value={door} set={setDoor} />}
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-white/60">Biển nhà</span>
          <input
            value={sign}
            maxLength={SIGN_MAX}
            onChange={(e) => setSign(e.target.value)}
            className="w-full rounded-xl bg-white/10 px-3 py-2 text-sm outline-none ring-1 ring-white/15 focus:ring-ember"
            placeholder="Nhà của tôi"
          />
        </label>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={cancel} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/20">
            Huỷ
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="flex-1 rounded-full bg-ember px-4 py-2 text-sm font-bold active:scale-95 disabled:opacity-60"
          >
            {busy
              ? "Đang xây…"
              : !changed
                ? "Không có gì thay đổi"
                : `${now?.kind === kind ? "Sửa nhà" : "Xây"} · ${cost ? `${cost} ${BK}` : "Miễn phí"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
