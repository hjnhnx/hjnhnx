"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import { Button } from "@/components/ui";
import { run, useNow, vibrate, type GameProps } from "./useGameRoom";

type Question = { id: string; kind: "math" | "color"; prompt: string; color?: string; options: string[] };
type View = {
  phase: "between" | "playing" | "over";
  holderId: string | null;
  roundStartedAt: number;
  tyreOwner?: string;
  alive: string[];
  booms: string[];
  winnerId: string | null;
  turn: { question: Question | null; lockedUntil: number; passReady: boolean } | null;
};

const COLOR_HEX: Record<string, string> = {
  ĐỎ: "#ef4444",
  "XANH LÁ": "#22c55e",
  "XANH DƯƠNG": "#3b82f6",
  VÀNG: "#eab308",
  TÍM: "#a855f7",
  CAM: "#f97316",
  HỒNG: "#ec4899",
};

/** Sounds made in code (no files): short beeps for the ticking, and the "BỤP" of a bursting tyre. */
function useSounds() {
  const ctx = useRef<AudioContext | null>(null);
  const beep = useCallback((freq: number, ms: number, volume = 0.08) => {
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      if (c.state === "suspended") c.resume();
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = freq;
      g.gain.value = volume;
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + ms / 1000);
    } catch {
      /* no audio */
    }
  }, []);

  /** A burst: a short blast of noise (the air) over a falling low thump (the tyre). */
  const pop = useCallback((loud: boolean) => {
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      if (c.state === "suspended") c.resume();
      const t = c.currentTime;
      const peak = loud ? 0.9 : 0.5;

      const len = Math.floor(c.sampleRate * 0.5);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const noise = c.createBufferSource();
      noise.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(4000, t);
      filter.frequency.exponentialRampToValueAtTime(300, t + 0.4);
      const ng = c.createGain();
      ng.gain.setValueAtTime(peak, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      noise.connect(filter).connect(ng).connect(c.destination);
      noise.start(t);

      const thump = c.createOscillator();
      thump.type = "sine";
      thump.frequency.setValueAtTime(140, t);
      thump.frequency.exponentialRampToValueAtTime(40, t + 0.3);
      const tg = c.createGain();
      tg.gain.setValueAtTime(peak, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      thump.connect(tg).connect(c.destination);
      thump.start(t);
      thump.stop(t + 0.4);
    } catch {
      /* no audio */
    }
  }, []);

  return { beep, pop };
}

/**
 * "Chuyền lốp": each round a tyre (said to be some group member's) bursts at a moment only the
 * server knows; whoever holds it answers a quick question, then passes it on. Burst in your
 * hands = out; the last one standing wins.
 */
