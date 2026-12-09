import "server-only";
import { nanoid } from "nanoid";
import { appendRow, readTable } from "./sheets";

const ids = (raw: string): string[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};

export async function addGameResult(r: { game: string; roomCode: string; playerIds: string[]; winnerId: string; boomIds: string[] }) {
  await appendRow("GameResults", {
    id: nanoid(10),
    game: r.game,
    roomCode: r.roomCode,
    playedAt: new Date().toISOString(),
    playerIds: JSON.stringify(r.playerIds),
    winnerId: r.winnerId,
    boomIds: JSON.stringify(r.boomIds),
  });
}

export type BombStanding = { userId: string; games: number; wins: number; booms: number };

/** Wins, times blown up and games played per person in "Chuyền bom", since a moment (ISO) or ever. */
export async function bombStandings(since?: string): Promise<BombStanding[]> {
  const by = new Map<string, BombStanding>();
  const row = (id: string) => by.get(id) ?? by.set(id, { userId: id, games: 0, wins: 0, booms: 0 }).get(id)!;
  for (const g of await readTable("GameResults")) {
    if (g.game !== "bomb" || (since && g.playedAt < since)) continue;
    for (const id of ids(g.playerIds)) row(id).games++;
    if (g.winnerId) row(g.winnerId).wins++;
    for (const id of ids(g.boomIds)) row(id).booms++;
  }
  return [...by.values()];
}
