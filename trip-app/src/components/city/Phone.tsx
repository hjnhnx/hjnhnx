"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { myCoins, myProgress, orderFood, phoneContacts } from "@/app/actions/city";
import { QuestsApp, waiting, type Claimed } from "./Quests";
import type { FoodOrder } from "@/lib/db/city";
import { BK } from "@/lib/moto-shop";
import { login } from "@/app/actions/account";
import { useFormAction } from "@/components/forms/useFormAction";
import { QUESTS } from "@/lib/city/quests";
import { SHIP_FEE, SHOPS } from "@/lib/city/shops";
import { canEat } from "@/lib/city/rules";
import { BUILDINGS } from "@/lib/city/world";
import type { Dm } from "./presence";

// The phone in the city: the bá khí wallet, today's quests (done or not), and three apps: calling (ringing a member
// over to me), messages (private, between two members in town), and ordering food (delivered at once, as if bought at
// the shop). A guest's phone asks to log in.

type App = "call" | "chat" | "food" | "quests";

const APPS: { id: App; icon: string; name: string; bg: string }[] = [
  { id: "call", icon: "📞", name: "Gọi", bg: "from-emerald-400 to-green-600" },
  { id: "chat", icon: "💬", name: "Nhắn tin", bg: "from-sky-400 to-blue-600" },
  { id: "food", icon: "🍜", name: "Đặt đồ ăn", bg: "from-rose-400 to-red-600" },
  { id: "quests", icon: "🎯", name: "Nhiệm vụ", bg: "from-amber-300 to-orange-600" },
];

export type PhoneTown = {
  me: string | null;
  /** who's in town now (their ids) */
  online: Set<string>;
  dms: Dm[];
  sendDm: (to: string, name: string, text: string) => void;
  ring: (to: string) => void;
  /** when I last looked at my messages (ms): newer ones are unread */
  seenAt: number;
  onSeen: () => void;
};

/** The members, fetched once the phone needs them. */
function useContacts() {
  const [list, setList] = useState<{ id: string; name: string }[] | null>(null);
  useEffect(() => {
    let live = true;
    phoneContacts()
      .then((l) => live && setList(l))
      .catch(() => live && setList([]));
    return () => {
      live = false;
    };
  }, []);
  return list;
}

function Header({ app, back, title }: { app: App; back: () => void; title?: string }) {
  const a = APPS.find((x) => x.id === app)!;
  return (
    <div className={`flex items-center gap-2 bg-gradient-to-r ${a.bg} px-3 py-2`}>
      <button type="button" onClick={back} aria-label="Quay lại" className="text-xl leading-none font-bold">
        ‹
      </button>
      <span className="truncate text-sm font-bold">{title ?? `${a.icon} ${a.name}`}</span>
    </div>
  );
}

