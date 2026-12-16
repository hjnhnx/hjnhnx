import "server-only";
import { nanoid } from "nanoid";
import { todayVN } from "@/lib/format";
import { appendRow, readTable } from "./sheets";
import { isSoloGame, SOLO_GAMES } from "@/lib/solo-games";

const ids = (raw: string): string[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};

export async function addGameResult(r: {
  game: string;
  roomCode: string;
  playerIds: string[];
  winnerId: string;
  boomIds: string[];
  score?: number;
}) {
  await appendRow("GameResults", {
    id: nanoid(10),
    game: r.game,
    roomCode: r.roomCode,
    playedAt: new Date().toISOString(),
    playerIds: JSON.stringify(r.playerIds),
    winnerId: r.winnerId,
    boomIds: JSON.stringify(r.boomIds),
    score: r.score == null ? "" : String(r.score),
  });
}

export type BombStanding = { userId: string; games: number; wins: number; booms: number };

/**
 * Wins, times blown up (Song đấu: lost) and games played per person in "Chuyền bom" (or another room game, e.g.
 * "duel"), since a moment (ISO) or ever.
 */
export async function bombStandings(since?: string, game = "bomb"): Promise<BombStanding[]> {
  const by = new Map<string, BombStanding>();
  const row = (id: string) => by.get(id) ?? by.set(id, { userId: id, games: 0, wins: 0, booms: 0 }).get(id)!;
  for (const g of await readTable("GameResults")) {
    if (g.game !== game || (since && g.playedAt < since)) continue;
    for (const id of ids(g.playerIds)) row(id).games++;
    if (g.winnerId) row(g.winnerId).wins++;
    for (const id of ids(g.boomIds)) row(id).booms++;
  }
  return [...by.values()];
}

/** Monday 00:00 of this week, Vietnam time, as an ISO instant. */
export function weekStart() {
  const today = todayVN(); // YYYY-MM-DD
  const d = new Date(`${today}T00:00:00+07:00`);
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7; // Mon = 0
  return new Date(d.getTime() - dow * 86_400_000).toISOString();
}

/* ----------------- games played alone (Vượt Đèo, Bốc Đầu): best scores ----------------- */
// One row per new weekly personal best: winnerId = the player, score, and roomCode = the
// variant played (e.g. the bike), since a solo game has no room.

export type SoloScore = { userId: string; best: number; at: string; variant: string };

/**
 * Each person's best score in a solo game since a moment (ISO), or ever; best first.
 * With `variant` (e.g. a bike): only runs on it, so each bike has its own records.
 */
export async function soloBests(game: string, since?: string, variant?: string): Promise<SoloScore[]> {
  const by = new Map<string, SoloScore>();
  // the overall board (no variant asked) leaves out the variants that keep a board of their own
  const apart: readonly string[] = (isSoloGame(game) && SOLO_GAMES[game].apart) || [];
  const timed = isSoloGame(game) && !!SOLO_GAMES[game].timed;
  for (const g of await readTable("GameResults")) {
    if (g.game !== game || (since && g.playedAt < since)) continue;
    if (variant !== undefined ? g.roomCode !== variant : apart.includes(g.roomCode)) continue;
    const score = Number(g.score) || 0;
    if (timed && score <= 0) continue;
    const prev = by.get(g.winnerId);
    if (!prev || (timed ? score < prev.best : score > prev.best))
      by.set(g.winnerId, { userId: g.winnerId, best: score, at: g.playedAt, variant: g.roomCode });
  }
  // best first: the most points, or (a race against the clock) the least time
  return [...by.values()].sort((a, b) => (timed ? a.best - b.best : b.best - a.best) || a.at.localeCompare(b.at));
}
