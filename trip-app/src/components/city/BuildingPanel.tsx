"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  boardNews,
  buyBike,
  buyFood,
  changeOil,
  myBank,
  paintBike,
  passLicense,
  refuel,
  sellApples,
  sellBike,
  myBag,
  stayHomestay,
  washBike,
} from "@/app/actions/city";
import { drawBike } from "@/lib/moto-draw";
import {
  BIKE_COLOURS,
  bikeOf,
  dirtOf,
  dirtWord,
  DIRTY_KM,
  fillUp,
  fmtKm,
  fmtLitres,
  FUEL,
  fuelOf,
  isDirty,
  LICENSE_QUIZ,
  needsFuel,
  needsOil,
  OIL_KM,
  OIL_PRICE,
  oilDue,
  oilOf,
  PAINT_COST,
  SHOWROOM,
  TANK_L,
  WASH_PRICE,
  type BikeSpec,
} from "@/lib/city/vehicles";
import type { OwnBike } from "@/lib/db/city";
import { useRef } from "react";
import { HOME_KINDS, type Home } from "@/lib/city/home";
import { BAG_MAX, SHOPS, STALLS, type Effect, type StallId } from "@/lib/city/shops";
import { canEat, HOMESTAY_PRICE } from "@/lib/city/rules";
import { Arcade, Clubhouse, GearShop, PostOffice } from "./Services";
import { applePriceOn, gameDay } from "@/lib/city/apples";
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
function Shop({
  id,
  guest,
  hungerOf,
  onEffect,
  onQuest,
  onBag,
}: {
  id: BuildingId | StallId;
  guest: boolean;
  /** how full I am now (0–1): something to eat there only goes down once the bar's down a little */
  hungerOf: () => number;
  onEffect: (e: Effect | null, food: number) => void;
  onQuest: (n: number, name: string) => void;
  /** something put in the backpack (from which shop, what) */
  onBag: (shop: string, item: string) => void;
}) {
  const items = SHOPS[id] ?? [];
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // (the funfair's stalls: as many as one likes of a thing, into the backpack)
  const stall = id.startsWith("stall-");
  const [qty, setQty] = useState<Record<string, number>>({});
  const qtyOf = (item: string) => qty[item] ?? 1;
  const buy = async (item: string) => {
    setBusy(item);
    setMsg(null);
    const r = await buyFood(id, item, false, stall ? qtyOf(item) : 1).catch(() => ({ error: "Không mua được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    if (r.bag) onBag(id, item);
    else onEffect(r.effect, r.food);
    if (r.quest) onQuest(r.quest, id === "pho" ? "Ăn một bát phở" : "Cà phê sáng");
    setMsg({ ok: true, text: `${r.line} (còn ${r.coins.toLocaleString("vi-VN")} ${BK})` });
  };
  const full = !canEat(hungerOf());
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {stall &&
          items.map((it) => (
            <div key={it.id} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/10">
              <span className="text-2xl">{it.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{it.name}</span>
                <span className="block text-[11px] text-white/50">
                  🍗 +{Math.round(it.food * 100)}% · {it.price} {BK} · 🎒 cất balo
                </span>
                <span className="mt-1 flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Bớt"
                    onClick={() => setQty((q) => ({ ...q, [it.id]: Math.max(1, qtyOf(it.id) - 1) }))}
                    className="h-7 w-7 rounded-full bg-white/15 text-sm font-bold"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{qtyOf(it.id)}</span>
                  <button
                    type="button"
                    aria-label="Thêm"
                    onClick={() => setQty((q) => ({ ...q, [it.id]: Math.min(BAG_MAX, qtyOf(it.id) + 1) }))}
                    className="h-7 w-7 rounded-full bg-white/15 text-sm font-bold"
                  >
                    +
                  </button>
                </span>
              </span>
              <button
                type="button"
                disabled={guest || !!busy}
                onClick={() => buy(it.id)}
                className="whitespace-nowrap rounded-full bg-gold px-3 py-1.5 text-xs font-bold text-black disabled:opacity-50"
              >
                {busy === it.id ? "…" : `Mua · ${it.price * qtyOf(it.id)} ${BK}`}
              </button>
            </div>
          ))}
        {!stall &&
          items.map((it) => (
            <button
              key={it.id}
              type="button"
              disabled={guest || !!busy || (full && !it.keep && it.food > 0)}
              onClick={() => buy(it.id)}
              className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-left ring-1 ring-white/10 active:scale-[0.98] disabled:opacity-60"
            >
              <span className="text-2xl">{it.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{it.name}</span>
                <span className="block text-[11px] text-white/50">
                  {[
                    it.food ? `🍗 +${Math.round(it.food * 100)}%` : "",
                    it.effect === "refill" ? "hồi sức chạy" : it.effect === "tireless" ? "chạy không mệt 1 phút" : (it.note ?? ""),
                    it.keep ? "🎒 cất balo" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="whitespace-nowrap text-sm font-bold text-gold">{busy === it.id ? "…" : `${it.price} ${BK}`}</span>
            </button>
          ))}
      </div>
      {guest && <LoginFirst />}
      {id === "grocery" && <AppleSale guest={guest} />}
      {!guest && full && items.some((it) => !it.keep && it.food > 0) && (
        <p className="text-center text-xs text-amber-300">🍗 Bạn đang no, đói bớt chút rồi hãy ăn nhé.</p>
      )}
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The grocery buys the forest's apples back, at the game day's price (the same for everyone, 10 to 100 a piece). */
function AppleSale({ guest }: { guest: boolean }) {
  const [have, setHave] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // (today's price: the game day's, when the panel opens)
  const [price] = useState(() => applePriceOn(gameDay()));
  useEffect(() => {
    if (guest) return;
    let live = true;
    myBag()
      .then((b) => live && setHave(b.apple ?? 0))
      .catch(() => live && setHave(0));
    return () => {
      live = false;
    };
  }, [guest]);
  const sell = async (n: number) => {
    setBusy(true);
    setMsg(null);
    const r = await sellApples(n).catch(() => ({ error: "Chưa bán được, thử lại nhé" }));
    setBusy(false);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setHave(r.left);
    setMsg({
      ok: true,
      text: `🍎 Đã bán ${r.sold} quả × ${r.price} = ${r.sold * r.price} ${BK} (còn ${r.coins.toLocaleString("vi-VN")} ${BK})`,
    });
  };
  return (
    <div className="space-y-2 rounded-xl bg-red-950/40 p-3 ring-1 ring-red-500/30">
      <p className="text-sm">
        🍎 Thu mua táo rừng thông hôm nay:{" "}
        <b className="text-gold">
          {price} {BK}
        </b>
        /quả
        <span className="block text-[11px] text-white/50">Giá đổi theo từng ngày trong game (10 đến 100 {BK}).</span>
      </p>
      {!guest && (
        <div className="flex items-center gap-2">
          <span className="flex-1 text-sm text-white/70">{have === null ? "Đang xem balo…" : `Balo có ${have} quả`}</span>
          <button
            type="button"
            disabled={busy || !have}
            onClick={() => sell(1)}
            className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold disabled:opacity-40"
          >
            Bán 1
          </button>
          <button
            type="button"
            disabled={busy || !have}
            onClick={() => sell(have ?? 0)}
            className="rounded-full bg-gold px-3 py-1.5 text-xs font-bold text-black disabled:opacity-40"
          >
            Bán hết · {(have ?? 0) * price} {BK}
          </button>
        </div>
      )}
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** A wallet line as shown: a quest's pay (written before it said so) said to be one. */
const logSay = (r: string) =>
  /^(🎯|🏆) (?!Thưởng)/u.test(r) ? r.replace(/^(🎯|🏆) (Nhận )?/u, (_, icon: string) => `${icon} Thưởng nhiệm vụ: `) : r;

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
                <span className="min-w-0 flex-1 truncate">{logSay(e.r)}</span>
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

type Garage = { bikes: OwnBike[]; license: boolean; lap: number | null };

/** A bike's picture (Thủ Đèo's drawing of it, no rider), small. */
function BikeArt({ spec, colour }: { spec: BikeSpec; colour?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const x = c.getContext("2d")!;
    const k = c.width / 96;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.clearRect(0, 0, 96, 72);
    x.translate(48, 64);
    drawBike(x, spec.id, 0, false);
    if (colour) {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = colour;
      x.fillRect(c.width - 14, 4, 10, 10);
    }
  }, [spec, colour]);
  return <canvas ref={ref} width={192} height={144} className="h-[54px] w-[72px]" />;
}

/** The showroom: every model (Thủ Đèo's rides), its price, speed; buying one (a licence needed). */
function Showroom({
  guest,
  garage,
  setGarage,
  onRide,
}: {
  guest: boolean;
  garage: Garage;
  setGarage: (g: Garage) => void;
  onRide: (b: OwnBike) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const buy = async (spec: BikeSpec) => {
    setBusy(spec.id);
    setMsg(null);
    const r = await buyBike(spec.id).catch(() => ({ error: "Không mua được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setGarage({ ...garage, bikes: r.bikes });
    setMsg({ ok: true, text: `🎉 Đã mua ${spec.name}! (còn ${r.coins.toLocaleString("vi-VN")} ${BK})` });
  };
  const has = (id: string) => garage.bikes.some((b) => b.model === id);
  // selling one back: half its price (a second tap to be sure)
  const [selling, setSelling] = useState<string | null>(null);
  const sell = async (spec: BikeSpec) => {
    if (selling !== spec.id) return setSelling(spec.id);
    setSelling(null);
    setBusy(spec.id);
    setMsg(null);
    const r = await sellBike(spec.id).catch(() => ({ error: "Chưa bán được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setGarage({ ...garage, bikes: r.bikes });
    setMsg({
      ok: true,
      text: `💰 Đã bán ${spec.name}: +${r.got.toLocaleString("vi-VN")} ${BK} (còn ${r.coins.toLocaleString("vi-VN")} ${BK})`,
    });
  };
  return (
    <div className="space-y-2">
      {guest ? (
        <LoginFirst />
      ) : (
        !garage.license && <p className="text-center text-xs text-amber-300">📝 Cần bằng lái để mua xe: thi ở Trường dạy lái nhé.</p>
      )}
      {garage.bikes.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {garage.bikes.map((b) => {
            const spec = bikeOf(b.model);
            if (!spec) return null;
            return (
              <div key={b.model} className="flex shrink-0 items-center gap-2 rounded-xl bg-emerald-900/40 p-2 ring-1 ring-emerald-500/30">
                <BikeArt spec={spec} colour={b.colour} />
                <div>
                  <p className="text-sm font-semibold">{spec.name}</p>
                  <div className="mt-1 flex gap-1">
                    <button type="button" onClick={() => onRide(b)} className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold">
                      🏍️ Lên xe
                    </button>
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() => sell(spec)}
                      className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold disabled:opacity-40"
                    >
                      {selling === spec.id ? "Bán thật?" : `Bán · ${Math.floor(spec.price / 2).toLocaleString("vi-VN")} ${BK}`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1">
        {SHOWROOM.map((b) => (
          <div key={b.id} className="flex items-center gap-2 rounded-xl bg-white/10 p-2 ring-1 ring-white/10">
            <BikeArt spec={b} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{b.name}</p>
              <p className="text-[10px] text-white/50">{Math.round(b.max * 3.6)} km/h</p>
              <button
                type="button"
                disabled={guest || !garage.license || !!busy || has(b.id)}
                onClick={() => buy(b)}
                className="mt-1 rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-black disabled:opacity-40"
              >
                {has(b.id) ? "Đã có" : busy === b.id ? "…" : b.price ? `${b.price.toLocaleString("vi-VN")} ${BK}` : "Miễn phí"}
              </button>
            </div>
          </div>
        ))}
      </div>
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The garage: a respray for one of my bikes. */
function GarageShop({ guest, garage, setGarage }: { guest: boolean; garage: Garage; setGarage: (g: Garage) => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  if (guest) return <LoginFirst />;
  const bike = garage.bikes.find((b) => b.model === pick) ?? garage.bikes[0];
  const mine = bike ? bikeOf(bike.model) : null;
  if (!mine || !bike) return <p className="py-3 text-sm text-white/60">🏍️ Bạn chưa có xe. Mua ở Showroom rồi mang qua đây độ nhé!</p>;
  const paint = async (c: string) => {
    setBusy(true);
    setMsg(null);
    const r = await paintBike(bike.model, c).catch(() => ({ error: "Không sơn được, thử lại nhé" }));
    setBusy(false);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setGarage({ ...garage, bikes: r.bikes });
    setMsg({ ok: true, text: `🎨 Xong! (còn ${r.coins.toLocaleString("vi-VN")} ${BK})` });
  };
  return (
    <div className="space-y-3">
      {garage.bikes.length > 1 && (
        <div className="flex gap-1 overflow-x-auto">
          {garage.bikes.map((b) => (
            <button
              key={b.model}
              type="button"
              onClick={() => setPick(b.model)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${b.model === bike.model ? "bg-white text-black" : "bg-white/10"}`}
            >
              {bikeOf(b.model)?.name ?? b.model}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <BikeArt spec={mine} colour={bike.colour} />
        <p className="text-sm">
          <b>{mine.name}</b>
          <br />
          <span className="text-white/60">
            Sơn lại: {PAINT_COST} {BK} một lần
          </span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {BIKE_COLOURS.map((c) => (
          <button
            key={c}
            type="button"
            disabled={busy}
            aria-label={`Sơn màu ${c}`}
            onClick={() => paint(c)}
            className={`h-8 w-8 rounded-full ring-2 disabled:opacity-50 ${bike.colour === c ? "ring-white" : "ring-white/20"}`}
            style={{ background: c }}
          />
        ))}
      </div>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The homestay: a room for the night (bá khí), waking up wide awake. */
function Homestay({ guest, wakeOf, onSlept }: { guest: boolean; wakeOf: () => number; onSlept: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (guest) return <LoginFirst />;
  const awake = Math.round(wakeOf() * 100);
  const stay = async () => {
    setBusy(true);
    setMsg(null);
    const r = await stayHomestay().catch(() => ({ error: "Chưa thuê được phòng, thử lại nhé" }));
    setBusy(false);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    onSlept();
  };
  return (
    <div className="space-y-3 text-center">
      <p className="text-sm text-white/70">
        Phòng sạch, nệm êm, ngủ một giấc là tỉnh táo hoàn toàn. Độ tỉnh táo của bạn đang là <b>{awake}%</b>.
      </p>
      <button
        type="button"
        disabled={busy || awake >= 100}
        onClick={stay}
        className="rounded-full bg-violet-600 px-5 py-2.5 font-bold disabled:opacity-50"
      >
        {busy ? "…" : awake >= 100 ? "Bạn đang tỉnh táo rồi" : `🛏️ Thuê phòng ngủ · ${HOMESTAY_PRICE} ${BK}`}
      </button>
      <p className="text-[11px] text-white/40">Không muốn tốn bá khí? Lều ở rừng thông ngủ miễn phí, nằm 5 phút là đầy.</p>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** One of my bikes, for a service panel: its picture, name and a line about it, and the button for the service. */
function ServiceRow({ b, line, warn, action }: { b: OwnBike; line: string; warn?: boolean; action: React.ReactNode }) {
  const spec = bikeOf(b.model);
  if (!spec) return null;
  return (
    <li className="flex items-center gap-2 rounded-xl bg-white/10 p-2 ring-1 ring-white/10">
      <BikeArt spec={spec} colour={b.colour} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{spec.name}</p>
        <p className={`text-[11px] ${warn ? "text-amber-300" : "text-white/60"}`}>{line}</p>
      </div>
      {action}
    </li>
  );
}

/** A paid service to one bike at a time: runs it, then the garage as it is now (or what went wrong). */
function useService(garage: Garage, setGarage: (g: Garage) => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (
    model: string,
    call: () => Promise<{ bikes: OwnBike[]; coins: number } | { error: string }>,
    done: (coins: number) => string,
  ) => {
    setBusy(model);
    setMsg(null);
    const r = await call().catch(() => ({ error: "Chưa làm được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setGarage({ ...garage, bikes: r.bikes });
    setMsg({ ok: true, text: done(r.coins) });
  };
  return { busy, msg, run };
}

/** The filling station: a bike filled up (E10 95-III, no choosing), the litres and the price worked out, rounded down. */
function FuelStation({ guest, garage, setGarage }: { guest: boolean; garage: Garage; setGarage: (g: Garage) => void }) {
  const { busy, msg, run } = useService(garage, setGarage);
  if (guest) return <LoginFirst />;
  const bikes = garage.bikes.filter((b) => needsFuel(b.model));
  return (
    <div className="space-y-2">
      <p className="text-center text-xs text-white/60">
        Xăng {FUEL.name}: {FUEL.price} {BK}/lít · bình {TANK_L} lít · tiền lẻ làm tròn xuống
      </p>
      {bikes.length === 0 ? (
        <p className="py-3 text-center text-sm text-white/60">Bạn chưa có xe chạy xăng.</p>
      ) : (
        <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {bikes.map((b) => {
            const left = fuelOf(b);
            const { litres, cost } = fillUp(left);
            const full = litres < 0.01;
            return (
              <ServiceRow
                key={b.model}
                b={b}
                warn={left <= 0}
                line={`Còn ${fmtLitres(left)}/${TANK_L} lít${full ? " · đầy bình" : ` · đổ ${fmtLitres(litres)} lít`}`}
                action={
                  <button
                    type="button"
                    disabled={!!busy || full}
                    onClick={() =>
                      run(
                        b.model,
                        () => refuel(b.model, left),
                        (coins) => `⛽ Đã đổ ${fmtLitres(litres)} lít, đầy bình! (còn ${coins.toLocaleString("vi-VN")} ${BK})`,
                      )
                    }
                    className="whitespace-nowrap rounded-full bg-gold px-3 py-1.5 text-xs font-bold text-black disabled:opacity-40"
                  >
                    {busy === b.model ? "…" : full ? "Đầy" : `⛽ Đổ đầy · ${cost} ${BK}`}
                  </button>
                }
              />
            );
          })}
        </ul>
      )}
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The car wash: a bike washed clean (it's dirty after DIRTY_KM km, and slower). */
function CarWash({ guest, garage, setGarage }: { guest: boolean; garage: Garage; setGarage: (g: Garage) => void }) {
  const { busy, msg, run } = useService(garage, setGarage);
  if (guest) return <LoginFirst />;
  return (
    <div className="space-y-2">
      <p className="text-center text-xs text-white/60">
        Rửa xe: {WASH_PRICE} {BK} một lần · xe bẩn sau {DIRTY_KM} km, chạy chậm đi 20%
      </p>
      {garage.bikes.length === 0 ? (
        <p className="py-3 text-center text-sm text-white/60">Bạn chưa có xe.</p>
      ) : (
        <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {garage.bikes.map((b) => {
            const clean = dirtOf(b) < 0.05;
            return (
              <ServiceRow
                key={b.model}
                b={b}
                warn={isDirty(b)}
                line={isDirty(b) ? "Bẩn: chạy chậm 20%" : dirtWord(b)}
                action={
                  <button
                    type="button"
                    disabled={!!busy || clean}
                    onClick={() =>
                      run(
                        b.model,
                        () => washBike(b.model),
                        (coins) => `🧽 Xe sạch bong! (còn ${coins.toLocaleString("vi-VN")} ${BK})`,
                      )
                    }
                    className="whitespace-nowrap rounded-full bg-sky-600 px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                  >
                    {busy === b.model ? "…" : `🧽 Rửa · ${WASH_PRICE} ${BK}`}
                  </button>
                }
              />
            );
          })}
        </ul>
      )}
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The garage's oil changes: due every OIL_KM km (due, the bike won't go). */
function OilChange({ garage, setGarage }: { garage: Garage; setGarage: (g: Garage) => void }) {
  const { busy, msg, run } = useService(garage, setGarage);
  // (pedalled, wheeled or electric: no oil)
  const bikes = garage.bikes.filter((b) => needsOil(b.model));
  if (bikes.length === 0) return null;
  return (
    <div className="space-y-2 border-t border-white/10 pt-3">
      <p className="text-xs font-semibold text-white/70">
        🛢️ Thay dầu: {OIL_PRICE} {BK} · mỗi {OIL_KM} km (đến hạn mà chưa thay thì xe không đi được)
      </p>
      <ul className="space-y-2">
        {bikes.map((b) => {
          const fresh = oilOf(b) < 0.05;
          return (
            <ServiceRow
              key={b.model}
              b={b}
              warn={oilDue(b)}
              line={oilDue(b) ? "Đến hạn thay dầu!" : `Còn ${fmtKm(OIL_KM - oilOf(b))} km tới hạn`}
              action={
                <button
                  type="button"
                  disabled={!!busy || fresh}
                  onClick={() =>
                    run(
                      b.model,
                      () => changeOil(b.model),
                      (coins) => `🛢️ Đã thay dầu! (còn ${coins.toLocaleString("vi-VN")} ${BK})`,
                    )
                  }
                  className="whitespace-nowrap rounded-full bg-amber-500 px-3 py-1.5 text-xs font-bold text-black disabled:opacity-40"
                >
                  {busy === b.model ? "…" : fresh ? "Dầu mới" : `🛢️ Thay · ${OIL_PRICE} ${BK}`}
                </button>
              }
            />
          );
        })}
      </ul>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The driving school: how to ride, and the licence test (three questions). */
function School({ guest, garage, setGarage }: { guest: boolean; garage: Garage; setGarage: (g: Garage) => void }) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    const r = await passLicense(answers).catch(() => ({ error: "Không nộp được, thử lại nhé" }));
    setBusy(false);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setGarage({ ...garage, license: true });
    setMsg({ ok: true, text: "🎉 Chúc mừng! Bạn đã có bằng lái, giờ mua xe ở Showroom được rồi." });
  };
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-xl bg-white/5 p-3 text-white/80">
        <p className="font-semibold">📘 Cách lái</p>
        <p>Cần gạt (hoặc W/S): lên để ga, xuống để phanh/lùi; trái/phải (A/D) để rẽ. Đâm tường là mất đà. Bấm 🛑 Xuống xe để xuống.</p>
      </div>
      {guest ? (
        <LoginFirst />
      ) : garage.license ? (
        <p className="text-emerald-300">🪪 Bạn đã có bằng lái.</p>
      ) : (
        <div className="space-y-2">
          <p className="font-semibold">📝 Thi bằng lái (đúng cả 3 câu)</p>
          {LICENSE_QUIZ.map((q, i) => (
            <div key={i}>
              <p className="text-white/80">
                {i + 1}. {q.q}
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {q.options.map((o, j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setAnswers((a) => Object.assign([...a], { [i]: j }))}
                    className={`rounded-full px-3 py-1 text-xs ring-1 ${answers[i] === j ? "bg-ember ring-white/70" : "bg-white/10 ring-white/15"}`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            disabled={busy || LICENSE_QUIZ.some((_, i) => answers[i] === undefined)}
            onClick={submit}
            className="w-full rounded-full bg-ember py-2 font-bold disabled:opacity-50"
          >
            {busy ? "Đang chấm…" : "Nộp bài"}
          </button>
        </div>
      )}
      {msg && <p className={msg.ok ? "text-emerald-300" : "text-red-400"}>{msg.text}</p>}
    </div>
  );
}

export function BuildingPanel({
  id,
  guest,
  owners,
  homes,
  mine,
  online,
  hungerOf,
  wakeOf,
  onSlept,
  onEffect,
  onQuest,
  onBag,
  garage,
  setGarage,
  onRide,
  onPhoto,
  onSing,
  close,
}: {
  id: BuildingId | StallId;
  guest: boolean;
  owners: Record<number, string>;
  homes: Record<number, Home>;
  mine: number | null;
  /** who's in town now (the clubhouse shows them) */
  online?: Set<string>;
  hungerOf: () => number;
  wakeOf: () => number;
  /** a night at the homestay: wide awake */
  onSlept: () => void;
  onEffect: (e: Effect | null, food: number) => void;
  onQuest: (n: number, name: string) => void;
  onBag: (shop: string, item: string) => void;
  garage: Garage;
  setGarage: (g: Garage) => void;
  onRide: (b: OwnBike) => void;
  onPhoto: () => void;
  onSing: () => void;
  close: () => void;
}) {
  // (a building, or one of the funfair's stalls)
  const b = BUILDINGS[id as BuildingId] ?? STALLS.find((x) => x.id === id)!;
  const body = SHOPS[id] ? (
    <Shop id={id} guest={guest} hungerOf={hungerOf} onEffect={onEffect} onQuest={onQuest} onBag={onBag} />
  ) : id === "showroom" ? (
    <Showroom guest={guest} garage={garage} setGarage={setGarage} onRide={onRide} />
  ) : id === "post" ? (
    <PostOffice guest={guest} />
  ) : id === "gear" ? (
    <GearShop guest={guest} />
  ) : id === "club" ? (
    <Clubhouse online={online ?? new Set()} />
  ) : id === "arcade" ? (
    <Arcade />
  ) : id === "police" ? (
    <p className="py-3 text-center text-sm text-white/80">
      🚓 Chúng tôi luôn ở đây để đảm bảo an ninh cho thành phố này. Chúc bạn một ngày bình an!
    </p>
  ) : id === "homestay" ? (
    <Homestay guest={guest} wakeOf={wakeOf} onSlept={onSlept} />
  ) : id === "garage" ? (
    <div className="space-y-3">
      <GarageShop guest={guest} garage={garage} setGarage={setGarage} />
      {!guest && <OilChange garage={garage} setGarage={setGarage} />}
    </div>
  ) : id === "fuel" ? (
    <FuelStation guest={guest} garage={garage} setGarage={setGarage} />
  ) : id === "wash" ? (
    <CarWash guest={guest} garage={garage} setGarage={setGarage} />
  ) : id === "school" ? (
    <School guest={guest} garage={garage} setGarage={setGarage} />
  ) : id === "photo" ? (
    <div className="space-y-2 py-2 text-center text-sm">
      <p className="text-white/70">Chụp một tấm ảnh thành phố từ góc máy của bạn, lưu về máy làm kỷ niệm.</p>
      <button type="button" onClick={onPhoto} className="rounded-full bg-ember px-5 py-2 font-bold">
        📸 Chụp ảnh
      </button>
    </div>
  ) : id === "karaoke" ? (
    <div className="space-y-2 py-2 text-center text-sm">
      <p className="text-white/70">Hát một bài cho cả thành phố nghe (bong bóng 🎤 hiện trên đầu bạn).</p>
      <button type="button" onClick={onSing} className="rounded-full bg-pink-600 px-5 py-2 font-bold">
        🎤 Hát một bài
      </button>
    </div>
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