export default function TyreGame(props: GameProps) {
  const { room, me, game } = props;
  const v = room.view as View | null;
  const [boom, setBoom] = useState<string | null>(null); // victim id, shown for a moment
  const [wrong, setWrong] = useState(false);
  const { beep, pop } = useSounds();

  useEffect(() => {
    const offPassed = game.on<{ to: string }>("passed", ({ to }) => to === me.id && vibrate([120, 60, 120]));
    const offBoom = game.on<{ victimId: string }>("boom", ({ victimId }) => {
      setBoom(victimId);
      pop(victimId === me.id);
      vibrate(victimId === me.id ? [600, 100, 600] : 200);
      setTimeout(() => setBoom(null), 2800);
    });
    return () => {
      offPassed();
      offBoom();
    };
  }, [game, me.id, pop]);

  // Ticking: faster the longer the tyre has been around (the real fuse stays secret).
  const playing = room.state === "playing" && v?.phase === "playing";
  const holding = playing && v?.holderId === me.id;
  const started = v?.roundStartedAt ?? 0;
  useEffect(() => {
    if (!playing) return;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const elapsed = Date.now() - started;
      beep(holding ? 1100 : 800, 60, holding ? 0.12 : 0.04);
      t = setTimeout(tick, Math.max(160, 900 - elapsed / 45));
    };
    tick();
    return () => clearTimeout(t);
  }, [playing, holding, started, beep]);

  const turn = v?.turn ?? null;
  const now = useNow(!!turn?.lockedUntil, 250);
  const locked = !!turn && turn.lockedUntil > now;

  const isHost = room.hostId === me.id;
  const online = room.players.filter((p) => p.connected).length;
  const name = (id: string | null | undefined) => room.players.find((p) => p.id === id)?.name ?? "?";
  const alive = (id: string) => !v || v.alive.includes(id);
  const victim = room.players.find((p) => p.id === boom);
  const targets = room.players.filter((p) => alive(p.id) && p.connected && p.id !== me.id);

  const answer = async (choice: string) => {
    if (!turn?.question) return;
    const r = await game.emit("act", { type: "answer", data: { questionId: turn.question.id, choice } });
    if (r.correct === false) {
      setWrong(true);
      vibrate(80);
      setTimeout(() => setWrong(false), 600);
    }
  };

  return (
    <div className={`space-y-4 ${holding ? "animate-pulse-slow" : ""}`}>
      {room.state === "playing" && v?.tyreOwner && (
        <p className="rounded-2xl bg-danger/10 px-3 py-2.5 text-center font-bold ring-1 ring-danger/40">
          🛞 Lốp xe của <span className="text-danger">{v.tyreOwner}</span> {v.phase === "playing" ? "sắp nổ!" : "đã nổ!"}
        </p>
      )}

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {room.players.map((p) => {
          const hasTyre = playing && p.id === v?.holderId;
          const out = !alive(p.id);
          return (
            <li
              key={p.id}
              className={`relative flex flex-col items-center gap-1 rounded-2xl p-2 ring-1 transition ${
                hasTyre ? "bg-danger/20 ring-danger" : "bg-surface ring-line"
              } ${out ? "opacity-40 grayscale" : ""} ${!p.connected ? "opacity-50" : ""}`}
            >
              <Avatar url={p.avatarUrl} size={52} />
              <span className="w-full truncate text-center text-xs font-semibold">{p.id === me.id ? "Bạn" : p.name}</span>
              {hasTyre && <span className="absolute -right-1 -top-2 animate-spin-slow text-2xl">🛞</span>}
              {out && <span className="absolute -right-1 -top-2 text-2xl">💀</span>}
              {room.state === "lobby" && p.id === room.hostId && <span className="absolute -left-1 -top-2 text-lg">👑</span>}
            </li>
          );
        })}
      </ul>

      {room.state === "lobby" && (
        <div className="space-y-2 text-center">
          {isHost ? (
            <Button className="w-full !py-3.5 text-lg" disabled={online < 2} onClick={() => run(props, "start")}>
              {online < 2 ? "Chờ thêm người vào…" : `▶ Bắt đầu (${online} người)`}
            </Button>
          ) : (
            <p className="text-dim">Chờ chủ phòng bắt đầu…</p>
          )}
          <p className="text-xs text-dim">Bấm “Mời” để gửi link, hoặc đọc mã phòng cho mọi người.</p>
        </div>
      )}

      {playing &&
        (holding ? (
          <div className="space-y-3 rounded-2xl bg-danger/15 p-4 ring-2 ring-danger">
            <p className="text-center text-lg font-black text-danger">🛞 LỐP ĐANG Ở TAY BẠN!</p>
            {turn?.passReady ? (
              <>
                <p className="text-center text-sm font-semibold">Chuyền cho ai?</p>
                <div className="grid grid-cols-2 gap-2">
                  {targets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => game.emit("act", { type: "pass", data: { to: p.id } })}
                      className="flex items-center gap-2 rounded-xl bg-surface px-3 py-3 text-left font-semibold ring-1 ring-line active:bg-danger/30"
                    >
                      <Avatar url={p.avatarUrl} size={28} />
                      <span className="min-w-0 truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : turn?.question ? (
              <>
                <p className="text-center text-sm text-dim">
                  {turn.question.kind === "color" ? "Chữ này được tô màu gì?" : "Trả lời đúng để được chuyền lốp"}
                </p>
                <p
                  className={`text-center text-4xl font-black ${wrong ? "animate-shake" : ""}`}
                  style={turn.question.color ? { color: turn.question.color } : undefined}
                >
                  {turn.question.prompt}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {turn.question.options.map((o) => (
                    <button
                      key={o}
                      type="button"
                      disabled={locked}
                      onClick={() => answer(o)}
                      className="rounded-xl bg-surface py-4 text-xl font-bold ring-1 ring-line active:bg-raised disabled:opacity-40"
                    >
                      {turn.question!.kind === "color" ? (
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-base">
                          <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: COLOR_HEX[o] }} />
                          {o}
                        </span>
                      ) : (
                        o
                      )}
                    </button>
                  ))}
                </div>
                {locked && <p className="text-center text-sm font-semibold text-danger">Sai rồi! Chờ chút…</p>}
              </>
            ) : null}
          </div>
        ) : (
          <div className="rounded-2xl bg-surface p-4 text-center ring-1 ring-line">
            <p className="text-lg">
              🛞 Lốp đang ở tay <b className="text-danger">{name(v?.holderId)}</b>
            </p>
            <p className="text-sm text-dim">{alive(me.id) ? "Cầu cho nó đừng lăn về phía bạn 🙏" : "Bạn đã bị loại, ngồi xem tiếp nhé"}</p>
          </div>
        ))}

      {room.state === "playing" && v?.phase === "between" && (
        <p className="rounded-2xl bg-surface p-4 text-center text-dim ring-1 ring-line">Ván tiếp theo bắt đầu sau vài giây…</p>
      )}

      {room.state === "ended" && v && (
        <div className="space-y-3 rounded-2xl bg-gold/10 p-4 text-center ring-1 ring-gold/40">
          <p className="text-5xl">🏆</p>
          <p className="text-xl font-black">
            {v.winnerId ? (v.winnerId === me.id ? "Bạn thắng!" : `${name(v.winnerId)} thắng!`) : "Ván kết thúc"}
          </p>
          {v.booms.length > 0 && <p className="text-sm text-dim">Nổ lốp lần lượt: {v.booms.map(name).join(" → ")}</p>}
          {isHost ? (
            <Button className="w-full" onClick={() => run(props, "start")}>
              🔁 Chơi lại
            </Button>
          ) : (
            <p className="text-sm text-dim">Chờ chủ phòng mở ván mới…</p>
          )}
        </div>
      )}

      {victim && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
          <p className="animate-boom text-8xl">💥</p>
          <p className="mt-4 text-3xl font-black text-danger">BỤP! NỔ LỐP!</p>
          <p className="mt-1 text-lg font-semibold">
            {victim.id === me.id ? "Lốp nổ ngay trong tay bạn 😵" : `Lốp nổ ngay trong tay ${victim.name} 😵`}
          </p>
        </div>
      )}
    </div>
  );
}

export function TyreRules() {
  return (
    <ul className="list-disc space-y-1 pl-5 text-ink/85">
      <li>Mỗi ván có một chiếc lốp “của ai đó trong nhóm” sắp nổ, rơi vào tay một người ngẫu nhiên. Không ai biết lúc nào nó nổ.</li>
      <li>Đang cầm lốp: trả lời đúng câu hỏi nhanh rồi chọn người để chuyền. Sai thì bị khoá 2 giây.</li>
      <li>Lốp nổ trong tay ai thì người đó bị loại. Người cuối cùng còn trụ lại thắng.</li>
    </ul>
  );
}
