"use client";

import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { Button } from "@/components/ui";
import { leftSeconds, run, useNow, type GameProps, type RoomPlayer } from "./useGameRoom";

type Role = "wolf" | "seer" | "guard" | "witch" | "hunter" | "villager";
type Special = Exclude<Role, "villager">;
type Phase = "reveal" | "night1" | "night2" | "dawn" | "hunter" | "day" | "vote" | "verdict" | "over";

type Config = {
  mode: "gm" | "auto";
  gmId: string | null;
  custom: boolean;
  counts: Record<Special, number>;
  players: number;
  problem: string | null;
};
type View = {
  mode: "gm" | "auto";
  gmId: string | null;
  phase: Phase;
  day: number;
  left: number | null;
  auto: boolean;
  gmGone: number | null;
  gmGoneMs: number;
  players: string[];
  alive: string[];
  dead: { id: string; how: "wolf" | "poison" | "vote" | "shot"; day: number }[];
  roles: Record<string, Role>;
  me: { isGm: boolean; playing: boolean; role: Role | null; alive: boolean };
  script: string | null;
  winner: "village" | "wolves" | null;
  potions: { heal: boolean; poison: boolean } | null;
  lastGuard: string | null;
  seerLog: { day: number; target: string; wolf: boolean }[] | null;
  night?: {
    myPick: string | null;
    confirmed: boolean;
    seen: boolean;
    wolfPicks?: Record<string, string | null>;
    result?: string;
    witch?: { victim: string | null; save: boolean; poison: string | null; canHeal: boolean; canPoison: boolean };
    picks?: Record<string, string | null>;
    wolfTarget?: string | null;
    witchChoice?: { save: boolean; poison: string | null };
    done?: number;
    total?: number;
  };
  dawn?: { dead: string[]; suspect: string | null };
  votes?: Record<string, string>;
  candidates?: string[];
  verdict?: { hanged: string | null; tie: string[] | null; counts: Record<string, number> };
  hunter?: { id: string; shot: string | null };
};

export const ROLES: Record<Role, { icon: string; name: string; wolf?: boolean; does: string }> = {
  wolf: { icon: "🐺", name: "Ma sói", wolf: true, does: "Mỗi đêm cả bầy chọn cắn một người. Ban ngày giả làm dân lành." },
  seer: { icon: "🔮", name: "Tiên tri", does: "Mỗi đêm soi một người để biết họ có phải sói không." },
  guard: { icon: "🛡️", name: "Bảo vệ", does: "Mỗi đêm che cho một người (kể cả mình) khỏi bị sói cắn. Không che 1 người 2 đêm liền." },
  witch: { icon: "🧪", name: "Phù thủy", does: "Có 1 bình cứu và 1 bình độc, mỗi bình dùng 1 lần cả ván. Biết sói cắn ai mỗi đêm." },
  hunter: { icon: "🏹", name: "Thợ săn", does: "Khi chết được bắn chết thêm một người (trừ khi chết vì thuốc độc)." },
  villager: { icon: "🧑‍🌾", name: "Dân làng", does: "Không có phép, chỉ có lý lẽ. Tìm ra sói và treo cổ chúng." },
};
const SPECIALS: Special[] = ["wolf", "seer", "guard", "witch", "hunter"];

const PHASE: Record<Phase, string> = {
  reveal: "🃏 Xem vai",
  night1: "🌙 Đêm",
  night2: "🌙 Đêm · kết quả",
  dawn: "🌅 Trời sáng",
  hunter: "🏹 Thợ săn",
  day: "☀️ Thảo luận",
  vote: "🗳️ Bỏ phiếu",
  verdict: "⚖️ Kết quả",
  over: "🏁 Hết ván",
};

/** "Ma sói": everyone sits together; the app deals roles, runs the night and counts the votes. */
export default function WerewolfGame(props: GameProps) {
  const { room } = props;
  if (room.state === "lobby" || !room.view) return <Lobby {...props} />;
  return <Play {...props} />;
}

/* ----------------------------------- lobby ---------------------------------- */

