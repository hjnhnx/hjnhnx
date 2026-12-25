"use client";

import { useEffect, useMemo, useState } from "react";
import { claimAchievements, myProgress, setTitle } from "@/app/actions/city";
import { ACHIEVEMENTS, COUNTER_IDS, LOWER_IS_BETTER, milestonesOf, reached, type Achievement } from "@/lib/city/achievements";
import { FACES, type FaceId } from "@/lib/city/look";
import { QUESTS } from "@/lib/city/quests";
import { BK } from "@/lib/moto-shop";

// The phone's quests: today's (each once a day, paid as it's done) and the system ones (for good: a counter each, its
// milestones claimed one after another: bá khí, apples, a face, a title). Titles: one worn over one's name.

type Progress = Awaited<ReturnType<typeof myProgress>>;
export type Claimed = { coins: number; apples: number; faces: FaceId[]; titles: string[]; claimed: number };

/** What a counter's at, said (a best lap: its time). */
const statSay = (k: string, v: number | undefined) =>
  v === undefined
    ? "0"
    : LOWER_IS_BETTER.has(k)
      ? `${v.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}s`
      : v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const rewardSay = (a: Achievement) =>
  [
    `+${a.reward.coins.toLocaleString("vi-VN")} ${BK}`,
    a.reward.apples ? `🍎${a.reward.apples}` : "",
    a.reward.face ? (FACES.find((f) => f.id === a.reward.face)?.emoji ?? "") : "",
    a.reward.title ? "🏅" : "",
  ]
    .filter(Boolean)
    .join(" ");

/** How many milestones are waiting to be claimed (across every counter). */
export function waiting(p: Progress | null) {
  if (!p) return 0;
  let n = 0;
  for (const k of COUNTER_IDS) {
    const steps = milestonesOf(k);
    for (let i = p.got[k] ?? 0; i < steps.length && reached(steps[i], p.stats[k]); i++) n++;
  }
  return n;
}

