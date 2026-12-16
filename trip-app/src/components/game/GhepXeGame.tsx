"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { submitSoloScore, type SoloResult } from "@/app/actions/games";
import { Button } from "@/components/ui";
import { drawBike } from "@/lib/moto-draw";
import { MOTO_BIKES, rankingUrl, showScore, SOLO_GAMES, type MotoBike } from "@/lib/solo-games";
import GuestNote from "./GuestNote";
import InviteButton from "./InviteButton";

// "Ghép Xế": a board of Bốc Đầu's rides, two by two. Tap two alike that a line can join with at most
// two bends (through empty squares, round the outside too): they go. The whole board cleared, against the clock.

const COLS = 7; // the board's squares (a phone's width): 28 pairs…
const ROWS = 8;
const W = COLS + 2; // … with a ring of empty squares round it, for the lines going round the outside
const H = ROWS + 2;
const HINT_PENALTY = 30; // tenths of a second added for a hint…
const SHUFFLE_PENALTY = 30; // … and for dealing the board again by hand
const LOCAL_BEST = "ghep-best";
const RIDES = Object.keys(MOTO_BIKES) as MotoBike[];

type Cell = MotoBike | null;
type Phase = "ready" | "playing" | "done";
const DIRS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;

const shuffled = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const inner = (i: number) => {
  const r = Math.floor(i / W);
  const c = i % W;
  return r > 0 && r < H - 1 && c > 0 && c < W - 1;
};

/**
 * The line from square a to square b (alike) in at most 3 straight runs (2 bends) through empty squares:
 * its corners, a first and b last; or null.
 */
function connect(board: Cell[], a: number, b: number): number[] | null {
  const runs = Array<number>(W * H).fill(99);
  const from = Array<number>(W * H).fill(-1);
  runs[a] = 0;
  let frontier = [a];
  for (let n = 1; n <= 3; n++) {
    const next: number[] = [];
    for (const c of frontier) {
      for (const [dr, dc] of DIRS) {
        let r = Math.floor(c / W) + dr;
        let col = (c % W) + dc;
        while (r >= 0 && r < H && col >= 0 && col < W) {
          const i = r * W + col;
          if (i === b) {
            const path = [b, c];
            for (let k = c; from[k] >= 0; k = from[k]) path.push(from[k]);
            return path.reverse();
          }
          if (board[i] !== null) break;
          if (runs[i] > n) {
            runs[i] = n;
            from[i] = c;
            next.push(i);
          }
          r += dr;
          col += dc;
        }
      }
    }
    frontier = next;
  }
  return null;
}

/** A pair that can go now, or null. */
function findMove(board: Cell[]): [number, number] | null {
  const at = new Map<MotoBike, number[]>();
  board.forEach((t, i) => t && at.set(t, [...(at.get(t) ?? []), i]));
  for (const spots of at.values())
    for (let x = 0; x < spots.length; x++)
      for (let y = x + 1; y < spots.length; y++) if (connect(board, spots[x], spots[y])) return [spots[x], spots[y]];
  return null;
}

/** The rides left, dealt again onto the same squares until there's a move. */
function reshuffle(board: Cell[]): Cell[] {
  const spots = board.flatMap((t, i) => (t ? [i] : []));
  for (let tries = 0; tries < 200; tries++) {
    const deal = shuffled(spots.map((i) => board[i]));
    const next = [...board];
    spots.forEach((i, k) => (next[i] = deal[k]));
    if (findMove(next)) return next;
  }
  return board;
}

/** A new board: every ride once, then again at random (28 pairs: each twice), with a move to start with. */
function newBoard(): Cell[] {
  const pairs = [...RIDES, ...shuffled(RIDES).slice(0, (COLS * ROWS) / 2 - RIDES.length)];
  const tiles = shuffled(pairs.flatMap((t) => [t, t]));
  const board = Array<Cell>(W * H).fill(null);
  let k = 0;
  for (let i = 0; i < W * H; i++) if (inner(i)) board[i] = tiles[k++];
  return findMove(board) ? board : reshuffle(board);
}

/** Each ride drawn once, as a little picture (on the phone: the canvas is client only). */
function useThumbs() {
  const [thumbs, setThumbs] = useState<Partial<Record<MotoBike, string>>>({});
  useEffect(() => {
    const out: Partial<Record<MotoBike, string>> = {};
    for (const b of RIDES) {
      const c = document.createElement("canvas");
      c.width = 192;
      c.height = 160;
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      ctx.scale(2, 2);
      ctx.translate(48, 74);
      drawBike(ctx, b, 0);
      out[b] = c.toDataURL();
    }
    setTimeout(() => setThumbs(out), 0);
  }, []);
  return thumbs;
}

