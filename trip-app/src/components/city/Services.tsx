"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buyGear, clubInfo, myGear, postLetters, postWish } from "@/app/actions/city";
import { GEAR_GRADES, GEAR_LAP_MS, GEAR_SLOTS, gearPoints, type Gear } from "@/lib/city/vehicles";
import { BK } from "@/lib/moto-shop";
import { SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";

// More of the town's buildings, inside: the post office (invitations from who wants to go where this weekend), the gear
// shop (protective gear: points, a lap of the race track quicker), the clubhouse (the group's own: its members, its
// best, its tours) and the arcade (the app's games).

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

const fmtDay = (iso: string) => (iso ? new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) : "");
/** "A", "A và B", "A và 2 người khác". */
const whoSay = (names: string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : names.length === 2
      ? `${names[0]} và ${names[1]}`
      : `${names[0]} và ${names.length - 1} người khác`;

type Letters = Awaited<ReturnType<typeof postLetters>>;

/** The post office: a letter for each place someone wants to go this weekend (join them), the tours coming up, and one's own. */
export function PostOffice({ guest }: { guest: boolean }) {
  const [data, setData] = useState<Letters | null>(null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [mine, setMine] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const load = () =>
    postLetters()
      .then(setData)
      .catch(() => setErr(true));
  useEffect(() => {
    if (guest) return;
    let live = true;
    postLetters()
      .then((d) => live && setData(d))
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, [guest]);
  if (guest) return <LoginFirst />;
  if (err) return <p className="py-4 text-center text-sm text-red-400">Không tải được thư, thử lại sau nhé.</p>;
  if (!data) return <p className="py-4 text-center text-sm text-white/60">Đang lấy thư…</p>;
  const go = async (place: string, key: string) => {
    setBusy(key);
    setMsg(null);
    const r = await postWish(place, key !== "mine").catch(() => ({ error: "Chưa gửi được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setMsg({ ok: true, text: `🗺️ Bạn cũng muốn đi ${place} rồi! Mọi người sẽ nhận được tin.` });
    setMine("");
    load();
  };
  const letters = data.wishes.filter((w) => w.names.length > 0);
  const own = data.wishes.filter((w) => w.mine);
  return (
    <div className="space-y-3">
      {letters.length === 0 && data.tours.length === 0 && (
        <p className="text-center text-sm text-white/60">📭 Chưa có thư mời nào. Gửi thư đầu tiên ở dưới nhé!</p>
      )}
      {letters.length > 0 && (
        <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
          {letters.map((w) => (
            <li key={w.key} className="rounded-xl bg-amber-50 p-3 text-zinc-900 shadow ring-1 ring-amber-200">
              <p className="text-[10px] font-bold text-amber-700">✉️ THƯ MỜI CUỐI TUẦN</p>
              <p className="text-sm">
                <b>{whoSay(w.names)}</b> muốn đi <b>{w.place}</b> cuối tuần này, mời bạn tham gia!
              </p>
              <div className="mt-1.5 text-right">
                {w.mine ? (
                  <span className="text-xs font-semibold text-emerald-700">✅ Bạn cũng muốn đi</span>
                ) : (
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => go(w.place, w.key)}
                    className="rounded-full bg-ember px-3 py-1 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {busy === w.key ? "…" : "🙋 Cùng đi"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {data.tours.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-white/60">📅 Tour sắp khởi hành</p>
          {data.tours.map((t) => (
            <Link key={t.id} href={`/tours/${t.id}`} className="flex justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate">
                {t.name} <span className="text-white/50">· {t.location}</span>
              </span>
              <span className="whitespace-nowrap text-xs text-white/50">{fmtDay(t.startDate)}</span>
            </Link>
          ))}
        </div>
      )}
      {/* one's own letter: where one wants to go */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (mine.trim()) go(mine.trim(), "mine");
        }}
        className="space-y-1 border-t border-white/10 pt-3"
      >
        <p className="text-xs font-semibold text-white/60">
          ✍️ Gửi thư mời: cuối tuần này bạn muốn đi đâu?
          {own.length > 0 && <span className="font-normal"> (bạn đang muốn đi: {own.map((w) => w.place).join(", ")})</span>}
        </p>
        <div className="flex gap-2">
          <input
            value={mine}
            maxLength={60}
            onChange={(e) => setMine(e.target.value)}
            placeholder="Ví dụ: Tà Xùa, Mộc Châu…"
            className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-sm outline-none ring-1 ring-white/15 focus:ring-ember"
          />
          <button
            type="submit"
            disabled={!!busy || !mine.trim()}
            className="rounded-xl bg-ember px-3 text-sm font-bold disabled:opacity-50"
          >
            Gửi
          </button>
        </div>
      </form>
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The gear shop: four pieces in three grades; the points, and what they take off a lap of the race track. */
export function GearShop({ guest }: { guest: boolean }) {
  const [gear, setGear] = useState<Gear | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (guest) return;
    let live = true;
    myGear()
      .then((g) => live && setGear(g))
      .catch(() => live && setGear({}));
    return () => {
      live = false;
    };
  }, [guest]);
  if (guest) return <LoginFirst />;
  if (!gear) return <p className="py-4 text-center text-sm text-white/60">Đang tải…</p>;
  const points = gearPoints(gear);
  const buy = async (slot: string, grade: number) => {
    setBusy(`${slot}${grade}`);
    setMsg(null);
    const r = await buyGear(slot, grade).catch(() => ({ error: "Chưa mua được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setGear(r.gear);
    setMsg({ ok: true, text: `🛡️ Đã trang bị! (còn ${r.coins.toLocaleString("vi-VN")} ${BK})` });
  };
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white/10 p-3 text-center">
        <p className="text-2xl font-black text-gold">🛡️ {points}/100 điểm bảo hộ</p>
        <p className="text-xs text-white/70">
          Mỗi vòng đua nhanh hơn {((points * GEAR_LAP_MS) / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} giây
        </p>
      </div>
      <ul className="space-y-2">
        {GEAR_SLOTS.map((s) => {
          const now = gear[s.id] ?? 0;
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 p-2">
              <span className="w-28 text-sm font-semibold">
                {s.icon} {s.name}
              </span>
              <span className="flex flex-1 flex-wrap justify-end gap-1">
                {GEAR_GRADES.map((g) => (
                  <button
                    key={g.grade}
                    type="button"
                    disabled={!!busy || now >= g.grade}
                    onClick={() => buy(s.id, g.grade)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold disabled:opacity-60 ${
                      now === g.grade ? "bg-emerald-600" : now > g.grade ? "bg-white/5 text-white/40" : "bg-white/15"
                    }`}
                  >
                    {now === g.grade ? `✓ ${g.name}` : `${g.name} +${g.points}đ · ${g.price} ${BK}`}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      {msg && <p className={`text-center text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}

/** The clubhouse: the members (who's in town now), the race track's best, the latest tours, the homes built. */
export function Clubhouse({ online }: { online: Set<string> }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof clubInfo>> | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    clubInfo()
      .then((d) => live && setData(d))
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, []);
  if (err) return <p className="py-4 text-center text-sm text-red-400">Không tải được, thử lại sau nhé.</p>;
  if (!data) return <p className="py-4 text-center text-sm text-white/60">Đang mở cửa…</p>;
  const here = data.members.filter((m) => online.has(m.id));
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-white/60">
          👥 Thành viên · {data.members.length} người · {here.length} đang trong thành phố
        </p>
        <ul className="max-h-40 space-y-0.5 overflow-y-auto pr-1 text-sm">
          {[...here, ...data.members.filter((m) => !online.has(m.id))].map((m) => (
            <li key={m.id} className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${online.has(m.id) ? "bg-emerald-400" : "bg-white/20"}`} />
              {m.name}
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-xs font-semibold text-white/60">🏁 Top trường đua</p>
          {data.board.length === 0 ? (
            <p className="text-sm text-white/50">Chưa ai chạy.</p>
          ) : (
            <ol className="text-sm">
              {data.board.map((r, i) => (
                <li key={i}>
                  {["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`} {r.name} · {(r.ms / 1000).toFixed(2)}s
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <p className="text-xs font-semibold text-white/60">🗺️ Tour gần đây</p>
          {data.tours.map((t) => (
            <Link key={t.id} href={`/tours/${t.id}`} className="block truncate text-sm underline-offset-2 hover:underline">
              {t.name} <span className="text-white/50">· {fmtDay(t.startDate)}</span>
            </Link>
          ))}
        </div>
        <p className="text-xs text-white/60">🏠 {data.homes} ngôi nhà đã mọc lên trong thành phố</p>
      </div>
    </div>
  );
}

/** The arcade: the way into the app's games (their own names and lines; not Thủ Đèo, kept out of the town). */
const GAMES = (Object.entries(SOLO_GAMES) as [SoloGameId, (typeof SOLO_GAMES)[SoloGameId]][])
  .filter(([id]) => id !== "thudeo")
  .map(([, g]) => ({ href: g.url, icon: g.icon, name: g.name, line: g.pitch }));
export function Arcade() {
  return (
    <div className="grid grid-cols-2 gap-2">
      {GAMES.map((g) => (
        <Link key={g.href} href={g.href} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/10 active:scale-[0.98]">
          <p className="text-2xl">{g.icon}</p>
          <p className="text-sm font-bold">{g.name}</p>
          <p className="text-[11px] text-white/60">{g.line}</p>
        </Link>
      ))}
      <p className="col-span-2 text-center text-[11px] text-white/40">Bấm vào game để rời thành phố và chơi, quay lại bằng nút ✕.</p>
    </div>
  );
}
