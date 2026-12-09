import Link from "next/link";
import { SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";

/** The games played alone (no server, no login needed), as cards. */
export default function SoloGameCards() {
  return (
    <>
      {(Object.keys(SOLO_GAMES) as SoloGameId[]).map((id) => {
        const g = SOLO_GAMES[id];
        return (
          <Link key={id} href={g.url} className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line active:bg-raised">
            <span className="text-4xl">{g.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold">
                {g.name} <span className="text-sm font-normal text-dim">· chơi một mình</span>
              </p>
              <p className="text-sm text-dim">{g.pitch}</p>
            </div>
            <span className="text-xl text-ember">›</span>
          </Link>
        );
      })}
    </>
  );
}