const center = (i: number) => `${(i % W) + 0.5},${Math.floor(i / W) + 0.5}`;

export default function GhepXeGame({ initialBest, guest }: { initialBest: number; guest: boolean }) {
  const thumbs = useThumbs();
  const [board, setBoard] = useState<Cell[]>(() => Array<Cell>(W * H).fill(null));
  const [phase, setPhase] = useState<Phase>("ready");
  const [picked, setPicked] = useState<number | null>(null);
  const [line, setLine] = useState<number[] | null>(null); // the last pair's line, for a moment
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [note, setNote] = useState("");
  const [penalty, setPenalty] = useState(0); // tenths of a second
  const [time, setTime] = useState(0); // tenths of a second, as shown
  const [best, setBest] = useState(initialBest);
  const [result, setResult] = useState<SoloResult | null>(null);
  const [saving, setSaving] = useState(false);
  const started = useRef(0);
  const lineTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // the best on this phone (a guest's only record; the lowest time)
  useEffect(() => {
    const local = Number(localStorage.getItem(LOCAL_BEST)) || 0;
    if (local > 0) setTimeout(() => setBest((b) => (b > 0 ? Math.min(b, local) : local)), 0);
  }, []);

  // the clock, while playing
  useEffect(() => {
    if (phase !== "playing") return;
    const t = setInterval(() => setTime(Math.floor((performance.now() - started.current) / 100) + penalty), 100);
    return () => clearInterval(t);
  }, [phase, penalty]);

  const start = () => {
    setBoard(newBoard());
    setPicked(null);
    setLine(null);
    setHint(null);
    setNote("");
    setPenalty(0);
    setTime(0);
    setResult(null);
    started.current = performance.now();
    setPhase("playing");
  };

  const finish = useCallback(
    (penaltyNow: number) => {
      const ms = performance.now() - started.current;
      const score = Math.round(ms / 100) + penaltyNow;
      setTime(score);
      setPhase("done");
      if (best <= 0 || score < best) {
        setBest(score);
        localStorage.setItem(LOCAL_BEST, String(score));
      }
      if (guest) return;
      setSaving(true);
      submitSoloScore("ghep", score, Math.round(ms))
        .then(setResult)
        .catch((e: unknown) => setResult({ error: `Không lưu được (${e instanceof Error ? e.message : "mất mạng?"})` }))
        .finally(() => setSaving(false));
    },
    [best, guest],
  );

  const tap = (i: number) => {
    if (phase !== "playing" || !board[i]) return;
    setHint(null);
    if (picked === null || picked === i) return setPicked(picked === i ? null : i);
    const path = board[picked] === board[i] ? connect(board, picked, i) : null;
    if (!path) return setPicked(i);
    // a pair: both go, the line shows for a moment
    let next = [...board];
    next[picked] = next[i] = null;
    setPicked(null);
    setLine(path);
    clearTimeout(lineTimer.current);
    lineTimer.current = setTimeout(() => setLine(null), 320);
    navigator.vibrate?.(15);
    if (next.every((t) => !t)) {
      setBoard(next);
      finish(penalty);
      return;
    }
    // no move left: dealt again (free)
    if (!findMove(next)) {
      next = reshuffle(next);
      setNote("Hết nước đi, xáo lại! 🔀");
      setTimeout(() => setNote(""), 1500);
    }
    setBoard(next);
  };

  const askHint = () => {
    const m = findMove(board);
    if (!m) return;
    setHint(m);
    setPenalty((p) => p + HINT_PENALTY);
  };

  /** The rides left dealt again on their squares (by hand: it costs time; stuck, it's free and by itself). */
  const shuffle = () => {
    if (phase !== "playing") return;
    setBoard(reshuffle(board));
    setPicked(null);
    setHint(null);
    setPenalty((p) => p + SHUFFLE_PENALTY);
  };

  const left = board.filter(Boolean).length;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 ring-1 ring-line">
        <div className="flex-1">
          <p className="font-mono text-2xl font-black tabular-nums text-gold">{showScore("ghep", time)}</p>
          <p className="text-xs text-dim">
            {phase === "playing" ? `Còn ${left / 2} cặp` : best > 0 ? `Kỷ lục: ${showScore("ghep", best)}` : "Chưa có kỷ lục"}
            {penalty > 0 && phase === "playing" && <span className="whitespace-nowrap text-danger"> · +{penalty / 10}s phạt</span>}
          </p>
        </div>
        {phase === "playing" && (
          <div className="flex gap-1.5">
            <Button variant="secondary" className="!px-2.5 text-sm" onClick={askHint}>
              💡 Gợi ý +{HINT_PENALTY / 10}s
            </Button>
            <Button variant="secondary" className="!px-2.5 text-sm" onClick={shuffle}>
              🔀 Xáo +{SHUFFLE_PENALTY / 10}s
            </Button>
          </div>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-sm">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${W}, minmax(0, 1fr))` }}>
          {board.map((t, i) => {
            const on = picked === i;
            const hinted = hint?.includes(i);
            return t ? (
              <button
                key={i}
                type="button"
                aria-label={MOTO_BIKES[t]}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(i);
                }}
                className={`relative m-[1.5px] aspect-square rounded-lg bg-amber-50 shadow-[0_2px_0_#d6a35c] transition ${
                  on ? "z-10 scale-110 ring-4 ring-ember" : hinted ? "animate-pulse ring-4 ring-sky-400" : "ring-1 ring-amber-300"
                }`}
              >
                {thumbs[t] && (
                  <span
                    className="pointer-events-none absolute inset-0.5 bg-contain bg-center bg-no-repeat"
                    style={{ backgroundImage: `url(${thumbs[t]})` }}
                  />
                )}
              </button>
            ) : (
              <div key={i} className="aspect-square" />
            );
          })}
        </div>
        {line && (
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
            <polyline
              points={line.map(center).join(" ")}
              fill="none"
              stroke="#4ade80"
              strokeWidth={0.12}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        )}
        {note && (
          <p className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-lg font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            {note}
          </p>
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-surface/95 p-6 text-center ring-1 ring-line">
            <p className="text-4xl">🧩</p>
            <p className="text-sm text-ink/85">
              Chạm 2 xe giống nhau mà nối được bằng một đường <b>gấp khúc tối đa 2 lần</b>, đi qua ô trống (cả vòng ngoài bảng): cả hai biến
              mất. Dọn sạch {(COLS * ROWS) / 2} cặp nhanh nhất có thể!
            </p>
            <p className="text-xs text-dim">
              Đồng hồ chạy khi bấm bắt đầu. Hết nước đi thì tự xáo lại (miễn phí); bấm gợi ý cộng {HINT_PENALTY / 10} giây, tự xáo cộng{" "}
              {SHUFFLE_PENALTY / 10} giây.
            </p>
            <Button className="w-full" onClick={start} disabled={Object.keys(thumbs).length === 0}>
              ▶ Bắt đầu
            </Button>
          </div>
        )}

        {phase === "done" && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="w-full space-y-3 rounded-2xl bg-surface/95 p-5 text-center ring-1 ring-line">
              <p className="text-sm font-semibold uppercase tracking-wider text-dim">Dọn sạch bảng!</p>
              <p className="text-5xl font-black tabular-nums text-gold">{showScore("ghep", time)}</p>
              {saving ? (
                <p className="text-sm text-dim">Đang lưu…</p>
              ) : result && "error" in result ? (
                <p className="text-sm text-danger">{result.error}</p>
              ) : result ? (
                <div className="space-y-0.5 text-sm">
                  {result.record && <p className="font-bold text-ember">🎉 Kỷ lục mới của bạn!</p>}
                  <p className="text-dim">
                    Nhanh nhất tuần này: <b className="text-ink">{showScore("ghep", result.weekBest)}</b>
                    {result.rank && <> · hạng {result.rank}</>}
                  </p>
                  <p className="text-dim">
                    Kỷ lục: <b className="text-ink">{showScore("ghep", result.best)}</b>
                  </p>
                </div>
              ) : (
                <p className="text-sm text-dim">Kỷ lục: {showScore("ghep", best)}</p>
              )}
              <div className="flex gap-2">
                <Button className="flex-1" onClick={start}>
                  🔁 Chơi lại
                </Button>
                {!guest && (
                  <Link href={rankingUrl("ghep")} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-gold ring-1 ring-gold/40">
                    🏆 Xếp hạng
                  </Link>
                )}
              </div>
              <InviteButton game="ghep" score={time} className="w-full" />
              {guest && <GuestNote url={SOLO_GAMES.ghep.url} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
