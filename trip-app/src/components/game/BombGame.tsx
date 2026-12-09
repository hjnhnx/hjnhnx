"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import Avatar from "@/components/Avatar";
import { Alert, Button } from "@/components/ui";

type Player = { id: string; name: string; avatarUrl: string; connected: boolean; alive: boolean };
type Room = {
  code: string;
  hostId: string;
  state: "lobby" | "playing" | "between" | "ended";
  holderId: string | null;
  roundStartedAt: number;
  tyreOwner?: string;
  winnerId: string | null;
  booms: string[];
  players: Player[];
};
type Question = { id: string; kind: "math" | "color"; prompt: string; color?: string; options: string[] };
type Turn = { question: Question | null; lockedUntil: number; passReady: boolean };

const COLOR_HEX: Record<string, string> = {
  ĐỎ: "#ef4444",
  "XANH LÁ": "#22c55e",
  "XANH DƯƠNG": "#3b82f6",
  VÀNG: "#eab308",
  TÍM: "#a855f7",
  CAM: "#f97316",
  HỒNG: "#ec4899",
};

/** Short beeps for the ticking bomb (no sound file needed). */
function useBeeper() {
  const ctx = useRef<AudioContext | null>(null);
  return useCallback((freq: number, ms: number, volume = 0.08) => {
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
}

const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* not supported */
  }
};

/**
 * "Chuyền lốp": rooms of 2–12 people on the game server (Socket.IO). Each round a tyre (said to be
 * some group member's) bursts at a moment only the server knows; whoever holds it answers a quick
 * question, then passes it on. Burst in your hands = out; the last one standing wins.
 */
