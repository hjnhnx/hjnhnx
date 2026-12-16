import Link from "next/link";
import type { ReactNode } from "react";
import BackLink from "@/components/BackLink";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { soloBests, weekStart } from "@/lib/db/games";
import { listUsers } from "@/lib/db/users";
import { rankingUrl, SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";
import InviteButton from "./InviteButton";
import SoloBoard from "./SoloBoard";

/**
 * A solo game's page: the game (given my all-time best), then this week's top 3.
 * Open to anyone: without a login the game keeps records on the phone only, and no ranking is shown.
 */
export default async function SoloGamePage({
  game,
  play,
}: {
  game: SoloGameId;
  /** The game, given my all-time best (and per variant, e.g. per bike). */
  play: (myBest: number, myBests: Record<string, number>, guest: boolean) => ReactNode;
}) {
  const user = await getCurrentUser();
  const g = SOLO_GAMES[game];
  const ranking = rankingUrl(game);
  if (!user) {
    return (
      <>
        <PageHeader title={`${g.icon} ${g.name}`} back={<BackLink href="/game" />} action={<InviteButton game={game} />} />
        <div className="space-y-6 p-4">
          {play(0, {}, true)}
          <p className="rounded-2xl bg-surface p-3 text-sm text-dim ring-1 ring-line">
            🔑 Bạn đang chơi không đăng nhập: kỷ lục chỉ lưu trên máy này.{" "}
            <Link href={`/login?next=${encodeURIComponent(g.url)}`} className="font-semibold text-gold">
              Đăng nhập
            </Link>{" "}
            để lưu điểm và đua bảng xếp hạng cùng nhóm.
          </p>
        </div>
      </>
    );
  }
  const [week, ever, users] = await Promise.all([soloBests(game, weekStart()), soloBests(game), listUsers()]);
  const byId = new Map(users.map((u) => [u.id, u]));
  const myBest = ever.find((r) => r.userId === user.id)?.best ?? 0;
  const myBests: Record<string, number> = {};
  if (g.variants) {
    const mine = await Promise.all(Object.keys(g.variants).map((v) => soloBests(game, undefined, v)));
    Object.keys(g.variants).forEach((v, i) => (myBests[v] = mine[i].find((r) => r.userId === user.id)?.best ?? 0));
  }

  return (
    <>
      <PageHeader
        title={`${g.icon} ${g.name}`}
        back={<BackLink href="/game" />}
        action={
          <div className="flex items-center gap-2">
            <InviteButton game={game} />
            <Link href={ranking} className="rounded-full px-3 py-1.5 text-sm font-semibold text-gold ring-1 ring-gold/40">
              🏆 Xếp hạng
            </Link>
          </div>
        }
      />
      <div className="space-y-6 p-4">
        {play(myBest, myBests, false)}
        <section className="space-y-2">
          <div className="flex items-center">
            <p className="flex-1 text-xs font-semibold uppercase tracking-wider text-gold">🏆 Top tuần này</p>
            <Link href={ranking} className="text-sm font-semibold text-ember">
              Xem đủ ›
            </Link>
          </div>
          <SoloBoard
            game={game}
            rows={week}
            byId={byId}
            me={user.id}
            limit={3}
            variants={g.timed ? undefined : g.variants}
            empty="Tuần này chưa ai chơi. Mở hàng đi!"
          />
        </section>
      </div>
    </>
  );
}
