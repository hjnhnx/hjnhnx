import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { addGameResult } from "@/lib/db/games";

/** The game server reports a finished game ("Authorization: Bearer $GAME_SECRET"). */
function authorized(req: Request) {
  const secret = process.env.GAME_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

const idList = (v: unknown) =>
  Array.isArray(v)
    ? v
        .map(String)
        .filter((s) => /^[\w-]{1,40}$/.test(s))
        .slice(0, 20)
    : [];

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const body = await req.json().catch(() => null);
  // "bomb": Chuyền lốp; "duel": Song đấu Bốc Đầu (boomIds: the loser)
  if (!body || (body.game !== "bomb" && body.game !== "duel")) return new Response("Bad request", { status: 400 });
  const playerIds = idList(body.playerIds);
  const winnerId = String(body.winnerId ?? "");
  if (playerIds.length < 2 || !playerIds.includes(winnerId)) return new Response("Bad request", { status: 400 });
  await addGameResult({
    game: body.game,
    roomCode: String(body.roomCode ?? "").slice(0, 8),
    playerIds,
    winnerId,
    boomIds: idList(body.boomIds),
  });
  revalidatePath("/game");
  return Response.json({ ok: true });
}