export function QuestsApp({
  back,
  onClaimed,
  onTitle,
}: {
  back: () => void;
  onClaimed: (c: Claimed) => void;
  onTitle: (t: string | null) => void;
}) {
  const [tab, setTab] = useState<"day" | "sys">("day");
  const [p, setP] = useState<Progress | null>(null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [group, setGroup] = useState("Tất cả");
  useEffect(() => {
    let live = true;
    myProgress()
      .then((d) => live && setP(d))
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, []);
  const groups = useMemo(() => ["Tất cả", ...new Set(ACHIEVEMENTS.map((a) => a.group))], []);
  const claim = async (counter?: string) => {
    setBusy(counter ?? "all");
    setMsg(null);
    const r = await claimAchievements(counter).catch(() => ({ error: "Chưa nhận được, thử lại nhé" }));
    setBusy(null);
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setP((x) => (x ? { ...x, got: r.got, titles: [...new Set([...x.titles, ...r.titles])] } : x));
    onClaimed(r);
    setMsg({
      ok: true,
      text: `🏆 Nhận ${r.claimed} mốc: +${r.coins.toLocaleString("vi-VN")} ${BK}${r.apples ? `, 🍎 ${r.apples} táo` : ""}${
        r.faces.length ? `, mở khoá ${r.faces.map((f) => FACES.find((x) => x.id === f)?.emoji).join("")}` : ""
      }${r.titles.length ? `, danh hiệu "${r.titles.join('", "')}"` : ""}`,
    });
  };
  const wear = async (t: string | null) => {
    const r = await setTitle(t).catch(() => ({ error: "Chưa đổi được" }));
    if ("error" in r) return setMsg({ ok: false, text: r.error });
    setP((x) => (x ? { ...x, title: t } : x));
    onTitle(t);
  };
  const ready = waiting(p);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-3 pt-2">
        <button type="button" onClick={back} aria-label="Quay lại" className="text-lg">
          ‹
        </button>
        <p className="flex-1 text-sm font-bold">🎯 Nhiệm vụ</p>
      </div>
      <div className="flex gap-1 px-3 py-2">
        {(
          [
            ["day", `Hằng ngày ${p ? `${p.done.length}/${QUESTS.length}` : ""}`],
            ["sys", `Hệ thống${ready ? ` · ${ready}🎁` : ""}`],
          ] as const
        ).map(([id, name]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex-1 rounded-full py-1 text-[11px] font-bold ${tab === id ? "bg-white text-black" : "bg-white/10"}`}
          >
            {name}
          </button>
        ))}
      </div>
      {err && <p className="p-3 text-center text-[11px] text-red-400">Không tải được, thử lại sau nhé.</p>}
      {!p && !err && <p className="p-3 text-center text-[11px] text-white/50">Đang tải…</p>}
      {p && tab === "day" && (
        <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-2 [scrollbar-width:none]">
          {QUESTS.map((q) => {
            const ok = p.done.includes(q.id);
            return (
              <li
                key={q.id}
                className={`flex items-center gap-1.5 rounded-xl px-1.5 py-1.5 ring-1 ${ok ? "bg-emerald-900/30 ring-emerald-500/20" : "bg-white/[0.07] ring-white/5"}`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm">
                  {ok ? "✅" : q.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[11px] leading-tight font-semibold ${ok ? "text-white/50 line-through" : ""}`}>
                    {q.name}
                  </span>
                  <span className="block text-[9px] leading-tight text-white/45">{q.hint}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                  +{q.reward} {BK}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {p && tab === "sys" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-1.5 px-3 pb-1.5">
            <button
              type="button"
              disabled={!ready || !!busy}
              onClick={() => claim()}
              className="w-full rounded-full bg-gold py-1.5 text-[11px] font-bold text-black disabled:opacity-40"
            >
              {busy === "all" ? "…" : ready ? `🎁 Nhận tất cả (${ready} mốc)` : "Chưa có mốc nào để nhận"}
            </button>
            {p.titles.length > 0 && (
              <label className="flex items-center gap-1 text-[10px]">
                🏅 Danh hiệu:
                <select
                  value={p.title ?? ""}
                  onChange={(e) => wear(e.target.value || null)}
                  className="min-w-0 flex-1 rounded-lg bg-white/10 px-1 py-0.5 text-[11px]"
                >
                  <option value="">(không đeo)</option>
                  {p.titles.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none]">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroup(g)}
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${group === g ? "bg-ember font-bold" : "bg-white/10"}`}
                >
                  {g}
                </button>
              ))}
            </div>
            {msg && <p className={`text-center text-[10px] ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
          </div>
          <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-2 [scrollbar-width:none]">
            {COUNTER_IDS.map((k) => {
              const steps = milestonesOf(k);
              if (group !== "Tất cả" && steps[0].group !== group) return null;
              const n = p.got[k] ?? 0;
              const next = steps[n];
              const stat = p.stats[k];
              const can = !!next && reached(next, stat);
              // (how far to the next milestone, as a bar: a best lap measured down from a minute)
              const pct = !next
                ? 100
                : LOWER_IS_BETTER.has(k)
                  ? stat
                    ? Math.min(100, Math.max(0, ((60 - stat) / (60 - next.n)) * 100))
                    : 0
                  : Math.min(100, ((stat ?? 0) / next.n) * 100);
              return (
                <li
                  key={k}
                  className={`rounded-xl px-1.5 py-1 ring-1 ${can ? "bg-amber-900/30 ring-amber-400/40" : "bg-white/[0.06] ring-white/5"}`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">{steps[0].icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-semibold">
                        {next ? next.name : `${steps[steps.length - 1].name} ✓`}
                      </span>
                      <span className="block text-[9px] text-white/45">
                        {next ? `${statSay(k, stat)}/${statSay(k, next.n)} · ${rewardSay(next)}` : "Đã xong hết"}
                        {steps.length > 1 && ` · mốc ${n}/${steps.length}`}
                      </span>
                    </span>
                    {can && (
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={() => claim(k)}
                        className="shrink-0 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-black disabled:opacity-50"
                      >
                        {busy === k ? "…" : "Nhận"}
                      </button>
                    )}
                  </div>
                  {next && (
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
