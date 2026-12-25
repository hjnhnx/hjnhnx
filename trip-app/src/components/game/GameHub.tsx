"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Button } from "@/components/ui";
import Link from "next/link";
import { holdMusic } from "@/lib/bg-music";
import DuelGame, { DuelRules } from "./DuelGame";
import TyreGame, { TyreRules } from "./TyreGame";
import { useGameRoom, type GameId, type GameProps } from "./useGameRoom";
import WerewolfGame, { WerewolfRules } from "./WerewolfGame";
import SoloGameCards from "./SoloGameCards";
import GameIcon from "./GameIcon";
import GameTabs from "./GameTabs";
import ShareGameButton from "./ShareGameButton";

export const GAMES: Record<GameId, { icon: string; name: string; players: string; pitch: string; rules: ReactNode }> = {
  tyre: {
    icon: "🛞",
    name: "Chuyền lốp",
    players: "2–12 người",
    pitch: "Lốp sắp nổ! Trả lời nhanh rồi chuyền đi trước khi nó nổ trong tay bạn.",
    rules: <TyreRules />,
  },
  duel: {
    icon: "⚔️",
    name: "Song đấu Bốc Đầu",
    players: "2 người",
    pitch: "Hai người cùng một xe, cùng một con đường. Ai ngã trước thì thua, và nhớ gửi hiệu ứng cho đối thủ!",
    rules: <DuelRules />,
  },
  werewolf: {
    icon: "🐺",
    name: "Ma sói",
    players: "4–16 người",
    pitch: "Ngồi cùng nhau, app chia vai bí mật và dẫn dắt từng đêm. Tìm ra sói trước khi quá muộn.",
    rules: <WerewolfRules />,
  },
};

/**
 * The game corner: pick a game and open a room, or join a friend's by its 4-digit code (or link).
 * Rooms live on the game server; each game draws its own lobby and play screens.
 */
