"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { addGameResult, soloBests, weekStart } from "@/lib/db/games";
import { motoWalletOf } from "@/lib/db/moto";
import { isLockedRide } from "@/lib/moto-shop";
import { beats, isSoloGame, rankingUrl, SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";

export type SoloResult = { error: string } | { best: number; weekBest: number; rank: number | null; record: boolean };

/**
 * A finished run of a solo game (Vượt Đèo, Bốc Đầu). Only a new personal best of the week (on
 * that bike, for Bốc Đầu) is written (one row), so the sheet stays small; the all-time board is
 * the best of those rows. The answer is about that bike too.
 */
export async function submitSoloScore(game: SoloGameId, score: number, ms: number, variant = ""): Promise<SoloResult> {
  try {
    return await saveSoloScore(game, score, ms, variant);
  } catch (e) {
    unstable_rethrow(e); // a redirect (to log in) goes on as one
    // anything else is said on the game's screen (not a bare "network error"), and logged
    console.error("submitSoloScore", game, variant, score, e);
    return { error: `Máy chủ lỗi: ${(e instanceof Error ? e.message : String(e)).slice(0, 120)}` };
  }
}

async function saveSoloScore(game: SoloGameId, score: number, ms: number, variant: string): Promise<SoloResult> {
  const user = await requireUser();
  if (!isSoloGame(game)) return { error: "Không có game này" };
  const g = SOLO_GAMES[game];
  if (!Number.isInteger(score) || score < 0 || score > (g.maxScore ?? 1_000_000) || !Number.isFinite(ms) || ms < 0)
    return { error: "Điểm không hợp lệ" };
  if (g.timed) {
    // a time: not under what a hand can do, nor under the run's own length (a little slack)
    if (score < g.timed.min || score * 100 < ms - 1500) return { error: "Thời gian không hợp lệ" };
  } else if (score > (ms / 1000) * g.maxPerSecond + g.slack) return { error: "Điểm không hợp lệ" }; // more points than an honest run makes
  if (g.variants ? !(variant in g.variants) : variant !== "") return { error: "Lựa chọn không hợp lệ" };
  // the Exciter and 2 cẳng are bought with bá khí
  if (game === "moto" && isLockedRide(variant) && !(await motoWalletOf(user.id))[variant]) return { error: "Chưa mở khoá xe này" };

  // a game with variants (bikes) keeps records per variant
  const v = g.variants ? variant : undefined;
  const [week, ever] = await Promise.all([soloBests(game, weekStart(), v), soloBests(game, undefined, v)]);
  const weekBest = week.find((r) => r.userId === user.id)?.best ?? 0;
  const best = ever.find((r) => r.userId === user.id)?.best ?? 0;
  // (0: none yet; a time beats none)
  const better = (a: number, b: number) => a > 0 && (b <= 0 || beats(game, a, b));
  if (better(score, weekBest)) {
    await addGameResult({ game, roomCode: variant, playerIds: [user.id], winnerId: user.id, boomIds: [], score });
    revalidatePath(g.url);
    revalidatePath(rankingUrl(game));
  }
  const newWeek = better(score, weekBest) ? score : weekBest;
  const others = week.filter((r) => r.userId !== user.id).map((r) => r.best);
  return {
    best: better(score, best) ? score : best,
    weekBest: newWeek,
    rank: newWeek > 0 ? others.filter((b) => beats(game, b, newWeek)).length + 1 : null,
    record: better(score, best),
  };
}
