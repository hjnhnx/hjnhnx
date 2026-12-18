import Avatar from "@/components/Avatar";
import type { SoloScore } from "@/lib/db/games";
import { convoyReach, PROVINCES, XUYEN_VIET } from "@/lib/provinces";
import { showScore, SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";

type Users = Map<string, { name: string; avatarUrl: string; status: string }>;

/** A solo game's standings: best score per person (and what they played with), my row highlighted. */
export default function SoloBoard({
  game,
  rows,
  byId,
  me,
  limit,
  empty,
  variants,
}: {
  game: SoloGameId;
  rows: SoloScore[];
  byId: Users;
  me: string;
  limit: number;
  empty?: string;
  variants?: Record<string, string>;
}) {
  const top = rows.slice(0, limit);
  if (top.length === 0) {
    return (
      <p className="rounded-2xl bg-surface p-4 text-center text-sm text-dim ring-1 ring-line">{empty ?? "Chưa ai chơi. Mở hàng đi!"}</p>
    );
  }
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      {top.map((r, i) => {
        const u = byId.get(r.userId);
        const mine = r.userId === me;
        return (
          <li key={r.userId} className={`flex items-center gap-3 px-3 py-2.5 ${mine ? "bg-ember/10" : ""}`}>
            <span className={`w-7 text-center font-bold ${i < 3 ? "text-xl" : "text-dim"}`}>{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
            <Avatar url={u?.status === "active" ? u.avatarUrl : ""} size={i < 3 ? 40 : 32} />
            <span className="min-w-0 flex-1">
              <span className={`block truncate font-semibold ${mine ? "text-ember" : ""}`}>
                {u?.name ?? "?"}
                {r.variant === "doan" && convoyReach(r.best).whole && <span title="Xuyên Việt: đi hết 63 tỉnh"> {XUYEN_VIET}</span>}
                {mine && <span className="text-xs font-normal text-dim"> (bạn)</span>}
              </span>
              {variants?.[r.variant] && <span className="block truncate text-xs text-dim">🏍️ {variants[r.variant]}</span>}
              {r.variant === "doan" && <ConvoyReach score={r.best} />}
            </span>
            <b className={`tabular-nums ${i === 0 ? "text-2xl text-gold" : "text-lg text-gold/90"}`}>
              {showScore(game, r.best, r.variant)}
            </b>
          </li>
        );
      })}
    </ol>
  );
}

/** "Bạn đang hạng 7 · 23 điểm" (or a time, "· 1:27,3"), or a nudge to play. */
export function MyRank({ game, rows, me }: { game: SoloGameId; rows: SoloScore[]; me: string }) {
  const i = rows.findIndex((r) => r.userId === me);
  const timed = !!SOLO_GAMES[game].timed;
  // (a count, like waves: no "điểm")
  const unit = i >= 0 ? SOLO_GAMES[game].units?.[rows[i].variant] : undefined;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-ember/10 px-4 py-3 ring-1 ring-ember/40">
      <span className="text-2xl">🏍️</span>
      {i < 0 ? (
        <p className="text-sm">Bạn chưa có điểm ở bảng này. Chơi một ván để có tên!</p>
      ) : (
        <p className="text-sm">
          Bạn đang <b className="text-ember">hạng {i + 1}</b>/{rows.length} với{" "}
          <b className="text-gold">{showScore(game, rows[i].best, rows[i].variant)}</b>
          {!timed && !unit && " điểm"}
          {i > 0 && (
            <span className="text-dim">
              {" "}
              ·{" "}
              {timed
                ? `cần nhanh hơn ${showScore(game, rows[i].best - rows[i - 1].best + 1)}`
                : `cần ${rows[i - 1].best - rows[i].best + 1} ${unit ?? "điểm"}`}{" "}
              để vượt {i === 1 ? "người dẫn đầu" : "người trên"}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

/** Dẫn đoàn: the farthest province reached (from the score: one every 500 points). */
function ConvoyReach({ score }: { score: number }) {
  const r = convoyReach(score);
  return (
    <span className="block truncate text-xs text-emerald-300">
      {r.n > 0
        ? `📍 Xa nhất: ${r.name} (${r.n > PROVINCES.length ? `${r.n} tỉnh` : `${r.n}/${PROVINCES.length}`})`
        : "📍 Chưa qua tỉnh nào"}
    </span>
  );
}