function Lobby(props: GameProps) {
  const { room, me } = props;
  const c = room.config as Config;
  const isHost = room.hostId === me.id;
  const set = (data: Omit<Partial<Config>, "counts"> & { counts?: Partial<Record<Special, number>> }) => run(props, "config", data);
  const villagers = Math.max(0, c.players - SPECIALS.reduce((s, r) => s + c.counts[r], 0));
  const bot = room.players.find((p) => p.bot);

  return (
    <div className="space-y-4">
      <Grid players={room.players} me={me.id} badge={(p) => (p.id === c.gmId ? "🎙️" : p.id === room.hostId ? "👑" : null)} />

      <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
        <p className="text-sm font-semibold text-gold">Cách chơi</p>
        <div className="grid grid-cols-2 gap-2">
          {(["gm", "auto"] as const).map((m) => (
            <button
              key={m}
              type="button"
              disabled={!isHost}
              onClick={() => set({ mode: m })}
              className={`rounded-xl px-2 py-2.5 text-sm font-semibold ring-1 ${
                c.mode === m ? "bg-ember/15 text-ember ring-ember" : "text-dim ring-line"
              } disabled:cursor-default`}
            >
              {m === "gm" ? "🎙️ Có quản trò" : "🤖 Không quản trò"}
            </button>
          ))}
        </div>
        {c.mode === "gm" ? (
          <label className="flex items-center gap-2 text-sm">
            <span className="text-dim">Quản trò:</span>
            <select
              value={c.gmId ?? ""}
              disabled={!isHost}
              onChange={(e) => set({ gmId: e.target.value })}
              className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2 py-1.5"
            >
              {room.players
                .filter((p) => !p.bot)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id === me.id ? `${p.name} (bạn)` : p.name}
                  </option>
                ))}
            </select>
          </label>
        ) : null}
        <p className="text-xs text-dim">
          {c.mode === "gm"
            ? "Quản trò không nhận vai, thấy hết mọi thứ, đọc lời dẫn trên màn hình và bấm chuyển từng bước."
            : "App tự dẫn dắt theo đồng hồ, lời dẫn hiện trên màn hình của mọi người."}
        </p>
      </div>

      <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-sm font-semibold text-gold">Vai trong ván ({c.players} người chơi)</p>
          {isHost && (
            <button type="button" onClick={() => set({ custom: !c.custom })} className="text-xs font-semibold text-ember">
              {c.custom ? "Dùng mặc định" : "Tuỳ chỉnh"}
            </button>
          )}
        </div>
        <ul className="space-y-1.5">
          {SPECIALS.map((r) => (
            <li key={r} className="flex items-center gap-2 text-sm">
              <span className="w-6 text-center">{ROLES[r].icon}</span>
              <span className="flex-1">{ROLES[r].name}</span>
              {isHost && c.custom ? (
                <span className="flex items-center gap-2">
                  <Step onClick={() => set({ counts: { [r]: c.counts[r] - 1 } })} disabled={c.counts[r] <= (r === "wolf" ? 1 : 0)}>
                    −
                  </Step>
                  <b className="w-4 text-center">{c.counts[r]}</b>
                  <Step onClick={() => set({ counts: { [r]: c.counts[r] + 1 } })} disabled={c.counts[r] >= (r === "wolf" ? 5 : 1)}>
                    +
                  </Step>
                </span>
              ) : (
                <b className={c.counts[r] ? "" : "text-dim"}>{c.counts[r]}</b>
              )}
            </li>
          ))}
          <li className="flex items-center gap-2 text-sm">
            <span className="w-6 text-center">{ROLES.villager.icon}</span>
            <span className="flex-1">Dân làng</span>
            <b>{villagers}</b>
          </li>
        </ul>
        {c.problem && <p className="text-sm text-danger">{c.problem}</p>}
      </div>

      {(isHost || bot) && (
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-line">
          <span className="text-2xl">🤖</span>
          <p className="min-w-0 flex-1 text-sm">
            {bot ? (
              <>
                <b>{bot.name}</b> sẽ chơi cùng: nhận vai, tự chọn ban đêm và bỏ phiếu như mọi người. Không ai biết nó là phe nào!
              </>
            ) : (
              "Thêm 1 bot làm biến số: máy tự chơi một vai như mọi người."
            )}
          </p>
          {isHost && (
            <button
              type="button"
              onClick={() => run(props, "config", { bot: !bot })}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${bot ? "text-dim ring-line" : "text-ember ring-ember/40"}`}
            >
              {bot ? "Bỏ bot" : "+1 bot"}
            </button>
          )}
        </div>
      )}

      <div className="space-y-2 text-center">
        {isHost ? (
          <Button className="w-full !py-3.5 text-lg" disabled={c.players < 4 || !!c.problem} onClick={() => run(props, "start")}>
            {c.players < 4 ? `Cần ít nhất 4 người chơi (đang có ${c.players})` : `▶ Chia vai (${c.players} người)`}
          </Button>
        ) : (
          <p className="text-dim">Chờ chủ phòng bắt đầu…</p>
        )}
        <p className="text-xs text-dim">Ngồi cùng một chỗ để nói chuyện. Bấm “Mời” để gửi link vào phòng.</p>
      </div>
    </div>
  );
}

function Step({ children, ...p }: { children: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" {...p} className="h-7 w-7 rounded-full font-bold ring-1 ring-line disabled:opacity-30">
      {children}
    </button>
  );
}

/* ----------------------------------- play ----------------------------------- */

function Play(props: GameProps) {
  const { room, me, game } = props;
  const v = room.view as View;
  const now = useNow(v.left != null);
  const secs = leftSeconds(v.left, room.at, now);
  const [shot, setShot] = useState<{ hunterId: string; targetId: string } | null>(null);
  const byId = new Map(room.players.map((p) => [p.id, p]));
  const name = (id: string | null | undefined) => (id === me.id ? "Bạn" : (byId.get(id ?? "")?.name ?? "?"));
  const act = (type: string, data?: unknown) => run(props, "act", { type, data });
  const isHost = room.hostId === me.id;
  const over = room.state === "ended";

  useEffect(
    () =>
      game.on<{ hunterId: string; targetId: string }>("shot", (s) => {
        setShot(s);
        setTimeout(() => setShot(null), 3500);
      }),
    [game],
  );

  // the cards: players only (the game master sits outside)
  const seats = v.players.map((id) => byId.get(id) ?? { id, name: "?", avatarUrl: "", connected: false });
  const voteCount = (id: string) => Object.values(v.votes ?? {}).filter((t) => t === id).length;

  return (
    <div className="space-y-4">
      {/* phase + clock */}
      <div
        className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 ring-1 ${v.phase.startsWith("night") ? "bg-indigo-950/60 ring-indigo-400/30" : "bg-surface ring-line"}`}
      >
        <span className="font-bold">{over ? PHASE.over : PHASE[v.phase]}</span>
        {!over && v.phase !== "reveal" && <span className="text-sm text-dim">· Ngày {v.day}</span>}
        <span className="flex-1" />
        {secs != null && !over && (
          <span className={`font-mono text-lg font-bold tabular-nums ${secs <= 10 ? "text-danger" : "text-gold"}`}>
            {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
          </span>
        )}
      </div>

      {v.gmGone != null && v.mode === "gm" && (
        <div className="space-y-2 rounded-2xl bg-danger/10 p-3 text-sm ring-1 ring-danger/40">
          <p>🎙️ Quản trò đang mất kết nối, ván tạm dừng chờ họ quay lại.</p>
          {isHost && v.gmGone >= v.gmGoneMs && (
            <Button variant="secondary" className="w-full" onClick={() => act("auto")}>
              Chơi tiếp không cần quản trò
            </Button>
          )}
        </div>
      )}

      {v.script && !over && (
        <div className="rounded-2xl bg-gold/10 p-3 ring-1 ring-gold/30">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">{v.me.isGm ? "📜 Đọc to cho cả làng" : "📜 Lời dẫn"}</p>
          <p className="mt-1 text-[15px] leading-relaxed">{v.script}</p>
        </div>
      )}

      {v.me.playing && !over && (
        <RoleCard
          role={v.me.role!}
          alive={v.me.alive}
          big={v.phase === "reveal"}
          wolves={
            v.me.role === "wolf"
              ? Object.keys(v.roles)
                  .filter((id) => v.roles[id] === "wolf" && id !== me.id)
                  .map(name)
              : []
          }
        />
      )}

      {/* the village */}
      <Grid
        players={seats}
        me={me.id}
        dead={(id) => !v.alive.includes(id)}
        badge={(p) => (v.roles[p.id] && (p.id !== me.id || !v.me.alive || over) ? ROLES[v.roles[p.id]].icon : null)}
        note={(p) => {
          if (v.phase === "vote" || v.phase === "verdict") {
            const n = voteCount(p.id);
            return n ? `🗳️ ${n}` : null;
          }
          const wolfPick = v.night?.wolfPicks;
          if (wolfPick) {
            const by = Object.entries(wolfPick)
              .filter(([, t]) => t === p.id)
              .map(([w]) => name(w));
            return by.length ? `🐺 ${by.join(", ")}` : null;
          }
          return null;
        }}
      />

      {!over && <Panel {...props} v={v} name={name} act={act} />}

      {/* open vote: who voted for whom */}
      {(v.phase === "vote" || v.phase === "verdict") && v.votes && Object.keys(v.votes).length > 0 && (
        <div className="rounded-2xl bg-surface p-3 text-sm ring-1 ring-line">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-dim">Phiếu công khai</p>
          <ul className="space-y-0.5">
            {Object.entries(v.votes).map(([from, to]) => (
              <li key={from}>
                {name(from)} → <b>{to === "skip" ? "bỏ qua" : name(to)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      {v.me.isGm && !over && <GmBar v={v} act={act} name={name} />}

      {over && (
        <div className="space-y-3 rounded-2xl bg-gold/10 p-4 text-center ring-1 ring-gold/40">
          <p className="text-5xl">{v.winner === "wolves" ? "🐺" : "🏡"}</p>
          <p className="text-xl font-black">{v.winner === "wolves" ? "Phe Sói thắng!" : "Phe Dân làng thắng!"}</p>
          {v.me.playing && (
            <p className="text-sm">
              {(v.winner === "wolves") === (v.me.role === "wolf") ? "🎉 Phe bạn thắng" : "😵 Phe bạn thua"} · bạn là{" "}
              {ROLES[v.me.role!].icon} {ROLES[v.me.role!].name}
            </p>
          )}
          <History v={v} name={name} />
          {isHost ? (
            <Button className="w-full" onClick={() => game.emit("again")}>
              🔁 Về phòng chờ, chơi ván mới
            </Button>
          ) : (
            <p className="text-sm text-dim">Chờ chủ phòng mở ván mới…</p>
          )}
        </div>
      )}

      {shot && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/70 px-6 text-center backdrop-blur-sm">
          <p className="animate-boom text-8xl">🏹</p>
          <p className="mt-4 text-2xl font-black">
            {name(shot.hunterId)} bắn {name(shot.targetId)}!
          </p>
        </div>
      )}
    </div>
  );
}

/** What I do in this phase. */
function Panel({
  v,
  name,
  act,
  me,
}: GameProps & { v: View; name: (id: string | null | undefined) => string; act: (t: string, d?: unknown) => unknown }) {
  const box = "space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line";
  const others = v.alive.filter((id) => id !== me.id);

  if (v.phase === "reveal") {
    return (
      <p className={`${box} text-center text-sm text-dim`}>
        {v.me.playing
          ? "Giữ ngón tay lên thẻ vai ở trên để xem, nhớ che màn hình. Đêm đầu tiên bắt đầu ngay sau đây."
          : "Mọi người đang xem vai."}
      </p>
    );
  }

  // the game master and the dead watch the night
  if ((v.phase === "night1" || v.phase === "night2") && (!v.me.playing || !v.me.alive)) {
    const n = v.night;
    if (!n?.picks)
      return <p className={`${box} text-center text-dim`}>🌙 Cả làng đang ngủ… {v.me.playing && "Bạn đã chết, chỉ ngồi xem."}</p>;
    return (
      <div className={`${box} text-sm`}>
        <p className="font-semibold">
          {v.phase === "night1" ? "Đã xác nhận" : "Đã xem kết quả"}: {n.done}/{n.total}
        </p>
        <ul className="space-y-0.5">
          {v.alive.map((id) => (
            <li key={id}>
              {ROLES[v.roles[id]].icon} {name(id)} → {n.picks?.[id] ? name(n.picks[id]) : <span className="text-dim">chưa chọn</span>}
            </li>
          ))}
        </ul>
        {v.phase === "night2" && (
          <p>
            🐺 Sói cắn: <b>{n.wolfTarget ? name(n.wolfTarget) : "không ai"}</b>
            {n.witchChoice?.save && " · 🧪 cứu"}
            {n.witchChoice?.poison && ` · ☠️ độc ${name(n.witchChoice.poison)}`}
          </p>
        )}
      </div>
    );
  }

  if (v.phase === "night1") {
    const n = v.night!;
    const r = v.me.role!;
    const pool = v.alive.filter((id) => (r === "guard" ? id !== v.lastGuard : id !== me.id && !(r === "wolf" && v.roles[id] === "wolf")));
    const ask = { wolf: "Cắn ai đêm nay?", seer: "Soi ai đêm nay?", guard: "Che cho ai đêm nay?" }[r as string] ?? "Bạn nghi ai là sói?";
    return (
      <div className={box}>
        <p className="text-center font-semibold">{ask}</p>
        <div className="grid grid-cols-2 gap-2">
          {pool.map((id) => (
            <button
              key={id}
              type="button"
              disabled={n.confirmed}
              onClick={() => act("pick", { target: id })}
              className={`truncate rounded-xl px-3 py-3 font-semibold ring-1 ${n.myPick === id ? "bg-ember/20 ring-ember" : "ring-line"} disabled:opacity-60`}
            >
              {name(id)}
            </button>
          ))}
        </div>
        {n.confirmed ? (
          <p className="text-center text-sm text-dim">✓ Đã xác nhận. Chờ hết đêm…</p>
        ) : (
          <Button className="w-full" disabled={!n.myPick} onClick={() => act("confirm")}>
            Xác nhận
          </Button>
        )}
      </div>
    );
  }

  if (v.phase === "night2") {
    const n = v.night!;
    const w = n.witch;
    return (
      <div className={box}>
        <p className="text-center text-lg font-bold">{n.result}</p>
        {w && !n.seen && (
          <div className="space-y-2 text-sm">
            {w.victim && w.canHeal && (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={w.save} onChange={(e) => act("witch", { save: e.target.checked, poison: w.poison })} />
                💚 Dùng bình cứu cho {name(w.victim)}
              </label>
            )}
            {w.canPoison && (
              <label className="flex items-center gap-2">
                ☠️ Đầu độc:
                <select
                  value={w.poison ?? ""}
                  onChange={(e) => act("witch", { save: w.save, poison: e.target.value || null })}
                  className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2 py-1.5"
                >
                  <option value="">Không ai</option>
                  {others.map((id) => (
                    <option key={id} value={id}>
                      {name(id)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!w.canHeal && !w.canPoison && <p className="text-dim">Bạn đã dùng hết thuốc.</p>}
          </div>
        )}
        {n.seen ? (
          <p className="text-center text-sm text-dim">✓ Chờ trời sáng…</p>
        ) : (
          <Button className="w-full" onClick={() => act("seen")}>
            {w ? "Xác nhận" : "Đã xem"}
          </Button>
        )}
        {v.seerLog && v.seerLog.length > 1 && (
          <p className="text-xs text-dim">Đã soi: {v.seerLog.map((s) => `${name(s.target)} ${s.wolf ? "🐺" : "✓"}`).join(" · ")}</p>
        )}
      </div>
    );
  }

  if (v.phase === "dawn") {
    const d = v.dawn!;
    return (
      <div className={`${box} text-center`}>
        {d.dead.length ? (
          d.dead.map((id) => (
            <p key={id} className="text-lg">
              💀 <b>{name(id)}</b> đã chết · là {ROLES[v.roles[id]].icon} {ROLES[v.roles[id]].name}
            </p>
          ))
        ) : (
          <p className="text-lg">🕊️ Đêm qua không ai chết</p>
        )}
        {d.suspect && <p className="text-sm text-dim">👁 Dân làng nghi ngờ nhiều nhất: {name(d.suspect)}</p>}
      </div>
    );
  }

  if (v.phase === "hunter") {
    const h = v.hunter!;
    if (h.id !== me.id) return <p className={`${box} text-center`}>🏹 {name(h.id)} đang ngắm bắn…</p>;
    return (
      <div className={box}>
        <p className="text-center font-bold">🏹 Bạn là Thợ săn! Bắn ai trước khi chết?</p>
        <div className="grid grid-cols-2 gap-2">
          {others.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => act("shoot", { target: id })}
              className="truncate rounded-xl px-3 py-3 font-semibold ring-1 ring-danger/50"
            >
              {name(id)}
            </button>
          ))}
        </div>
        <p className="text-center text-xs text-dim">Hết giờ mà chưa bắn thì coi như bỏ.</p>
      </div>
    );
  }

  if (v.phase === "day") {
    return (
      <div className={`${box} text-center`}>
        <p>Thảo luận xem ai là sói. Hết giờ sẽ bỏ phiếu treo cổ.</p>
        {v.dawn?.suspect && <p className="text-sm text-dim">👁 Đêm qua dân làng nghi: {name(v.dawn.suspect)}</p>}
      </div>
    );
  }

  if (v.phase === "vote") {
    if (!v.me.playing || !v.me.alive) return <p className={`${box} text-center text-dim`}>Mọi người đang bỏ phiếu…</p>;
    const mine = v.votes?.[me.id];
    return (
      <div className={box}>
        <p className="text-center font-semibold">Treo cổ ai?</p>
        <div className="grid grid-cols-2 gap-2">
          {v
            .candidates!.filter((id) => id !== me.id)
            .map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => act("vote", { target: id })}
                className={`truncate rounded-xl px-3 py-3 font-semibold ring-1 ${mine === id ? "bg-danger/20 ring-danger" : "ring-line"}`}
              >
                {name(id)}
              </button>
            ))}
          <button
            type="button"
            onClick={() => act("vote", { target: "skip" })}
            className={`rounded-xl px-3 py-3 ring-1 ${mine === "skip" ? "bg-raised ring-ink/50" : "text-dim ring-line"}`}
          >
            Bỏ qua
          </button>
        </div>
        <p className="text-center text-xs text-dim">Đổi phiếu được tới khi hết giờ. Phiếu được công khai.</p>
      </div>
    );
  }

  if (v.phase === "verdict") {
    const vd = v.verdict!;
    return (
      <div className={`${box} text-center`}>
        {vd.hanged ? (
          <p className="text-lg">
            ⚖️ <b>{name(vd.hanged)}</b> bị treo cổ · là {ROLES[v.roles[vd.hanged]].icon} {ROLES[v.roles[vd.hanged]].name}
          </p>
        ) : vd.tie ? (
          <p className="text-lg">⚖️ Hoà phiếu: {vd.tie.map(name).join(", ")}. Chờ quản trò quyết định…</p>
        ) : (
          <p className="text-lg">⚖️ Không ai bị treo cổ</p>
        )}
      </div>
    );
  }
  return null;
}

/** The game master's buttons. */
function GmBar({ v, act, name }: { v: View; act: (t: string, d?: unknown) => unknown; name: (id: string) => string }) {
  const clocked = v.auto;
  const tie = v.phase === "verdict" && v.verdict?.tie;
  const label: Partial<Record<Phase, string>> = {
    reveal: "🌙 Bắt đầu đêm",
    dawn: "☀️ Bắt đầu thảo luận",
    day: "🗳️ Mở bỏ phiếu",
    vote: "⚖️ Chốt phiếu",
    verdict: "🌙 Sang đêm tiếp",
  };
  return (
    <div className="sticky bottom-20 space-y-2 rounded-2xl bg-raised p-3 ring-1 ring-ember/40">
      <p className="text-xs font-semibold uppercase tracking-wider text-ember">🎙️ Quản trò</p>
      {tie ? (
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => act("gm:tie", { choice: "revote" })}>Bầu lại giữa {v.verdict!.tie!.map(name).join(", ")}</Button>
          <Button variant="secondary" onClick={() => act("gm:tie", { choice: "none" })}>
            Không treo ai
          </Button>
        </div>
      ) : clocked ? (
        <p className="text-sm text-dim">Pha này chạy theo đồng hồ, chờ hết giờ.</p>
      ) : (
        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => act("gm:next")}>
            {label[v.phase] ?? "Tiếp tục ▶"}
          </Button>
          {(v.phase === "day" || v.phase === "vote") && (
            <Button variant="secondary" onClick={() => act("gm:extend")}>
              +1 phút
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** My role: hold to see it (others might be looking at my screen). */
function RoleCard({ role, alive, big, wolves }: { role: Role; alive: boolean; big: boolean; wolves: string[] }) {
  const [show, setShow] = useState(false);
  const r = ROLES[role];
  if (!alive) {
    return (
      <p className="rounded-2xl bg-surface p-3 text-center text-sm text-dim ring-1 ring-line">
        💀 Bạn đã chết ({r.icon} {r.name}). Giờ bạn thấy vai của mọi người, đừng nói ra nhé!
      </p>
    );
  }
  return (
    <button
      type="button"
      onPointerDown={() => setShow(true)}
      onPointerUp={() => setShow(false)}
      onPointerLeave={() => setShow(false)}
      onPointerCancel={() => setShow(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`w-full select-none rounded-2xl p-4 text-center ring-1 transition [-webkit-touch-callout:none] ${
        show ? (r.wolf ? "bg-danger/20 ring-danger" : "bg-ember/10 ring-ember") : "bg-surface ring-line"
      } ${big ? "py-10" : ""}`}
    >
      {show ? (
        <>
          <p className={big ? "text-6xl" : "text-3xl"}>{r.icon}</p>
          <p className="mt-1 text-xl font-black">{r.name}</p>
          <p className="mt-1 text-sm text-dim">{r.does}</p>
          {wolves.length > 0 && <p className="mt-1 text-sm font-semibold text-danger">Đồng bọn: {wolves.join(", ")}</p>}
        </>
      ) : (
        <p className={`text-dim ${big ? "text-lg" : "text-sm"}`}>🂠 Giữ ngón tay ở đây để xem vai của bạn</p>
      )}
    </button>
  );
}

function Grid({
  players,
  me,
  dead,
  badge,
  note,
}: {
  players: RoomPlayer[];
  me: string;
  dead?: (id: string) => boolean;
  badge?: (p: RoomPlayer) => string | null;
  note?: (p: RoomPlayer) => string | null;
}) {
  return (
    <ul className="grid grid-cols-4 gap-2">
      {players.map((p) => {
        const isDead = dead?.(p.id);
        const b = badge?.(p);
        const n = note?.(p);
        return (
          <li
            key={p.id}
            className={`relative flex flex-col items-center gap-0.5 rounded-2xl bg-surface p-1.5 ring-1 ring-line ${!p.connected ? "opacity-50" : ""}`}
          >
            <span className={isDead ? "opacity-40 grayscale" : ""}>
              <Avatar url={p.avatarUrl} size={44} />
            </span>
            <span className={`w-full truncate text-center text-[11px] font-semibold ${isDead ? "text-dim line-through" : ""}`}>
              {p.id === me ? "Bạn" : p.name}
            </span>
            {n && <span className="w-full truncate text-center text-[10px] text-ember">{n}</span>}
            {b && <span className="absolute -right-1 -top-2 text-lg">{b}</span>}
            {isDead && <span className="absolute -left-1 -top-2 text-lg">💀</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** At the end: everyone's role and how the dead died. */
function History({ v, name }: { v: View; name: (id: string) => string }) {
  const how = { wolf: "bị sói cắn", poison: "trúng độc", vote: "bị treo cổ", shot: "bị thợ săn bắn" };
  return (
    <ul className="space-y-0.5 text-left text-sm">
      {v.players.map((id) => {
        const d = v.dead.find((x) => x.id === id);
        return (
          <li key={id}>
            {ROLES[v.roles[id]].icon} <b>{name(id)}</b> <span className="text-dim">· {ROLES[v.roles[id]].name}</span>
            {d ? (
              <span className="text-dim">
                {" "}
                · ngày {d.day} {how[d.how]}
              </span>
            ) : (
              <span className="text-gold"> · sống sót</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function WerewolfRules() {
  return (
    <ul className="list-disc space-y-1 pl-5 text-ink/85">
      <li>
        Ngồi cùng nhau. App chia vai bí mật: 🐺 Sói, 🔮 Tiên tri, 🛡️ Bảo vệ, 🧪 Phù thủy, 🏹 Thợ săn, 🧑‍🌾 Dân làng (số vai theo số người).
      </li>
      <li>
        Đêm: ai cũng cúi xuống chọn một người rồi xác nhận, ai cũng phải bấm như nhau nên không lộ vai. Sói chọn cắn, Tiên tri soi, Bảo vệ
        che, còn lại ghi nghi ngờ.
      </li>
      <li>Sáng: app báo ai chết. Cả làng thảo luận 45 giây rồi bỏ phiếu công khai treo cổ một người (có thể bỏ qua).</li>
      <li>Dân thắng khi hết sói. Sói thắng khi số sói bằng số người còn lại.</li>
      <li>Có thể chọn một người làm quản trò thật (không nhận vai, đọc lời dẫn, bấm chuyển bước), hoặc để app tự dẫn theo đồng hồ.</li>
    </ul>
  );
}
