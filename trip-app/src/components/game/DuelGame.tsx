"use client";

import { useMemo } from "react";
import Avatar from "@/components/Avatar";
import { Button } from "@/components/ui";
import { MOTO_SKILLS } from "@/lib/moto-skills";
import { MOTO_BIKES, type MotoBike } from "@/lib/solo-games";
import MotoGame, { type Duel } from "./MotoGame";
import { run, useNow, type GameProps } from "./useGameRoom";

type Config = { bike: string; bikes: MotoBike[] };
type Rider = { d: number; pts: number; alive: boolean; downAt: number };
type View = {
  /** against the machine (not saved) */
  vsBot: boolean;
  phase: "countdown" | "racing" | "over";
  bike: MotoBike;
  seed: number;
  startIn: number;
  endsIn: number;
  giftEvery: number;
  oppId: string;
  oppName: string;
  riders: Record<string, Rider>;
  winnerId: string | null;
  reason: string;
};

const PX_PER_POINT = 40; // (as in Bốc Đầu: a point of road, shown as a metre)
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * Song đấu Bốc Đầu: the lobby (the host picks the ride), the race (Bốc Đầu itself, on the room's road, with the
 * other rider as a ghost), and the result.
 */
/** (one object for good: a new one each render would reload the game's saved records, and its saved ride, every time) */
const NO_BESTS = {};

