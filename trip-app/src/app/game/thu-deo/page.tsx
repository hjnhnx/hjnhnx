import type { Metadata } from "next";
import SoloGamePage from "@/components/game/SoloGamePage";
import ThuDeoGame, { type Climber } from "@/components/game/ThuDeoGame";
import { getCurrentUser } from "@/lib/auth";
import { soloBests } from "@/lib/db/games";
import { listUsers } from "@/lib/db/users";

export const metadata: Metadata = { title: "Thủ Đèo" };

export default async function Page() {
  // where everyone has got to (the levels won), shown on the map: to members only
  const me = await getCurrentUser();
  let climbers: Climber[] = [];
  if (me) {
    const [rows, users] = await Promise.all([soloBests("thudeo", undefined, "man"), listUsers()]);
    const byId = new Map(users.map((u) => [u.id, u]));
    climbers = rows.flatMap((r) => {
      const u = byId.get(r.userId);
      return u && u.status === "active" && r.userId !== me.id ? [{ id: r.userId, name: u.name, avatarUrl: u.avatarUrl, won: r.best }] : [];
    });
  }
  return (
    <SoloGamePage
      game="thudeo"
      play={(_best, bests, guest) => (
        <ThuDeoGame
          guest={guest}
          bestStory={bests.man ?? 0}
          bestEndless={bests.votan ?? 0}
          bestCho={bests.cho ?? 0}
          climbers={climbers}
          me={me?.avatarUrl}
        />
      )}
    />
  );
}
