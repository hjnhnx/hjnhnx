import Link from "next/link";
import BackLink from "@/components/BackLink";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { soloBests, weekStart } from "@/lib/db/games";
import { listUsers } from "@/lib/db/users";
import { rankingUrl, SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";
import RewardNote from "./RewardNote";
import SoloBoard, { MyRank } from "./SoloBoard";

const TABS = { tuan: "🏆 Tuần này", "moi-thoi-dai": "👑 Mọi thời đại" } as const;
type Tab = keyof typeof TABS;

/** The full leaderboard page of a solo game: this week / all time, top 50, all variants or one (a bike). */
export default async function SoloRanking({ game, tab: raw, variant: rawVariant }: { game: SoloGameId; tab?: string; variant?: string }) {
  const user = await requireUser();
  const g = SOLO_GAMES[game];
  const base = rankingUrl(game);
  const tab: Tab = raw === "moi-thoi-dai" ? "moi-thoi-dai" : "tuan";
  const variant = g.variants && rawVariant && rawVariant in g.variants && !g.hidden?.includes(rawVariant) ? rawVariant : undefined;
  // the boards to pick from (none to pick when there's one)
  const chips = g.variants
    ? [
        ["", g.timed ? "Thường" : (g.modes ?? "Tất cả xe")],
        ...Object.entries(g.variants).filter(([v]) => (!(g.timed || g.modes) || g.apart?.includes(v)) && !g.hidden?.includes(v)),
      ]
    : [];
  const href = (t: Tab, v?: string) => {
    const q = new URLSearchParams();
    if (t !== "tuan") q.set("tab", t);
    if (v) q.set("xe", v);
    return q.size ? `${base}?${q}` : base;
  };
  const [rows, users] = await Promise.all([soloBests(game, tab === "tuan" ? weekStart() : undefined, variant), listUsers()]);
  const byId = new Map(users.map((u) => [u.id, u]));

  return (
    <>
      <PageHeader title={`🏆 Xếp hạng ${g.name}`} back={<BackLink href={g.url} />} />
      <div className="space-y-4 p-4">
        {/* the prize goes to the overall board ("Tất cả xe"), not each bike's */}
        {!variant && <RewardNote />}
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1 ring-1 ring-line">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <Link
              key={t}
              href={href(t, variant)}
              replace
              scroll={false}
              className={`rounded-xl py-2 text-center text-sm font-semibold ${t === tab ? "bg-ember text-white" : "text-dim"}`}
            >
              {TABS[t]}
            </Link>
          ))}
        </div>
        {chips.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {/* (a race against the clock: its plain board, and the ways to play kept apart) */}
            {chips.map(([v, label]) => (
              <Link
                key={v}
                href={href(tab, v || undefined)}
                replace
                scroll={false}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${
                  (variant ?? "") === v ? "bg-gold/20 text-gold ring-gold" : "text-dim ring-line"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        )}
        {variant && <p className="text-center text-sm text-dim">Kỷ lục riêng: {g.variants![variant]}</p>}
        <MyRank game={game} rows={rows} me={user.id} />
        <SoloBoard
          game={game}
          rows={rows}
          byId={byId}
          me={user.id}
          limit={50}
          variants={variant || g.timed || g.modes ? undefined : g.variants}
          empty={tab === "tuan" ? "Tuần này chưa ai chơi. Mở hàng đi!" : undefined}
        />
        {tab === "tuan" && <p className="text-center text-xs text-dim">Bảng tuần làm mới vào 0 giờ thứ Hai.</p>}
        <Link href={g.url} className="block rounded-2xl bg-ember py-3 text-center font-bold text-white">
          {g.icon} Chơi ngay
        </Link>
      </div>
    </>
  );
}