export default function DuelGame(p: GameProps) {
  const { room, me, game } = p;
  const cfg = room.config as Config | null;
  const v = room.view as View | null;
  const host = room.hostId === me.id;
  const now = useNow(room.state === "playing", 200);

  // the race as Bốc Đầu sees it (made once per race: its seed)
  const seed = v?.seed;
  const duel = useMemo<Duel | null>(
    () =>
      v
        ? {
            seed: v.seed,
            bike: v.bike,
            startAt: room.at + v.startIn,
            oppName: v.oppName,
            giftEvery: v.giftEvery,
            send: (type, data) => game.emit("act", { type, data }),
            on: game.on,
          }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed],
  );

  if (room.state === "lobby") {
    const bike = cfg?.bike ?? "random";
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {[0, 1].map((i) => {
            const pl = room.players[i];
            return (
              <div key={i} className="flex flex-col items-center gap-1 rounded-2xl bg-surface p-3 ring-1 ring-line">
                {pl ? (
                  <>
                    {pl.bot ? <span className="text-5xl leading-[48px]">🤖</span> : <Avatar url={pl.avatarUrl} size={48} />}
                    <span className="truncate text-sm font-semibold">
                      {pl.name}
                      {pl.id === room.hostId && " 👑"}
                    </span>
                    {pl.bot && host && (
                      <button type="button" onClick={() => run(p, "config", { bot: "remove" })} className="text-xs text-dim underline">
                        Bỏ bot
                      </button>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <span className="text-center text-sm text-dim">Chờ đối thủ… gửi mã phòng nhé</span>
                    {host && (
                      <button
                        type="button"
                        onClick={() => run(p, "config", { bot: "add" })}
                        className="rounded-full px-3 py-1.5 text-sm font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
                      >
                        🤖 + Bot
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="space-y-2 rounded-2xl bg-surface p-3 ring-1 ring-line">
          <p className="text-sm font-semibold">
            🏍️ Xe cho cả hai {!host && <span className="font-normal text-dim">(chủ phòng chọn)</span>}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {["random", ...(cfg?.bikes ?? [])].map((b) => {
              const on = bike === b;
              const label = b === "random" ? "🎲 Ngẫu nhiên" : `${MOTO_SKILLS[b as MotoBike].icon} ${MOTO_BIKES[b as MotoBike]}`;
              return (
                <button
                  key={b}
                  type="button"
                  disabled={!host}
                  onClick={() => run(p, "config", { bike: b })}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${on ? "bg-gold/20 text-gold ring-gold" : "text-dim ring-line"} ${
                    host ? "" : "cursor-default"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        {room.players.some((x) => x.bot) && <p className="text-center text-xs text-dim">🤖 Đấu với máy để luyện tay: không lưu kết quả.</p>}
        {host ? (
          <Button className="w-full !py-3.5 text-lg" disabled={room.players.length !== 2} onClick={() => run(p, "start")}>
            {room.players.length === 2 ? "⚔️ Bắt đầu song đấu" : "Chờ đủ 2 người…"}
          </Button>
        ) : (
          <p className="text-center text-sm text-dim">Chờ chủ phòng bắt đầu…</p>
        )}
      </div>
    );
  }

  if (!v) return null;
  const mine = v.riders[me.id];
  const theirs = v.riders[v.oppId];

  if (room.state === "ended") {
    const won = v.winnerId === me.id;
    const draw = !v.winnerId;
    return (
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl bg-surface p-5 text-center ring-1 ring-line">
          <p className="text-5xl">{draw ? "🤝" : won ? "🏆" : "💥"}</p>
          <p className="text-2xl font-black">{draw ? "Hoà!" : won ? "Bạn thắng!" : `${v.oppName} thắng!`}</p>
          {v.reason && <p className="text-sm text-dim">{v.reason}</p>}
          {v.vsBot && <p className="text-xs text-dim">🤖 Đấu với máy: không lưu kết quả.</p>}
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              { name: "Bạn", r: mine, win: won },
              { name: v.oppName, r: theirs, win: v.winnerId === v.oppId },
            ].map((x) => (
              <div key={x.name} className={`rounded-xl p-2 ring-1 ${x.win ? "bg-gold/10 ring-gold" : "ring-line"}`}>
                <p className="truncate font-semibold">{x.name}</p>
                <p className="text-lg font-black text-gold">{x.r?.pts ?? 0} điểm</p>
                <p className="text-dim">{Math.round((x.r?.d ?? 0) / PX_PER_POINT)} m</p>
              </div>
            ))}
          </div>
        </div>
        {host ? (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button className="!py-3.5 text-lg" onClick={() => run(p, "start")}>
              ⚔️ Đấu lại
            </Button>
            {/* back to the lobby, the same room and rider: another ride, or the bot in or out */}
            <Button variant="secondary" onClick={() => game.emit("again")}>
              🏍️ Đổi xe
            </Button>
          </div>
        ) : (
          <p className="text-center text-sm text-dim">Chờ chủ phòng đấu lại hoặc đổi xe…</p>
        )}
      </div>
    );
  }

  // the race: Bốc Đầu over the whole screen, the countdown and the clock over it
  const toGo = duel ? duel.startAt - now : 0;
  const left = v.endsIn - (now - room.at);
  return (
    <>
      {duel && <MotoGame initialBests={NO_BESTS} duel={duel} />}
      <div className="pointer-events-none fixed inset-x-0 top-[max(4.5rem,calc(env(safe-area-inset-top)+3.75rem))] z-[60] text-center">
        {toGo > 0 ? (
          <p key={Math.ceil(toGo / 1000)} className="animate-boom text-8xl font-black text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
            {Math.ceil(toGo / 1000)}
          </p>
        ) : toGo > -800 ? (
          <p className="animate-boom text-7xl font-black text-gold drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">CHẠY!</p>
        ) : (
          <span className="rounded-full bg-black/55 px-3 py-1 font-mono text-sm font-bold text-white">⏱ {clock(left)}</span>
        )}
      </div>
    </>
  );
}

export function DuelRules() {
  return (
    <ul className="list-disc space-y-1 pl-5 text-dim">
      <li>2 người cùng một xe (chủ phòng chọn, mọi xe đều mở) trên cùng một con đường: vật cản, vật phẩm giống hệt nhau.</li>
      <li>Thấy đối thủ là một bóng mờ trên đường. Ai ngã trước thì thua (không hồi sinh); sau 5 phút ai nhiều điểm hơn thắng.</li>
      <li>
        Nút 🎁 <b>Gửi hiệu ứng</b> (thay nút tạm dừng, 15 giây một lần): gửi đối thủ một hiệu ứng bất lợi ngẫu nhiên (say xỉn, hỏng IC, lốp
        non, sương mù). Khiên chặn được; vừa trúng thì 3 giây miễn nhiễm.
      </li>
      <li>Không bá khí, không cửa hàng, không Kim Anh, không xăng, không tạm dừng. Rời trận quá 10 giây là thua.</li>
    </ul>
  );
}
