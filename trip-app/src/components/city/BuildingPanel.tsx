"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { boardNews, buyFood, myBank } from "@/app/actions/city";
import { HOME_KINDS, type Home } from "@/lib/city/home";
import { SHOPS, type Effect } from "@/lib/city/shops";
import { BUILDINGS, WORLD, type BuildingId } from "@/lib/city/world";
import type { CityLogEntry } from "@/lib/db/city";
import { BK } from "@/lib/moto-shop";

// Inside a building (the "Vào" button at its door): a panel of its own. The phở shop, the café and the grocery sell
// things to eat and drink (bá khí); the bank shows my bá khí and my town wallet's history; the notice board the group's
// latest tours and the homes built; the town hall the plots. Elsewhere, the keeper's greeting (more to come).

const fmtDate = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
const fmtTime = (t: number) =>
  new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

function LoginFirst() {
  return (
    <div className="space-y-2 py-4 text-center">
      <p className="text-sm">🔒 Đăng nhập để dùng dịch vụ này.</p>
      <Link href="/login?next=%2Fgame%2Fcity" className="inline-block rounded-full bg-ember px-5 py-2 text-sm font-bold">
        Đăng nhập
      </Link>
    </div>
  );
}

/** A shop: its menu; buying takes the bá khí and does what the item does. */
function Shop({ id, guest, onEffect }: { id: BuildingId; guest: boolean; onEffect: (e: Effect | null) => void }) {
  const items = SHOPS[id] ?? [];
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const buy = async (item: string) => {
    setBusy(item);
    setMsg(null);
    const r = await buyFood(id, item).catch(() => ({ error: "Không mua được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    onEffect(r.effect);
    setMsg({ ok: true, text: `${r.line} (còn ${r.coins.toLocaleString("vi-VN")} ${BK})` });
  };
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            disabled={guest || !!busy}
            onClick={() => buy(it.id)}
            className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-left ring-1 ring-white/10 active:scale-[0.98] disabled:opacity-60"
          >
            <span className="text-2xl">{it.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{it.name}</span>
              <span className="block text-[11px] text-white/50">
                {it.effect === "refill" ? "Hồi đầy sức chạy" : it.effect === "tireless" ? "Chạy không mệt 1 phút" : (it.note ?? "")}
              </span>
            </span>
            <span className="whitespace-nowrap text-sm font-bold text-gold">{busy === it.id ? "…" : `${it.price} ${BK}`}</span>
          </button>
        ))}
      </div>
      {guest && <LoginFirst />}
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The bank: my bá khí now, my town wallet's history. */
function Bank({ guest }: { guest: boolean }) {
  const [data, setData] = useState<{ coins: number; log: CityLogEntry[] } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (guest) return;
    let live = true;
    myBank()
      .then((d) => live && setData(d))
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, [guest]);
  if (guest) return <LoginFirst />;
  if (err) return <p className="py-4 text-center text-sm text-red-400">Không tải được, thử lại sau nhé.</p>;
  if (!data) return <p className="py-4 text-center text-sm text-white/60">Đang tải…</p>;
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-500 to-orange-600 p-3 text-black">
        <p className="text-[11px] font-bold uppercase opacity-70">Số dư ví bá khí</p>
        <p className="text-2xl font-black">
          {BK} {data.coins.toLocaleString("vi-VN")}
        </p>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold text-white/60">Thu chi trong thành phố</p>
        {data.log.length === 0 ? (
          <p className="text-sm text-white/50">Chưa có giao dịch nào.</p>
        ) : (
          <ul className="max-h-48 space-y-1 overflow-y-auto pr-1">
            {data.log.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate">{e.r}</span>
                <span className="whitespace-nowrap text-[11px] text-white/40">{fmtTime(e.t)}</span>
                <span className={`whitespace-nowrap font-bold ${e.d < 0 ? "text-red-300" : "text-emerald-300"}`}>
                  {e.d > 0 ? "+" : ""}
                  {e.d} {BK}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1 text-[10px] text-white/40">Bá khí kiếm được ở game Bốc đầu cộng thẳng vào ví, không ghi ở đây.</p>
      </div>
    </div>
  );
}

/** The notice board: the group's latest tours, the homes built in town. */
function Board() {
  const [data, setData] = useState<Awaited<ReturnType<typeof boardNews>> | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    boardNews()
      .then((d) => live && setData(d))
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, []);
  if (err) return <p className="py-4 text-center text-sm text-red-400">Không tải được, thử lại sau nhé.</p>;
  if (!data) return <p className="py-4 text-center text-sm text-white/60">Đang tải…</p>;
  return (
    <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
      <div>
        <p className="mb-1 text-xs font-semibold text-white/60">🏍️ Tour gần đây</p>
        {data.tours.length === 0 ? (
          <p className="text-sm text-white/50">Chưa có tour nào.</p>
        ) : (
          <ul className="space-y-1">
            {data.tours.map((t, i) => (
              <li key={i} className="rounded-lg bg-white/5 px-2 py-1.5 text-sm">
                <p className="font-semibold">
                  {t.name} {t.closed && <span className="text-[10px] font-normal text-white/40">(đã kết thúc)</span>}
                </p>
                <p className="text-[11px] text-white/50">
                  📍 {t.location || "—"} · {fmtDate(t.startDate)}
                  {t.endDate && t.endDate !== t.startDate ? ` → ${fmtDate(t.endDate)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold text-white/60">🏠 Nhà trong thành phố</p>
        {data.homes.length === 0 ? (
          <p className="text-sm text-white/50">Chưa ai xây nhà. Ai sẽ là người đầu tiên?</p>
        ) : (
          <ul className="space-y-1">
            {data.homes.map((h, i) => (
              <li key={i} className="flex justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-sm">
                <span className="truncate">
                  <b>{h.sign}</b> <span className="text-white/50">· {h.owner}</span>
                </span>
                <span className="whitespace-nowrap text-[11px] text-white/50">{h.kind}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** The town hall: the plots (how many owned, how many free, mine). */
function Hall({
  owners,
  homes,
  mine,
  guest,
}: {
  owners: Record<number, string>;
  homes: Record<number, Home>;
  mine: number | null;
  guest: boolean;
}) {
  const total = WORLD.plots.length;
  const owned = Object.keys(owners).length;
  const built = Object.keys(homes).length;
  const myHome = mine ? homes[mine] : undefined;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Ô đất", total],
          ["Đã có chủ", owned],
          ["Còn trống", total - owned],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white/10 py-2">
            <p className="text-xl font-black text-gold">{v}</p>
            <p className="text-[11px] text-white/60">{k}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-white/70">🏗️ Đã có {built} ngôi nhà được xây.</p>
      {guest ? (
        <LoginFirst />
      ) : mine ? (
        <div className="rounded-xl bg-white/5 p-3 text-sm">
          <p className="font-semibold">📜 Ô đất của bạn: số {mine}</p>
          <p className="text-white/60">
            {myHome
              ? `Đang có: ${HOME_KINDS.find((k) => k.id === myHome.kind)?.name} · "${myHome.sign}"`
              : "Chưa xây gì. Đứng trên ô đất của bạn và bấm 🏠 để xây."}
          </p>
        </div>
      ) : (
        <p className="text-sm text-white/60">Bạn chưa có ô đất.</p>
      )}
    </div>
  );
}

export function BuildingPanel({
  id,
  guest,
  owners,
  homes,
  mine,
  onEffect,
  close,
}: {
  id: BuildingId;
  guest: boolean;
  owners: Record<number, string>;
  homes: Record<number, Home>;
  mine: number | null;
  onEffect: (e: Effect | null) => void;
  close: () => void;
}) {
  const b = BUILDINGS[id];
  const body = SHOPS[id] ? (
    <Shop id={id} guest={guest} onEffect={onEffect} />
  ) : id === "bank" ? (
    <Bank guest={guest} />
  ) : id === "board" ? (
    <Board />
  ) : id === "hall" ? (
    <Hall owners={owners} homes={homes} mine={mine} guest={guest} />
  ) : (
    <p className="py-3 text-sm text-white/60">🚧 Dịch vụ ở đây sắp mở, quay lại sau nhé!</p>
  );
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/55 px-4" onClick={close}>
      <div
        role="dialog"
        aria-label={b.name}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-[min(94vw,34rem)] space-y-3 overflow-y-auto rounded-2xl bg-zinc-900/95 p-4 ring-1 ring-white/15"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-black text-gold">
              {b.icon} {b.name}
            </p>
            <p className="text-xs text-white/60">
              <b className="text-ember">{b.npc}:</b> {b.greet}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Ra ngoài"
            className="shrink-0 whitespace-nowrap rounded-full bg-white/10 px-3 py-1.5 text-sm"
          >
            Ra ngoài
          </button>
        </div>
        {body}
      </div>
    </div>
  );
}
