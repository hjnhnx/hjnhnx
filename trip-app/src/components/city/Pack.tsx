"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { myBag, takeFromBag } from "@/app/actions/city";
import { canEat } from "@/lib/city/rules";
import { itemById, usable, type Effect } from "@/lib/city/shops";
import {
  bikeOf,
  dirtWord,
  fmtKm,
  fmtLitres,
  fuelOf,
  isDirty,
  needsFuel,
  needsOil,
  odoOf,
  OIL_KM,
  oilDue,
  oilOf,
  TANK_L,
} from "@/lib/city/vehicles";
import type { OwnBike } from "@/lib/db/city";

// The two small buttons' panels: the backpack (what I've bought to use later: the grocery's, the vitamins; more kinds of
// things later) and my bikes (to get on one, from the road).

function Sheet({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-3" onClick={close}>
      <div
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[86vh] w-[min(94vw,26rem)] space-y-3 overflow-y-auto rounded-2xl bg-zinc-900/95 p-4 ring-1 ring-white/15"
      >
        <div className="flex items-center justify-between">
          <p className="text-lg font-bold text-gold">{title}</p>
          <button type="button" onClick={close} className="rounded-full bg-white/10 px-3 py-1 text-sm">
            Đóng
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function LoginFirst({ what }: { what: string }) {
  return (
    <div className="space-y-2 py-3 text-center">
      <p className="text-sm">🔒 Đăng nhập để có {what}.</p>
      <Link href="/login?next=%2Fgame%2Fcity" className="inline-block rounded-full bg-ember px-5 py-2 text-sm font-bold">
        Đăng nhập
      </Link>
    </div>
  );
}

/** The backpack: each thing, how many, and using one (something to eat only once the hunger bar's down a little). */
export function BagPanel({
  guest,
  hungerOf,
  onEffect,
  close,
}: {
  guest: boolean;
  hungerOf: () => number;
  onEffect: (e: Effect | null, food: number, line: string, id: string) => void;
  close: () => void;
}) {
  const [bag, setBag] = useState<Record<string, number> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (guest) return;
    let live = true;
    myBag()
      .then((b) => live && setBag(b))
      .catch(() => live && setBag({}));
    return () => {
      live = false;
    };
  }, [guest]);
  const use = async (id: string) => {
    setBusy(id);
    setMsg(null);
    const r = await takeFromBag(id).catch(() => ({ error: "Không dùng được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setBag(r.bag);
    onEffect(r.effect, r.food, r.line, id);
    setMsg({ ok: true, text: r.line });
  };
  const full = !canEat(hungerOf());
  const things = Object.entries(bag ?? {})
    .map(([id, n]) => ({ it: itemById(id), n }))
    .filter((x): x is { it: NonNullable<ReturnType<typeof itemById>>; n: number } => !!x.it && x.n > 0);
  return (
    <Sheet title="🎒 Balo" close={close}>
      {guest ? (
        <LoginFirst what="balo" />
      ) : !bag ? (
        <p className="py-3 text-center text-sm text-white/60">Đang mở balo…</p>
      ) : things.length === 0 ? (
        <p className="py-3 text-center text-sm text-white/60">Balo trống. Đồ mua ở Tạp hoá, Phòng khám sẽ được cất vào đây.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {things.map(({ it, n }) => {
            return (
              <li key={it.id} className="flex items-center gap-2 rounded-xl bg-white/10 p-2 ring-1 ring-white/10">
                <span className="relative text-2xl">
                  {it.icon}
                  <span className="absolute -bottom-1 -right-2 rounded-full bg-black/80 px-1 text-[10px] font-bold">×{n}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{it.name}</span>
                  <span className="block text-[10px] text-white/50">
                    {it.food ? `🍗 +${Math.round(it.food * 100)}%` : usable(it) ? "" : (it.note ?? "Đồ dùng")}
                  </span>
                </span>
                {usable(it) && (
                  <button
                    type="button"
                    disabled={!!busy || (full && it.food > 0)}
                    onClick={() => use(it.id)}
                    className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold disabled:opacity-40"
                  >
                    {busy === it.id ? "…" : "Dùng"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!guest && full && things.some(({ it }) => it.food > 0) && (
        <p className="text-center text-xs text-amber-300">🍗 Bạn đang no, đói bớt chút rồi hãy ăn uống nhé.</p>
      )}
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </Sheet>
  );
}

/** My bikes: getting on one (from the road; not while sleepy). */
export function BikesPanel({
  guest,
  bikes,
  tired,
  onRide,
  close,
}: {
  guest: boolean;
  bikes: OwnBike[];
  /** sleepy: one's own bike's not to be ridden */
  tired: boolean;
  onRide: (b: OwnBike) => void;
  close: () => void;
}) {
  return (
    <Sheet title="🏍️ Xe của tôi" close={close}>
      {guest ? (
        <LoginFirst what="xe riêng" />
      ) : bikes.length === 0 ? (
        <p className="py-3 text-center text-sm text-white/60">Bạn chưa có xe nào. Thi bằng lái ở Trường dạy lái rồi mua ở Showroom nhé!</p>
      ) : (
        <>
          {tired && <p className="text-center text-xs text-amber-300">😪 Buồn ngủ quá, không lái xe được. Ngủ một giấc đã!</p>}
          <ul className="space-y-2">
            {bikes.map((b) => {
              const spec = bikeOf(b.model);
              if (!spec) return null;
              return (
                <li key={b.model} className="flex items-center gap-3 rounded-xl bg-white/10 p-2 ring-1 ring-white/10">
                  <span className="h-6 w-6 shrink-0 rounded-full ring-2 ring-white/40" style={{ background: b.colour }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {spec.name} <span className="text-[10px] font-normal text-white/50">{Math.round(spec.max * 3.6)} km/h</span>
                    </span>
                    {/* its upkeep: petrol, dirt, oil, odometer */}
                    <span className="mt-0.5 grid grid-cols-2 gap-x-2 text-[10px] leading-4 text-white/70">
                      <span className={needsFuel(b.model) && fuelOf(b) <= 0 ? "text-red-300" : ""}>
                        ⛽ {needsFuel(b.model) ? `${fmtLitres(fuelOf(b))}/${TANK_L} L` : "Không dùng xăng"}
                      </span>
                      <span>📏 ODO {fmtKm(odoOf(b))} km</span>
                      <span className={isDirty(b) ? "text-amber-300" : ""}>🧽 {isDirty(b) ? "Bẩn (chậm 20%)" : dirtWord(b)}</span>
                      {needsOil(b.model) && (
                        <span className={oilDue(b) ? "text-red-300" : ""}>
                          🛢️ {oilDue(b) ? "Đến hạn thay dầu" : `Còn ${fmtKm(OIL_KM - oilOf(b))} km thay dầu`}
                        </span>
                      )}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={tired}
                    onClick={() => onRide(b)}
                    className="rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                  >
                    Lên xe
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Sheet>
  );
}
