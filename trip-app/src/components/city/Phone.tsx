"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { myCoins } from "@/app/actions/city";
import { BK } from "@/lib/moto-shop";
import { login } from "@/app/actions/account";
import { useFormAction } from "@/components/forms/useFormAction";

// The phone in the city: a mock-up for now (no app does anything yet), opened from the button above Run.

type App = "call" | "chat" | "food";

const APPS: { id: App; icon: string; name: string; bg: string }[] = [
  { id: "call", icon: "📞", name: "Gọi", bg: "from-emerald-400 to-green-600" },
  { id: "chat", icon: "💬", name: "Nhắn tin", bg: "from-sky-400 to-blue-600" },
  { id: "food", icon: "🍜", name: "Đặt đồ ăn", bg: "from-rose-400 to-red-600" },
];

/** The quests (a mock list: none can be done yet), with what each pays into the wallet. */
const QUESTS = [
  { icon: "🍜", name: "Ăn một bát phở", hint: "Ghé Quán phở, chào chủ quán", reward: 5 },
  { icon: "☕", name: "Cà phê buổi sáng", hint: "Ghé tiệm cà phê", reward: 5 },
  { icon: "🪑", name: "Ngắm biển đảo", hint: "Ngồi ghế bên bờ biển", reward: 10 },
  { icon: "🎡", name: "Dạo khu vui chơi", hint: "Gặp bạn gấu ở cổng", reward: 10 },
  { icon: "⛺", name: "Cắm trại trong rừng thông", hint: "Tìm khu lều trại", reward: 15 },
  { icon: "🏁", name: "Chạy một vòng trường đua", hint: "Gặp trọng tài ở vạch xuất phát", reward: 20 },
  { icon: "🛵", name: "Giao một đơn đồ ăn", hint: "Nhận đơn ở app Đặt đồ ăn", reward: 25 },
];

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
const FOOD = [
  { icon: "🍜", name: "Quán phở" },
  { icon: "☕", name: "Cà phê" },
  { icon: "🛒", name: "Tạp hoá" },
  { icon: "🍢", name: "Ăn vặt" },
];

/** The screen of one app: a header with the way back, then its (mock) face. */
function AppScreen({ app, back }: { app: App; back: () => void }) {
  const a = APPS.find((x) => x.id === app)!;
  return (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-2 bg-gradient-to-r ${a.bg} px-3 py-2`}>
        <button type="button" onClick={back} aria-label="Quay lại" className="text-xl leading-none font-bold">
          ‹
        </button>
        <span className="text-sm font-bold">
          {a.icon} {a.name}
        </span>
      </div>
      <div className="flex-1 overflow-hidden p-3">
        {app === "call" && (
          <div className="flex h-full flex-col items-center justify-between">
            <p className="h-6 text-lg tracking-widest text-white/50">Nhập số</p>
            <div className="grid grid-cols-3 gap-2">
              {KEYS.map((k) => (
                <span key={k} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-base font-semibold">
                  {k}
                </span>
              ))}
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-lg">📞</span>
          </div>
        )}
        {app === "chat" && (
          <div className="flex h-full flex-col gap-2">
            <div className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/40">🔍 Tìm người</div>
            <div className="flex flex-1 flex-col items-center justify-center gap-1 text-center text-white/50">
              <span className="text-3xl">💬</span>
              <p className="text-xs">Chưa có tin nhắn</p>
            </div>
          </div>
        )}
        {app === "food" && (
          <div className="flex h-full flex-col gap-2">
            <div className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/40">🔍 Hôm nay ăn gì?</div>
            <div className="grid grid-cols-2 gap-2">
              {FOOD.map((f) => (
                <div key={f.name} className="rounded-xl bg-white/10 py-2 text-center text-xs font-semibold">
                  <div className="text-2xl">{f.icon}</div>
                  {f.name}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="pb-1 text-center text-[10px] text-white/40">Sắp ra mắt</p>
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
export function Phone({ time, guest, close }: { time: string; /** a guest: locked, asks to log in */ guest?: boolean; close: () => void }) {
  // my bá khí, fresh each time the phone comes out (a member's: a guest's phone is locked)
  const [coins, setCoins] = useState<number | null>(null);
  useEffect(() => {
    if (guest) return;
    let live = true;
    myCoins()
      .then((c) => live && setCoins(c))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [guest]);
  const [app, setApp] = useState<App | null>(null);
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
          ) : app ? (
            <AppScreen app={app} back={() => setApp(null)} />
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
              <div className="grid grid-cols-3 gap-1">
                {APPS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setApp(a.id)}
                    className="flex flex-col items-center gap-1 active:scale-95"
                  >
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${a.bg} text-xl shadow-md`}>
                      {a.icon}
                    </span>
                    <span className="whitespace-nowrap text-[9px] font-semibold">{a.name}</span>
                  </button>
                ))}
              </div>
              {/* the quests, each with its reward */}
              <div>
                <p className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                  <span>🎯 Nhiệm vụ</span>
                  <span className="font-normal text-white/40">0/{QUESTS.length}</span>
                </p>
                <ul className="space-y-1.5">
                  {QUESTS.map((q) => (
                    <li key={q.name} className="flex items-center gap-1.5 rounded-xl bg-white/[0.07] px-1.5 py-1.5 ring-1 ring-white/5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm">{q.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] leading-tight font-semibold">{q.name}</span>
                        <span className="block text-[9px] leading-tight text-white/45">{q.hint}</span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        +{q.reward} {BK}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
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
