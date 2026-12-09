import type { Metadata } from "next";
import { Suspense } from "react";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import GameHub from "@/components/game/GameHub";
import { Alert, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { bombStandings, type BombStanding } from "@/lib/db/games";
import { listUsers } from "@/lib/db/users";
import { todayVN } from "@/lib/format";
import { gameConfigured, signGameToken } from "@/lib/game-token";

export const metadata: Metadata = { title: "Trò chơi" };

/** Monday 00:00 of this week, Vietnam time, as an ISO instant. */
function weekStart() {
  const today = todayVN(); // YYYY-MM-DD
  const d = new Date(`${today}T00:00:00+07:00`);
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7; // Mon = 0
  return new Date(d.getTime() - dow * 86_400_000).toISOString();
}

export default async function GamePage() {
  const user = await requireUser();
  if (!gameConfigured()) {
    return (
      <>
        <PageHeader title="🎮 Trò chơi" back={<BackLink href="/" />} />
        <div className="p-4">
          <Alert kind="info">Máy chủ game chưa được cài đặt.</Alert>
        </div>
      </>
    );
  }
  const [token, week, ever, users] = await Promise.all([signGameToken(user), bombStandings(weekStart()), bombStandings(), listUsers()]);
  const byId = new Map(users.map((u) => [u.id, u]));

  return (
    <>
      <PageHeader title="🎮 Trò chơi" back={<BackLink href="/" />} />
      <div className="space-y-6 p-4">
        <Suspense>
          <GameHub
            serverUrl={process.env.NEXT_PUBLIC_GAME_URL!}
            token={token}
            me={{ id: user.id, name: user.name }}
            names={users.filter((u) => u.status === "active" && u.role !== "guest" && !u.mergedInto).map((u) => u.name)}
            tyreBoards={
              <>
                <Board title="🛞 Chuyền lốp · 🏆 Tuần này" rows={week} byId={byId} />
                <Board title="🛞 Chuyền lốp · 👑 Mọi thời đại" rows={ever} byId={byId} />
              </>
            }
          />
        </Suspense>
      </div>
    </>
  );
}

function Board({
  title,
  rows,
  byId,
}: {
  title: string;
  rows: BombStanding[];
  byId: Map<string, { name: string; avatarUrl: string; status: string }>;
}) {
  const top = [...rows].sort((a, b) => b.wins - a.wins || a.booms - b.booms || b.games - a.games).slice(0, 10);
  const magnet = [...rows].sort((a, b) => b.booms - a.booms)[0];
  return (
    <section className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-gold">{title}</p>
      {top.length === 0 ? (
        <p className="text-sm text-dim">Chưa có ván nào.</p>
      ) : (
        <>
          <ol className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            {top.map((r, i) => {
              const u = byId.get(r.userId);
              return (
                <li key={r.userId} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="w-6 text-center font-bold text-dim">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
                  <Avatar url={u?.status === "active" ? u.avatarUrl : ""} size={32} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{u?.name ?? "?"}</span>
                  <span className="text-sm">
                    <b className="text-gold">{r.wins}</b> <span className="text-dim">thắng</span>
                  </span>
                  <span className="w-14 text-right text-sm text-dim">💥 {r.booms}</span>
                </li>
              );
            })}
          </ol>
          {magnet && magnet.booms > 0 && (
            <p className="text-sm text-dim">
              🧲 Nam châm hút lốp nổ: <b className="text-ink">{byId.get(magnet.userId)?.name ?? "?"}</b> ({magnet.booms} lần nổ)
            </p>
          )}
        </>
      )}
    </section>
  );
}
