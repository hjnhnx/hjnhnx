import type { Metadata } from "next";
import { Suspense } from "react";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import GameHub, { CityCard } from "@/components/game/GameHub";
import GameTabs from "@/components/game/GameTabs";
import SoloGameCards from "@/components/game/SoloGameCards";
import { Alert, PageHeader } from "@/components/ui";
import Link from "next/link";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { bombStandings, weekStart, type BombStanding } from "@/lib/db/games";
import { listUsers } from "@/lib/db/users";
import { gameConfigured, signGameToken } from "@/lib/game-token";

export const metadata: Metadata = { title: "Trò chơi" };

export default async function GamePage() {
  // without a login: the solo games, and Online asks to log in (the room games need to know who's who)
  if (!(await getCurrentUser())) {
    return (
      <>
        <PageHeader title="🎮 Trò chơi" back={<BackLink href="/" />} />
        <div className="p-4">
          <Suspense>
            <GameTabs
              offline={<SoloGameCards />}
              online={
                <div className="space-y-3">
                  <CityCard />
                  <Link
                    href="/login?next=%2Fgame%3Ftab%3Donline"
                    className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line active:bg-raised"
                  >
                    <span className="text-4xl">🔑</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-bold">Chơi cùng nhóm</p>
                      <p className="text-sm text-dim">
                        Đăng nhập để có nhân vật, ô đất riêng ở City, vào phòng Chuyền lốp, Ma sói và lên bảng xếp hạng.
                      </p>
                    </div>
                    <span className="text-xl text-ember">›</span>
                  </Link>
                </div>
              }
            />
          </Suspense>
        </div>
      </>
    );
  }
  const user = await requireUser();
  if (!gameConfigured()) {
    return (
      <>
        <PageHeader title="🎮 Trò chơi" back={<BackLink href="/" />} />
        <div className="p-4">
          <Suspense>
            <GameTabs
              offline={<SoloGameCards />}
              online={
                <div className="space-y-3">
                  <CityCard />
                  <Alert kind="info">Máy chủ game chưa được cài đặt.</Alert>
                </div>
              }
            />
          </Suspense>
        </div>
      </>
    );
  }
  const [token, week, ever, duelWeek, duelEver, users] = await Promise.all([
    signGameToken(user),
    bombStandings(weekStart()),
    bombStandings(),
    bombStandings(weekStart(), "duel"),
    bombStandings(undefined, "duel"),
    listUsers(),
  ]);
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
            duelBoards={
              <>
                <Board title="⚔️ Song đấu · 🏆 Tuần này" rows={duelWeek} byId={byId} lost="thua" />
                <Board title="⚔️ Song đấu · 👑 Mọi thời đại" rows={duelEver} byId={byId} lost="thua" />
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
  lost,
}: {
  title: string;
  rows: BombStanding[];
  byId: Map<string, { name: string; avatarUrl: string; status: string }>;
  /** Song đấu: the losses' word (Chuyền lốp: 💥 bursts, and the "magnet") */
  lost?: string;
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
                  <span className="w-14 text-right text-sm text-dim">{lost ? `${r.booms} ${lost}` : `💥 ${r.booms}`}</span>
                </li>
              );
            })}
          </ol>
          {!lost && magnet && magnet.booms > 0 && (
            <p className="text-sm text-dim">
              🧲 Nam châm hút lốp nổ: <b className="text-ink">{byId.get(magnet.userId)?.name ?? "?"}</b> ({magnet.booms} lần nổ)
            </p>
          )}
        </>
      )}
    </section>
  );
}