export default function BombGame({
  serverUrl,
  token,
  me,
  names,
}: {
  serverUrl: string;
  token: string;
  me: { id: string; name: string };
  names: string[]; // the group's names, for "Lốp xe của … sắp nổ"
}) {
  const router = useRouter();
  const params = useSearchParams();
  const path = usePathname();
  const socketRef = useRef<Socket | null>(null);
  const [status, setStatus] = useState<"waking" | "connecting" | "online" | "offline">("connecting");
  const [room, setRoom] = useState<Room | null>(null);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState(params.get("code") ?? "");
  const [boom, setBoom] = useState<string | null>(null); // victim id, shown for a moment
  const [wrong, setWrong] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const beep = useBeeper();
  const autoJoined = useRef(false);

  // Connect (a free Render server sleeps: it may take ~30–50 s to wake up).
  useEffect(() => {
    let alive = true;
    const slow = setTimeout(() => alive && setStatus((s) => (s === "connecting" ? "waking" : s)), 2500);
    const s = io(serverUrl, { auth: { token }, transports: ["websocket", "polling"], reconnectionDelayMax: 4000 });
    s.on("connect", () => {
      setStatus("online");
      setError(null);
    });
    s.on("connect_error", (e) => {
      if (e.message === "unauthorized") setError("Phiên chơi đã hết hạn, hãy tải lại trang.");
    });
    s.on("disconnect", () => setStatus("offline"));
    s.on("room", (r: Room) => {
      setRoom(r);
      if (r.holderId !== me.id) setTurn(null);
    });
    s.on("turn", (t: Turn) => setTurn(t));
    s.on("passed", ({ to }: { to: string }) => {
      if (to === me.id) vibrate([120, 60, 120]);
    });
    s.on("boom", ({ victimId }: { victimId: string }) => {
      setBoom(victimId);
      vibrate(victimId === me.id ? [600, 100, 600] : 200);
      setTimeout(() => setBoom(null), 2800);
    });
    socketRef.current = s;
    return () => {
      alive = false;
      clearTimeout(slow);
      s.disconnect();
    };
  }, [serverUrl, token, me.id]);

  // Back in the room after a reconnect.
  const roomCode = room?.code;
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || status !== "online") return;
    if (roomCode) socket.emit("join", { code: roomCode }, () => {});
    else if (!autoJoined.current && params.get("code")) {
      autoJoined.current = true;
      socket.emit("join", { code: params.get("code") }, (r: { error?: string }) => r?.error && setError(r.error));
    }
  }, [status, roomCode, params]);

  // Ticking: faster the longer the tyre has been around (the real fuse stays secret).
  const playing = room?.state === "playing";
  const holding = playing && room?.holderId === me.id;
  const started = room?.roundStartedAt ?? 0;
  useEffect(() => {
    if (!playing) return;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const elapsed = Date.now() - started;
      beep(holding ? 1100 : 800, 60, holding ? 0.12 : 0.04);
      setNow(Date.now());
      t = setTimeout(tick, Math.max(160, 900 - elapsed / 45));
    };
    tick();
    return () => clearTimeout(t);
  }, [playing, holding, started, beep]);

  const emit = (ev: string, data?: unknown) =>
    new Promise<{ error?: string; ok?: boolean; correct?: boolean; code?: string }>((res) => socketRef.current?.emit(ev, data ?? {}, res));

  const create = async () => {
    setError(null);
    const r = await emit("create", { names });
    if (r.error) setError(r.error);
    else router.replace(`${path}?code=${r.code}`, { scroll: false });
  };
  const join = async () => {
    setError(null);
    const r = await emit("join", { code: code.trim() });
    if (r.error) setError(r.error);
    else router.replace(`${path}?code=${r.code}`, { scroll: false });
  };
  const leave = () => {
    socketRef.current?.emit("leave");
    setRoom(null);
    setTurn(null);
    router.replace(path, { scroll: false });
  };
  const start = async () => {
    setError(null);
    const r = await emit("start");
    if (r.error) setError(r.error);
  };
  const answer = async (choice: string) => {
    if (!turn?.question) return;
    const r = await emit("answer", { questionId: turn.question.id, choice });
    if (r.correct === false) {
      setWrong(true);
      vibrate(80);
      setTimeout(() => setWrong(false), 600);
    }
  };
  const share = async () => {
    const url = `${location.origin}/game?code=${room?.code}`;
    const text = `🛞 Vào chơi Chuyền lốp với ${me.name}! Mã phòng ${room?.code}`;
    try {
      if (navigator.share) await navigator.share({ title: "Chuyền lốp", text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setError(null);
        alert("Đã copy link phòng");
      }
    } catch {
      /* cancelled */
    }
  };

  /* ------------------------------- screens ------------------------------- */

  if (error && !room && status !== "online") return <Alert>{error}</Alert>;

  if (status !== "online" && !room) {
    return (
      <div className="space-y-3 rounded-2xl bg-surface p-6 text-center ring-1 ring-line">
        <p className="animate-bounce text-5xl">🛞</p>
        <p className="font-semibold">{status === "waking" ? "Đang đánh thức máy chủ game…" : "Đang kết nối…"}</p>
        {status === "waking" && <p className="text-sm text-dim">Máy chủ miễn phí ngủ khi không ai chơi, lần đầu có thể mất tới 1 phút.</p>}
      </div>
    );
  }

  if (!room) {
    return (
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
          <Button className="w-full !py-3.5 text-lg" onClick={create}>
            🛞 Tạo phòng mới
          </Button>
          <div className="flex items-center gap-3 text-xs text-dim">
            <span className="h-px flex-1 bg-line" />
            hoặc vào phòng của bạn bè
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              onKeyDown={(e) => e.key === "Enter" && code.length === 4 && join()}
              inputMode="numeric"
              placeholder="Mã phòng 4 số"
              className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2.5 text-center text-lg tracking-[0.4em] outline-none focus:border-ember"
            />
            <Button variant="secondary" disabled={code.length !== 4} onClick={join}>
              Vào
            </Button>
          </div>
          {error && <Alert>{error}</Alert>}
        </div>
        <Rules />
      </div>
    );
  }

  const isHost = room.hostId === me.id;
  const holder = room.players.find((p) => p.id === room.holderId);
  const meAlive = room.players.find((p) => p.id === me.id)?.alive;
  const winner = room.players.find((p) => p.id === room.winnerId);
  const victim = room.players.find((p) => p.id === boom);
  const targets = room.players.filter((p) => p.alive && p.connected && p.id !== me.id);
  const locked = !!turn && turn.lockedUntil > now;

  return (
    <div className={`space-y-4 ${holding ? "animate-pulse-slow" : ""}`}>
      {/* room bar */}
      <div className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-2 ring-1 ring-line">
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

      {(room.state === "playing" || room.state === "between") && room.tyreOwner && (
        <p className="rounded-2xl bg-danger/10 px-3 py-2.5 text-center font-bold ring-1 ring-danger/40">
          🛞 Lốp xe của <span className="text-danger">{room.tyreOwner}</span> {room.state === "playing" ? "sắp nổ!" : "đã nổ!"}
        </p>
      )}

      {/* players */}
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {room.players.map((p) => {
          const hasBomb = p.id === room.holderId && room.state === "playing";
          return (
            <li
              key={p.id}
              className={`relative flex flex-col items-center gap-1 rounded-2xl p-2 ring-1 transition ${
                hasBomb ? "bg-danger/20 ring-danger" : "bg-surface ring-line"
              } ${!p.alive ? "opacity-40 grayscale" : ""} ${!p.connected ? "opacity-50" : ""}`}
            >
              <Avatar url={p.avatarUrl} size={52} />
              <span className="w-full truncate text-center text-xs font-semibold">{p.id === me.id ? "Bạn" : p.name}</span>
              {hasBomb && <span className="absolute -right-1 -top-2 animate-spin-slow text-2xl">🛞</span>}
              {!p.alive && <span className="absolute -right-1 -top-2 text-2xl">💀</span>}
              {room.state === "lobby" && p.id === room.hostId && <span className="absolute -left-1 -top-2 text-lg">👑</span>}
            </li>
          );
        })}
      </ul>

      {/* lobby */}
      {room.state === "lobby" && (
        <div className="space-y-2 text-center">
          {isHost ? (
            <Button className="w-full !py-3.5 text-lg" disabled={room.players.filter((p) => p.connected).length < 2} onClick={start}>
              {room.players.filter((p) => p.connected).length < 2 ? "Chờ thêm người vào…" : `▶ Bắt đầu (${room.players.length} người)`}
            </Button>
          ) : (
            <p className="text-dim">Chờ chủ phòng bắt đầu…</p>
          )}
          <p className="text-xs text-dim">Bấm “Mời” để gửi link, hoặc đọc mã phòng cho mọi người.</p>
        </div>
      )}

      {/* playing */}
      {room.state === "playing" &&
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
                      onClick={() => socketRef.current?.emit("pass", { to: p.id })}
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
              🛞 Lốp đang ở tay <b className="text-danger">{holder?.name ?? "…"}</b>
            </p>
            <p className="text-sm text-dim">{meAlive ? "Cầu cho nó đừng lăn về phía bạn 🙏" : "Bạn đã bị loại, ngồi xem tiếp nhé"}</p>
          </div>
        ))}

      {room.state === "between" && (
        <p className="rounded-2xl bg-surface p-4 text-center text-dim ring-1 ring-line">Ván tiếp theo bắt đầu sau vài giây…</p>
      )}

      {room.state === "ended" && (
        <div className="space-y-3 rounded-2xl bg-gold/10 p-4 text-center ring-1 ring-gold/40">
          <p className="text-5xl">🏆</p>
          <p className="text-xl font-black">{winner ? (winner.id === me.id ? "Bạn thắng!" : `${winner.name} thắng!`) : "Ván kết thúc"}</p>
          {room.booms.length > 0 && (
            <p className="text-sm text-dim">
              Nổ lốp lần lượt: {room.booms.map((id) => room.players.find((p) => p.id === id)?.name ?? "?").join(" → ")}
            </p>
          )}
          {isHost ? (
            <Button className="w-full" onClick={start}>
              🔁 Chơi lại
            </Button>
          ) : (
            <p className="text-sm text-dim">Chờ chủ phòng mở ván mới…</p>
          )}
        </div>
      )}

      {error && <Alert>{error}</Alert>}

      {/* explosion */}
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

function Rules() {
  return (
    <div className="space-y-2 rounded-2xl bg-surface p-4 text-sm ring-1 ring-line">
      <p className="font-semibold text-gold">Luật chơi</p>
      <ul className="list-disc space-y-1 pl-5 text-ink/85">
        <li>Mỗi ván có một chiếc lốp “của ai đó trong nhóm” sắp nổ, rơi vào tay một người ngẫu nhiên. Không ai biết lúc nào nó nổ.</li>
        <li>Đang cầm lốp: trả lời đúng câu hỏi nhanh rồi chọn người để chuyền. Sai thì bị khoá 2 giây.</li>
        <li>Lốp nổ trong tay ai thì người đó bị loại. Người cuối cùng còn trụ lại thắng.</li>
      </ul>
    </div>
  );
}
