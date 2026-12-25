import Link from "next/link";
import { SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";
import GameIcon from "./GameIcon";
import ShareGameButton from "./ShareGameButton";

/** The games played alone (no server, no login needed), as cards. */
export default function SoloGameCards() {
  return (
    <>
      {(Object.keys(SOLO_GAMES) as SoloGameId[]).map((id) => {
        const g = SOLO_GAMES[id];
        return (
          <div key={id} className="flex items-center gap-2 rounded-2xl bg-surface p-4 ring-1 ring-line">
            <Link href={g.url} className="flex min-w-0 flex-1 items-center gap-3 active:opacity-70">
              <GameIcon id={id} />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold">
                  {g.name} <span className="text-sm font-normal text-dim">· chơi một mình</span>
                </p>
                <p className="text-sm text-dim">{g.pitch}</p>
              </div>
            </Link>
            {/* the link opens without a login: easy to send to friends */}
            <ShareGameButton
              title={g.name}
              text={`${g.icon} Chơi ${g.name} với mình nhé! Không cần đăng nhập, bấm là chơi:`}
              path={g.url}
              iconOnly
              className="shrink-0"
            />
          </div>
        );
      })}
    </>
  );
}