export default function GameHub({
  serverUrl,
  token,
  me,
  names,
  tyreBoards,
  duelBoards,
}: {
  serverUrl: string;
  token: string;
  me: { id: string; name: string };
  names: string[];
  /** Chuyền lốp's leaderboards: shown inside a Chuyền lốp room only (not on the game list). */
  tyreBoards?: ReactNode;
  /** Song đấu's (wins), inside a duel room. */
  duelBoards?: ReactNode;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const path = usePathname();
  const game = useGameRoom(serverUrl, token);
  const { status, room, fatal, emit } = game;
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState(params.get("code") ?? "");
  const linkTried = useRef(false);

  // The app's background music waits while you're in a room.
  const inRoom = !!room;
  useEffect(() => {
    holdMusic(inRoom);
    return () => holdMusic(false);
  }, [inRoom]);

  // An invite link (?code=1234) joins once, when the page opens (not again after "Rời").
  useEffect(() => {
    if (status !== "online" || linkTried.current) return;
    linkTried.current = true;
    const c = params.get("code");
    if (c) emit("join", { code: c }).then((r) => r.error && setError(r.error));
  }, [status, params, emit]);

  const enter = (r: { error?: string; code?: string }) => {
    if (r.error) setError(r.error);
    else router.replace(`${path}?code=${r.code}`, { scroll: false });
  };
  const create = async (id: GameId) => {
    setError(null);
    enter(await emit("create", { game: id, names }));
  };
  const join = async () => {
    setError(null);
    enter(await emit("join", { code: code.trim() }));
  };
  const leave = () => {
    game.leave();
    setError(null);
    router.replace(`${path}?tab=online`, { scroll: false });
  };
  const share = async () => {
    if (!room) return;
    const g = GAMES[room.game];
    const url = `${location.origin}/game?code=${room.code}`;
    const text = `${g.icon} Vào chơi ${g.name} với ${me.name}! Mã phòng ${room.code}`;
    try {
      if (navigator.share) await navigator.share({ title: g.name, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        alert("Đã copy link phòng");
      }
    } catch {
      /* cancelled */
    }
  };

  if (!room) {
    // games played alone, on the phone: they don't wait for the game server
    const solo = <SoloGameCards />;
    let online: ReactNode;
    if (fatal) online = <Alert>{fatal}</Alert>;
    else if (status !== "online")
      online = (
        <div className="space-y-3 rounded-2xl bg-surface p-6 text-center ring-1 ring-line">
          <p className="animate-bounce text-5xl">{status === "waking" ? "😴" : "🎮"}</p>
          <p className="font-semibold">{status === "waking" ? "Máy chủ đang ngủ say vì chưa có ai chơi" : "Đang kết nối…"}</p>
          {status === "waking" && <p className="text-sm text-dim">Chờ đánh thức máy chủ trong giây lát nhé…</p>}
        </div>
      );
    else
      online = (
        <>
          <div className="space-y-2 rounded-2xl bg-surface p-4 ring-1 ring-line">
            <p className="text-sm font-semibold">Vào phòng của bạn bè</p>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                onKeyDown={(e) => e.key === "Enter" && code.length === 4 && join()}
                inputMode="numeric"
                placeholder="Mã phòng 4 số"
                className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2.5 text-center text-lg tracking-[0.4em] outline-none placeholder:text-base placeholder:tracking-normal focus:border-ember"
              />
              <Button variant="secondary" disabled={code.length !== 4} onClick={join}>
                Vào
              </Button>
            </div>
          </div>
          {(Object.keys(GAMES) as GameId[]).map((id) => {
            const g = GAMES[id];
            return (
              <div key={id} className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
                <div className="flex items-start gap-3">
                  <GameIcon id={id} />
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold">
                      {g.name} <span className="text-sm font-normal text-dim">· {g.players}</span>
                    </p>
                    <p className="text-sm text-dim">{g.pitch}</p>
                  </div>
                  <ShareGameButton
                    title={g.name}
                    text={`${g.icon} Vào chơi ${g.name} cùng nhóm trên Ride or Die nhé!`}
                    path="/game?tab=online"
                    iconOnly
                    className="shrink-0"
                  />
                </div>
                <Button className="w-full" onClick={() => create(id)}>
                  Tạo phòng {g.name}
                </Button>
                <details className="text-sm">
                  <summary className="cursor-pointer text-dim">Luật chơi</summary>
                  <div className="pt-2">{g.rules}</div>
                </details>
              </div>
            );
          })}
          {error && <Alert>{error}</Alert>}
        </>
      );
    return (
      <GameTabs
        offline={solo}
        online={
          <>
            <CityCard />
            {online}
          </>
        }
      />
    );
  }

  const props: GameProps = { room, me, game, setError };
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-2 ring-1 ring-line">
        <GameIcon id={room.game} size={28} />
        <span className="text-sm text-dim">Phòng</span>
        <span className="text-xl font-black tracking-widest text-gold">{room.code}</span>
        {status !== "online" && <span className="text-xs text-danger">mất kết nối…</span>}
        <span className="flex-1" />
        {room.state === "lobby" && (
          <button type="button" onClick={share} className="rounded-full px-3 py-1.5 text-sm font-semibold text-ember ring-1 ring-ember/40">
            Mời
          </button>
        )}
        <button type="button" onClick={leave} className="rounded-full px-3 py-1.5 text-sm text-dim ring-1 ring-line">
          Rời
        </button>
      </div>
      {room.game === "tyre" ? <TyreGame {...props} /> : room.game === "duel" ? <DuelGame {...props} /> : <WerewolfGame {...props} />}
      {error && <Alert>{error}</Alert>}
      {room.game === "tyre" && tyreBoards && <div className="space-y-6 pt-2">{tyreBoards}</div>}
      {room.game === "duel" && room.state !== "playing" && duelBoards && <div className="space-y-6 pt-2">{duelBoards}</div>}
    </div>
  );
}

/** Ride or Die City: always open (no room, no code), on the Online tab. */
export function CityCard() {
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-gradient-to-br from-ember to-ember-deep p-4 shadow-lg shadow-ember/25 ring-1 ring-white/15">
      <Link href="/game/city" className="flex min-w-0 flex-1 items-center gap-3 active:opacity-80">
        <span className="text-4xl">🏙️</span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-white">Ride or Die City</p>
          <p className="text-sm text-white/80">Thành phố 3D của cả nhóm, luôn mở. Xoay ngang điện thoại để chơi.</p>
        </div>
      </Link>
      <ShareGameButton
        title="Ride or Die City"
        text="🏙️ Vào Ride or Die City chơi cùng mình nhé! Thành phố 3D của cả nhóm:"
        path="/game/city"
        light
        iconOnly
        className="shrink-0"
      />
    </div>
  );
}