/** Calling: every member, the ones in town first (green); ringing one asks them over to where I am. */
function CallApp({ town, back }: { town: PhoneTown; back: () => void }) {
  const contacts = useContacts();
  const [rang, setRang] = useState<string | null>(null);
  const sorted = useMemo(
    () => (contacts ?? []).filter((c) => c.id !== town.me).sort((a, b) => Number(town.online.has(b.id)) - Number(town.online.has(a.id))),
    [contacts, town.online, town.me],
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header app="call" back={back} />
      <p className="px-3 pt-2 text-[10px] text-white/50">Gọi một người đang trong thành phố: họ nhận là tới ngay chỗ bạn.</p>
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2 [scrollbar-width:none]">
        {!contacts && <li className="text-center text-xs text-white/50">Đang tải danh bạ…</li>}
        {sorted.map((c) => {
          const on = town.online.has(c.id);
          return (
            <li key={c.id} className="flex items-center gap-2 rounded-xl bg-white/[0.07] px-2 py-1.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${on ? "bg-emerald-400" : "bg-white/20"}`} />
              <span className="min-w-0 flex-1 truncate text-xs">{c.name}</span>
              <button
                type="button"
                disabled={!on || rang === c.id}
                onClick={() => {
                  town.ring(c.id);
                  setRang(c.id);
                }}
                className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold disabled:opacity-30"
              >
                {rang === c.id ? "Đang gọi…" : "📞 Gọi"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Messages: the conversations (newest first); one opened, its lines and a box to write in. */
function ChatApp({ town, back }: { town: PhoneTown; back: () => void }) {
  const contacts = useContacts();
  const [withId, setWithId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const listEnd = useRef<HTMLDivElement>(null);
  const convos = useMemo(() => {
    const last = new Map<string, Dm>();
    for (const m of town.dms) last.set(m.with, m);
    return [...last.values()].sort((a, b) => b.at - a.at);
  }, [town.dms]);
  const lines = withId ? town.dms.filter((m) => m.with === withId) : [];
  useEffect(() => {
    listEnd.current?.scrollIntoView({ block: "end" });
  }, [lines.length]);
  // messages that come in while this app is open are read here, not left as unread
  const { dms, seenAt, onSeen } = town;
  useEffect(() => {
    if (dms.some((m) => !m.mine && m.at > seenAt)) onSeen();
  }, [dms, seenAt, onSeen]);
  const nameOf = (id: string) => contacts?.find((c) => c.id === id)?.name ?? town.dms.find((m) => m.with === id && !m.mine)?.name ?? "…";
  if (withId) {
    const on = town.online.has(withId);
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <Header app="chat" back={() => setWithId(null)} title={`${on ? "🟢" : "⚪"} ${nameOf(withId)}`} />
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2 [scrollbar-width:none]">
          {lines.length === 0 && <p className="text-center text-[11px] text-white/40">Chưa có tin nhắn nào.</p>}
          {lines.map((m, i) => (
            <div key={i} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
              <p
                className={`max-w-[80%] rounded-2xl px-2.5 py-1 text-[11px] ${m.mine ? "bg-sky-600" : "bg-white/10"} ${m.fail ? "opacity-50" : ""}`}
              >
                {m.text}
                {m.fail && <span className="block text-[9px] text-red-300">Không gửi được (người đó không online)</span>}
              </p>
            </div>
          ))}
          <div ref={listEnd} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            town.sendDm(withId, nameOf(withId), text);
            setText("");
          }}
          className="flex gap-1 p-2"
        >
          <input
            value={text}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            placeholder={on ? "Nhắn tin…" : "Người này đang không online"}
            className="min-w-0 flex-1 rounded-full bg-white/10 px-3 py-1.5 text-xs outline-none ring-1 ring-white/15"
          />
          <button type="submit" className="rounded-full bg-sky-600 px-3 text-xs font-bold">
            Gửi
          </button>
        </form>
      </div>
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header app="chat" back={back} />
      <div className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-width:none]">
        {convos.length > 0 && <p className="mb-1 text-[10px] font-semibold text-white/50">Gần đây</p>}
        <ul className="space-y-1">
          {convos.map((m) => (
            <li key={m.with}>
              <button
                type="button"
                onClick={() => setWithId(m.with)}
                className="flex w-full items-center gap-2 rounded-xl bg-white/[0.07] px-2 py-1.5 text-left"
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${town.online.has(m.with) ? "bg-emerald-400" : "bg-white/20"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{nameOf(m.with)}</span>
                  <span className="block truncate text-[10px] text-white/50">
                    {m.mine ? "Bạn: " : ""}
                    {m.text}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mb-1 mt-2 text-[10px] font-semibold text-white/50">Danh bạ</p>
        <ul className="space-y-1">
          {!contacts && <li className="text-center text-xs text-white/50">Đang tải…</li>}
          {(contacts ?? [])
            .filter((c) => c.id !== town.me)
            .sort((a, b) => Number(town.online.has(b.id)) - Number(town.online.has(a.id)))
            .map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setWithId(c.id)}
                  className="flex w-full items-center gap-2 rounded-xl px-2 py-1 text-left text-xs"
                >
                  <span className={`h-2 w-2 shrink-0 rounded-full ${town.online.has(c.id) ? "bg-emerald-400" : "bg-white/20"}`} />
                  {c.name}
                </button>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

/** Ordering food: the phở shop's, the café's and the grocery's menus, delivered at once (paid as at the shop). */
function FoodApp({
  back,
  hungerOf,
  hasOrder,
  onOrdered,
}: {
  back: () => void;
  hungerOf: () => number;
  /** an order on its way already (one at a time) */
  hasOrder: boolean;
  onOrdered: (o: FoodOrder) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const order = async (shop: string, item: string) => {
    setBusy(item);
    setMsg(null);
    const r = await orderFood(shop, item).catch(() => ({ error: "Không đặt được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    onOrdered(r.order);
    setMsg({ ok: true, text: `🛵 Đã đặt! Shipper đang tới quán lấy hàng (còn ${r.coins.toLocaleString("vi-VN")} ${BK})` });
  };
  const full = !canEat(hungerOf());
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header app="food" back={back} />
      {full && <p className="px-2 pt-1 text-center text-[10px] text-amber-300">🍗 Bạn đang no, đói bớt chút rồi hãy đặt nhé.</p>}
      <p className="px-2 pt-1 text-center text-[10px] text-white/50">
        🛵 Giá đã gồm {SHIP_FEE} {BK} phí ship
      </p>
      {hasOrder && (
        <p className="px-2 pt-1 text-center text-[10px] text-sky-300">🛵 Đang có một đơn chờ giao, nhận xong rồi đặt tiếp nhé.</p>
      )}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2 [scrollbar-width:none]">
        {(["pho", "cafe", "grocery"] as const).map((shop) => (
          <div key={shop}>
            <p className="mb-1 text-[10px] font-semibold text-white/50">
              {BUILDINGS[shop].icon} {BUILDINGS[shop].name}
            </p>
            <ul className="space-y-1">
              {(SHOPS[shop] ?? [])
                .filter((it) => it.food > 0 || it.effect)
                .map((it) => (
                  <li key={it.id} className="flex items-center gap-2 rounded-xl bg-white/[0.07] px-2 py-1">
                    <span>{it.icon}</span>
                    <span className="min-w-0 flex-1 truncate text-[11px]">
                      {it.name}
                      {it.food > 0 && <span className="ml-1 text-[10px] text-emerald-300">🍗 +{Math.round(it.food * 100)}%</span>}
                    </span>
                    <button
                      type="button"
                      disabled={!!busy || hasOrder || (full && it.food > 0)}
                      onClick={() => order(shop, it.id)}
                      className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold disabled:opacity-40"
                    >
                      {busy === it.id ? "…" : `${it.price + SHIP_FEE} ${BK}`}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {msg && <p className={`px-2 pb-1 text-center text-[10px] ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** A guest's phone: logging in, right here (back into the city as themselves); signing up is a page of its own. */
function PhoneLogin() {
  const { state, pending, onSubmit } = useFormAction(login);
  const field =
    "w-full rounded-xl bg-white/10 px-3 py-2 text-sm outline-none ring-1 ring-white/15 placeholder:text-white/35 focus:ring-ember";
  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col justify-center gap-2.5 overflow-y-auto px-4 py-3">
      <div className="text-center">
        <span className="text-3xl">🔐</span>
        <p className="text-sm font-bold">Đăng nhập</p>
        <p className="text-[10px] text-white/50">Có nhân vật, ô đất riêng, ví bá khí và nhiệm vụ.</p>
      </div>
      <input type="hidden" name="next" value="/game/city" />
      <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Số điện thoại" required className={field} />
      <input name="password" type="password" autoComplete="current-password" placeholder="Mật khẩu" required className={field} />
      {state.error && <p className="text-center text-[11px] text-red-400">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-ember py-2 text-sm font-bold active:scale-95 disabled:opacity-60">
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
      <p className="text-center text-[11px] text-white/50">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="font-semibold text-ember">
          Đăng ký
        </Link>
      </p>
    </form>
  );
}

/** The phone itself, in the middle of the screen; a tap outside (or its home bar) puts it away. */
export function Phone({
  time,
  guest,
  close,
  town,
  hungerOf,
  hasOrder,
  onOrdered,
  onClaimed,
  onTitle,
}: {
  time: ReactNode;
  /** a guest: locked, asks to log in */
  guest?: boolean;
  close: () => void;
  town: PhoneTown;
  hungerOf: () => number;
  hasOrder: boolean;
  onOrdered: (o: FoodOrder) => void;
  onClaimed: (c: Claimed) => void;
  onTitle: (t: string | null) => void;
}) {
  // my bá khí and today's quests, fresh each time the phone comes out (a member's: a guest's phone is locked)
  const [coins, setCoins] = useState<number | null>(null);
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof myProgress>> | null>(null);
  useEffect(() => {
    if (guest) return;
    let live = true;
    myCoins()
      .then((c) => live && setCoins(c))
      .catch(() => {});
    myProgress()
      .then((q) => live && setProgress(q))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [guest]);
  const [app, setApp] = useState<App | null>(null);
  const unread = town.dms.filter((m) => !m.mine && m.at > town.seenAt).length;
  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-black/50" onClick={close}>
      <div
        role="dialog"
        aria-label="Điện thoại"
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-[min(88vh,560px)] aspect-[10/17] flex-col overflow-hidden rounded-[2rem] bg-zinc-900 p-2 shadow-2xl shadow-black/60 ring-4 ring-zinc-700"
      >
        <div className="relative flex flex-1 flex-col overflow-hidden rounded-[1.6rem] bg-gradient-to-b from-indigo-950 via-zinc-900 to-black">
          {/* the status bar and the notch */}
          <div className="relative flex items-center justify-between px-4 pt-1.5 text-[10px] font-semibold">
            <span>{time}</span>
            <span className="absolute left-1/2 top-1 h-4 w-16 -translate-x-1/2 rounded-full bg-black" />
            <span>📶 🔋</span>
          </div>
          {guest ? (
            <PhoneLogin />
          ) : app === "call" ? (
            <CallApp town={town} back={() => setApp(null)} />
          ) : app === "chat" ? (
            <ChatApp town={town} back={() => setApp(null)} />
          ) : app === "quests" ? (
            <QuestsApp
              back={() => setApp(null)}
              onClaimed={(c) => {
                setCoins((x) => (x === null ? x : x + c.coins));
                onClaimed(c);
              }}
              onTitle={onTitle}
            />
          ) : app === "food" ? (
            <FoodApp back={() => setApp(null)} hungerOf={hungerOf} hasOrder={hasOrder} onOrdered={onOrdered} />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 pb-2 pt-3 [scrollbar-width:none]">
              {/* the wallet */}
              <div className="rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-500 to-orange-600 p-3 text-black shadow-lg">
                <p className="text-[10px] font-bold tracking-wide uppercase opacity-70">💰 Ví bá khí</p>
                <p className="text-[10px] opacity-70">Số dư</p>
                <p className="text-xl font-black">
                  {BK} {coins === null ? "…" : coins.toLocaleString("vi-VN")}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {APPS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      if (a.id === "chat") town.onSeen();
                      setApp(a.id);
                    }}
                    className="relative flex flex-col items-center gap-1 active:scale-95"
                  >
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${a.bg} text-xl shadow-md`}>
                      {a.icon}
                    </span>
                    {a.id === "chat" && unread > 0 && (
                      <span className="absolute -top-1 right-3 rounded-full bg-red-500 px-1 text-[9px] font-bold">
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                    <span className="whitespace-nowrap text-[9px] font-semibold">{a.name}</span>
                  </button>
                ))}
              </div>
              {/* the quests, in short: today's done, the system's milestones waiting (the app has the rest) */}
              <button
                type="button"
                onClick={() => setApp("quests")}
                className="flex items-center gap-2 rounded-2xl bg-white/[0.08] p-2.5 text-left ring-1 ring-white/10 active:scale-[0.98]"
              >
                <span className="text-2xl">🎯</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold">Nhiệm vụ</span>
                  <span className="block text-[10px] text-white/60">
                    Hôm nay {progress ? progress.done.length : "…"}/{QUESTS.length}
                    {progress && waiting(progress) > 0 ? ` · ${waiting(progress)} mốc chờ nhận 🎁` : ""}
                  </span>
                </span>
                <span className="text-white/40">›</span>
              </button>
            </div>
          )}
          {/* the home bar: back home, or (at home) away */}
          <button
            type="button"
            aria-label={app ? "Về màn hình chính" : "Cất điện thoại"}
            onClick={() => (app ? setApp(null) : close())}
            className="mx-auto mb-1.5 mt-1 h-1.5 w-24 shrink-0 rounded-full bg-white/60"
          />
        </div>
      </div>
    </div>
  );
}
