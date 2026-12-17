"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { submitSoloScore, type SoloResult } from "@/app/actions/games";
import { Button } from "@/components/ui";
import { bikeThumb } from "@/lib/bike-thumb";
import { rankingUrl, SOLO_GAMES, type MotoBike } from "@/lib/solo-games";
import GuestNote from "./GuestNote";
import InviteButton from "./InviteButton";

// "Lên Đời": 2048 with Bốc Đầu's rides. Swipe: everything slides one way, two alike that meet become the ride a step up.

const N = 5; // the board at its biggest (a square's key: r * N + c, at any size)
const SMALL = 4; // the board to start with…
const GROW_AT = 10; // … until the first Harley 48: then 5 × 5, growing right and down
const BONUS_FROM = 9; // from the Z1000 up, a ride made brings one a step below with it (half of what it took)
const LOCAL_BEST = "lendoi-best";
const LOCAL_TOP = "lendoi-top";
const LOCAL_SAVE = "lendoi-save";
const SLIDE_MS = 110;

/** The ladder, level 1 (2) to 13 (8192): its ride, name and tile colours. */
const LADDER: { bike: MotoBike; name: string; bg: string; fg: string }[] = [
  { bike: "wheelchair", name: "Xe lăn", bg: "#e7e5e4", fg: "#44403c" },
  { bike: "bicycle", name: "Xe đạp", bg: "#fef3c7", fg: "#78350f" },
  { bike: "tfx", name: "TFX", bg: "#fde68a", fg: "#78350f" },
  { bike: "mt15", name: "MT-15", bg: "#fdba74", fg: "#7c2d12" },
  { bike: "r15", name: "R15", bg: "#fb923c", fg: "#431407" },
  { bike: "xr190l", name: "XR190L", bg: "#f87171", fg: "#450a0a" },
  { bike: "rebel300", name: "Rebel 300", bg: "#f9a8d4", fg: "#500724" },
  { bike: "cl500", name: "CL500", bg: "#c4b5fd", fg: "#2e1065" },
  { bike: "z1000", name: "Z1000", bg: "#86efac", fg: "#052e16" },
  { bike: "h48", name: "Harley 48", bg: "#7dd3fc", fg: "#082f49" },
  { bike: "gs1250", name: "R 1250 GS", bg: "#facc15", fg: "#422006" },
  { bike: "exciter", name: "Exciter", bg: "#dc2626", fg: "#fff7ed" },
  { bike: "dibo", name: "2 cẳng", bg: "#fafafa", fg: "#0c0a09" },
];
const TOP = LADDER.length; // 13: two of these don't merge
const GS = 11;
const value = (lvl: number) => 2 ** lvl;

type Tile = { id: number; lvl: number; r: number; c: number; gone?: boolean; isNew?: boolean; pop?: number };
type Phase = "ready" | "playing" | "milestone" | "done";
type Saved = { cells: number[]; score: number; top: number; ms: number; passed: number[]; size?: number };

let seq = 0;
const nextId = () => ++seq;

/** A new tile: 90% Xe lăn, 9% Xe đạp, 1% TFX. */
const pick = () => {
  const x = Math.random();
  return x < 0.9 ? 1 : x < 0.99 ? 2 : 3;
};

/** A new tile on an empty square of an n × n board (a ride at random, or the one given). */
function spawn(tiles: Tile[], n: number, lvl = pick()): Tile[] {
  const used = new Set(tiles.filter((t) => !t.gone).map((t) => t.r * N + t.c));
  const free = Array.from({ length: N * N }, (_, i) => i).filter((i) => Math.floor(i / N) < n && i % N < n && !used.has(i));
  if (!free.length) return tiles;
  const i = free[Math.floor(Math.random() * free.length)];
  return [...tiles, { id: nextId(), lvl, r: Math.floor(i / N), c: i % N, isNew: true }];
}

/** The square at step j along line i, moving toward step 0. dir: 0 up, 1 right, 2 down, 3 left. */
function cellOf(dir: number, i: number, j: number, n: number): [number, number] {
  if (dir === 3) return [i, j];
  if (dir === 1) return [i, n - 1 - j];
  if (dir === 0) return [j, i];
  return [n - 1 - j, i];
}

/** One swipe: the tiles slid and merged (the merged-away ones marked gone, at their target), the points, whether anything moved. */
function slide(tiles: Tile[], dir: number, n: number) {
  const live = tiles.filter((t) => !t.gone).map((t) => ({ ...t, isNew: false }));
  const at = new Map(live.map((t) => [t.r * N + t.c, t]));
  let gained = 0;
  let moved = false;
  let hi = 0; // the highest level made
  const made: number[] = [];
  for (let i = 0; i < n; i++) {
    let k = 0;
    let last: Tile | null = null;
    let lastMerged = false;
    for (let j = 0; j < n; j++) {
      const [r, c] = cellOf(dir, i, j, n);
      const t = at.get(r * N + c);
      if (!t) continue;
      if (last && !lastMerged && last.lvl === t.lvl && t.lvl < TOP) {
        t.r = last.r;
        t.c = last.c;
        t.gone = true;
        last.lvl++;
        last.pop = nextId();
        gained += value(last.lvl);
        hi = Math.max(hi, last.lvl);
        made.push(last.lvl);
        lastMerged = true;
        moved = true;
        continue;
      }
      const [tr, tc] = cellOf(dir, i, k++, n);
      if (tr !== t.r || tc !== t.c) moved = true;
      t.r = tr;
      t.c = tc;
      last = t;
      lastMerged = false;
    }
  }
  return { tiles: live, gained, moved, hi, made };
}

function canMove(tiles: Tile[], n: number) {
  const live = tiles.filter((t) => !t.gone);
  if (live.length < n * n) return true;
  const lv = new Map(live.map((t) => [t.r * N + t.c, t.lvl]));
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const l = lv.get(r * N + c)!;
      if (l >= TOP) continue;
      if ((c < n - 1 && lv.get(r * N + c + 1) === l) || (r < n - 1 && lv.get((r + 1) * N + c) === l)) return true;
    }
  return false;
}

/** Each ride on the ladder drawn once, as a little picture (the canvas is client only). */
function useThumbs() {
  const [thumbs, setThumbs] = useState<string[]>([]);
  useEffect(() => {
    const out = LADDER.map(({ bike }) => bikeThumb(bike));
    setTimeout(() => setThumbs(out), 0);
  }, []);
  return thumbs;
}

/** Little sounds made in code: a pop rising with the level for a merge, a fanfare for a new ride. */
function useSounds() {
  const ctx = useRef<AudioContext | null>(null);
  const tone = useCallback((freq: number, at: number, ms: number, vol = 0.07) => {
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      if (c.state === "suspended") c.resume();
      const t = c.currentTime + at;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + ms / 1000);
    } catch {
      /* no audio */
    }
  }, []);
  return {
    merge: useCallback((lvl: number) => tone(330 * 2 ** (lvl / 6), 0, 110), [tone]),
    levelUp: useCallback(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 200, 0.09)), [tone]),
  };
}

const fresh = () => spawn(spawn([], SMALL), SMALL);

export default function LenDoiGame({ initialBest, guest }: { initialBest: number; guest: boolean }) {
  const thumbs = useThumbs();
  const sfx = useSounds();
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [score, setScore] = useState(0);
  const [top, setTop] = useState(0); // the highest level this game
  const [size, setSize] = useState(SMALL); // the board: 4 × 4, then 5 × 5
  const [phase, setPhase] = useState<Phase>("ready");
  const [milestone, setMilestone] = useState(0); // the level of the prompt showing (GS or 2 cẳng)
  const [toast, setToast] = useState("");
  const [best, setBest] = useState(initialBest);
  const [bestTop, setBestTop] = useState(0);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [result, setResult] = useState<SoloResult | null>(null);
  const [saving, setSaving] = useState(false);
  const playedMs = useRef(0); // before this sitting
  const sitting = useRef(0); // when this sitting began
  const passed = useRef<number[]>([]); // the milestones already asked about
  const busy = useRef(false); // a slide in flight
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const elapsed = () => playedMs.current + (sitting.current ? performance.now() - sitting.current : 0);

  // this phone's records, and a game left half-played
  useEffect(() => {
    const localBest = Number(localStorage.getItem(LOCAL_BEST)) || 0;
    const localTop = Number(localStorage.getItem(LOCAL_TOP)) || 0;
    let s: Saved | null = null;
    try {
      s = JSON.parse(localStorage.getItem(LOCAL_SAVE) ?? "null");
    } catch {
      /* none */
    }
    setTimeout(() => {
      setBest((b) => Math.max(b, localBest));
      setBestTop(localTop);
      if (s?.cells?.length === N * N) setSaved(s);
    }, 0);
  }, []);

  const save = useCallback((ts: Tile[], sc: number, tp: number, n: number) => {
    const cells = Array<number>(N * N).fill(0);
    ts.filter((t) => !t.gone).forEach((t) => (cells[t.r * N + t.c] = t.lvl));
    const s: Saved = { cells, score: sc, top: tp, ms: Math.round(elapsed()), passed: passed.current, size: n };
    localStorage.setItem(LOCAL_SAVE, JSON.stringify(s));
  }, []);

  const begin = (ts: Tile[], sc: number, tp: number, ms: number, ps: number[], n: number) => {
    setTiles(ts);
    setSize(n);
    setScore(sc);
    setTop(tp);
    setResult(null);
    setToast("");
    playedMs.current = ms;
    sitting.current = performance.now();
    passed.current = ps;
    setSaved(null);
    setPhase("playing");
  };
  const newGame = () => {
    const ts = fresh();
    begin(ts, 0, Math.max(...ts.map((t) => t.lvl)), 0, [], SMALL);
    localStorage.removeItem(LOCAL_SAVE);
  };
  const resume = (s: Saved) => {
    const ts: Tile[] = s.cells.flatMap((lvl, i) => (lvl ? [{ id: nextId(), lvl, r: Math.floor(i / N), c: i % N }] : []));
    begin(ts, s.score, s.top, s.ms, s.passed ?? [], s.size ?? N); // (a game saved before the board grew: 5 × 5)
  };

  const finish = useCallback(
    (sc: number, tp: number) => {
      const ms = elapsed();
      playedMs.current = ms;
      sitting.current = 0;
      setPhase("done");
      localStorage.removeItem(LOCAL_SAVE);
      if (sc > best) {
        setBest(sc);
        localStorage.setItem(LOCAL_BEST, String(sc));
      }
      if (tp > bestTop) {
        setBestTop(tp);
        localStorage.setItem(LOCAL_TOP, String(tp));
      }
      if (guest || sc <= 0) return;
      setSaving(true);
      submitSoloScore("lendoi", sc, Math.round(ms))
        .then(setResult)
        .catch((e: unknown) => setResult({ error: `Không lưu được (${e instanceof Error ? e.message : "mất mạng?"})` }))
        .finally(() => setSaving(false));
    },
    [best, bestTop, guest],
  );

  const flash = (text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1600);
  };

  const move = (dir: number) => {
    if (phase !== "playing" || busy.current) return;
    const { tiles: slid, gained, moved, hi, made } = slide(tiles, dir, size);
    if (!moved) return;
    busy.current = true;
    // the first Harley 48: the board grows right and down (the tiles stay put), before the new tile comes
    const grow = size < N && hi >= GROW_AT;
    const n = grow ? N : size;
    if (grow) setSize(n);
    // from the Z1000 up: the ride a step below, as a bonus (then the usual new tile)
    let after: Tile[] = slid;
    for (const l of made) if (l >= BONUS_FROM) after = spawn(after, n, l - 1);
    after = spawn(after, n);
    const sc = score + gained;
    const newTop = Math.max(top, ...after.filter((t) => !t.gone).map((t) => t.lvl));
    setTiles(after);
    setScore(sc);
    setTop(newTop);
    // (the merged-away tiles slide onto their partner, then go)
    setTimeout(() => {
      setTiles((ts) => ts.filter((t) => !t.gone));
      busy.current = false;
    }, SLIDE_MS);
    if (gained) {
      if (newTop > top) {
        sfx.levelUp();
        navigator.vibrate?.([20, 40, 20]);
      } else sfx.merge(hi);
    }
    // the bonus rides, said (with a new ride, under it)
    const bonus = made.filter((l) => l >= BONUS_FROM);
    const gift = bonus.length ? `🎁 Tặng thêm ${bonus.map((l) => LADDER[l - 2].name).join(", ")}` : "";
    // a new ride: said; the GS and 2 cẳng: asked whether to go on
    if (newTop > top && newTop >= 3) {
      const ms = newTop === GS || newTop === TOP;
      if (ms && !passed.current.includes(newTop)) {
        passed.current = [...passed.current, newTop];
        setMilestone(newTop);
        setTimeout(() => setPhase("milestone"), SLIDE_MS + 150);
      } else
        flash(
          (newTop === 12
            ? "🔥 Exciter thần thánh!"
            : grow
              ? `🏍️ Lên đời ${LADDER[newTop - 1].name}! Bảng mở rộng ${N}×${N}`
              : `🏍️ Lên đời ${LADDER[newTop - 1].name}!`) + (gift ? `\n${gift}` : ""),
        );
    } else if (gift) flash(gift);
    const settled = after.filter((t) => !t.gone);
    if (!canMove(settled, n)) {
      setTimeout(() => finish(sc, newTop), SLIDE_MS + 400);
      return;
    }
    save(settled, sc, newTop, n);
  };
  const moveRef = useRef(move);
  useEffect(() => {
    moveRef.current = move;
  });

  // the arrow keys (and WASD), while playing
  useEffect(() => {
    if (phase !== "playing") return;
    const keys: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
    const onKey = (e: KeyboardEvent) => {
      if (!(e.key in keys) || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest("input,textarea")) return;
      e.preventDefault();
      moveRef.current(keys[e.key]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  const onUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
  };

  const ready = thumbs.length > 0;
  const pct = 100 / size;
  // while a game is on, it takes the whole screen and the page doesn't scroll (until it's ended)
  const full = phase === "playing" || phase === "milestone";
  useEffect(() => {
    if (!full) return;
    const els = [document.documentElement, document.body];
    const was = els.map((e) => [e.style.overflow, e.style.overscrollBehavior]);
    els.forEach((e) => {
      e.style.overflow = "hidden";
      e.style.overscrollBehavior = "none";
    });
    return () => els.forEach((e, i) => ([e.style.overflow, e.style.overscrollBehavior] = was[i]));
  }, [full]);

  return (
    <div className="space-y-3">
      <style>{`@keyframes ld-pop{0%{transform:scale(1)}45%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes ld-new{0%{transform:scale(0)}100%{transform:scale(1)}}
@keyframes ld-glow{0%,100%{box-shadow:0 0 6px 2px rgba(250,204,21,.7)}50%{box-shadow:0 0 16px 6px rgba(239,68,68,.8)}}`}</style>

      <div
        className={
          full
            ? "fixed inset-0 z-[60] flex touch-none flex-col justify-center gap-3 bg-bg px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]"
            : "space-y-3"
        }
      >
        <div
          className={`flex items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 ring-1 ring-line ${full ? "mx-auto w-full" : ""}`}
          style={full ? { maxWidth: "min(28rem, calc(100dvh - 11rem))" } : undefined}
        >
          <div className="flex-1">
            <p className="font-mono text-2xl font-black tabular-nums text-gold">{score.toLocaleString("vi-VN")}</p>
            <p className="text-xs text-dim">
              Kỷ lục: {best > 0 ? best.toLocaleString("vi-VN") : "chưa có"}
              {bestTop > 0 && <> · xe cao nhất: {LADDER[bestTop - 1].name}</>}
            </p>
          </div>
          {top > 0 && phase !== "ready" && thumbs[top - 1] && (
            <div className="text-center">
              <span
                className="mx-auto block h-9 w-11 bg-contain bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${thumbs[top - 1]})` }}
              />
              <p className="text-[10px] font-semibold text-dim">{LADDER[top - 1].name}</p>
            </div>
          )}
        </div>

        <div
          className="relative mx-auto aspect-square w-full max-w-md touch-none select-none rounded-2xl bg-[#3b2f26] p-1.5 ring-1 ring-line"
          style={full ? { maxWidth: "min(28rem, calc(100dvh - 11rem))" } : undefined}
          onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
          onPointerUp={onUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          <div className="relative h-full w-full">
            {Array.from({ length: size * size }, (_, i) => (
              <div
                key={i}
                className="absolute p-[3px]"
                style={{ left: `${(i % size) * pct}%`, top: `${Math.floor(i / size) * pct}%`, width: `${pct}%`, height: `${pct}%` }}
              >
                <div className="h-full w-full rounded-lg bg-white/10" />
              </div>
            ))}
            {tiles.map((t) => {
              const l = LADDER[t.lvl - 1];
              return (
                <div
                  key={t.id}
                  className="absolute p-[3px]"
                  style={{
                    left: `${t.c * pct}%`,
                    top: `${t.r * pct}%`,
                    width: `${pct}%`,
                    height: `${pct}%`,
                    transition: `left ${SLIDE_MS}ms ease-out, top ${SLIDE_MS}ms ease-out, width 300ms ease-out, height 300ms ease-out`,
                    zIndex: t.gone ? 1 : 2,
                  }}
                >
                  <div
                    key={t.pop ?? 0}
                    className="relative h-full w-full overflow-hidden rounded-lg shadow-[0_2px_0_rgba(0,0,0,0.35)]"
                    style={{
                      background: l.bg,
                      color: l.fg,
                      animation: t.isNew
                        ? `ld-new 140ms ease-out ${SLIDE_MS}ms both`
                        : t.pop
                          ? `ld-pop 180ms ease-out ${SLIDE_MS}ms`
                          : t.lvl >= 12
                            ? "ld-glow 1.6s ease-in-out infinite"
                            : undefined,
                    }}
                  >
                    <span className="absolute left-1 top-0.5 text-[9px] font-black leading-none opacity-70">{value(t.lvl)}</span>
                    {thumbs[t.lvl - 1] && (
                      <span
                        className="absolute inset-x-0.5 bottom-3 top-3.5 bg-contain bg-center bg-no-repeat"
                        style={{ backgroundImage: `url(${thumbs[t.lvl - 1]})` }}
                      />
                    )}
                    <span className="absolute inset-x-0 bottom-0.5 truncate px-0.5 text-center text-[9px] font-bold leading-tight">
                      {l.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {toast && (
            <p className="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 whitespace-pre-line text-center text-xl font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              {toast}
            </p>
          )}

          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-2xl bg-surface/95 p-6 text-center ring-1 ring-line">
              <p className="text-4xl">⏫</p>
              <p className="text-sm text-ink/85">
                Vuốt để dồn cả bảng về một phía. <b>2 xe giống nhau đâm vào nhau thì lên đời</b> thành xe bậc trên, được cộng điểm bằng số
                của xe mới. Từ xe lăn lên tới R 1250 GS (2048)… và còn 2 bậc nữa!
              </p>
              <p className="text-xs text-dim">
                Bảng 4×4, ra Harley 48 thì mở rộng thành 5×5. Từ Z1000 trở lên, mỗi lần lên đời được tặng thêm 1 xe bậc ngay dưới. Máy tính
                dùng phím mũi tên. Không có nút đi lại; bảng kín hết nước đi là hết ván.
              </p>
              {saved ? (
                <>
                  <Button className="w-full" onClick={() => resume(saved)} disabled={!ready}>
                    ▶ Chơi tiếp ván dở ({saved.score.toLocaleString("vi-VN")} điểm)
                  </Button>
                  <Button variant="secondary" className="w-full" onClick={newGame} disabled={!ready}>
                    🆕 Ván mới
                  </Button>
                </>
              ) : (
                <Button className="w-full" onClick={newGame} disabled={!ready}>
                  ▶ Bắt đầu
                </Button>
              )}
            </div>
          )}

          {phase === "milestone" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4">
              <div className="w-full space-y-3 rounded-2xl bg-surface/95 p-5 text-center ring-1 ring-line">
                {thumbs[milestone - 1] && (
                  <span
                    className="mx-auto block h-20 w-24 bg-contain bg-center bg-no-repeat"
                    style={{ backgroundImage: `url(${thumbs[milestone - 1]})` }}
                  />
                )}
                {milestone === TOP ? (
                  <>
                    <p className="text-2xl font-black text-gold">🧘 Giác ngộ!</p>
                    <p className="text-sm text-dim">Đi hết các xe rồi, quay về với 2 cẳng (8192).</p>
                  </>
                ) : (
                  <>
                    <p className="text-2xl font-black text-gold">🎉 Lên đời R 1250 GS!</p>
                    <p className="text-sm text-dim">Chạm mốc 2048. Chơi tiếp để săn Exciter thần thánh?</p>
                  </>
                )}
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setPhase("playing");
                      sfx.levelUp();
                    }}
                  >
                    ▶ Chơi tiếp
                  </Button>
                  <Button variant="secondary" className="flex-1" onClick={() => finish(score, top)}>
                    🏁 Dừng
                  </Button>
                </div>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4">
              <div className="w-full space-y-3 rounded-2xl bg-surface/95 p-5 text-center ring-1 ring-line">
                <p className="text-sm font-semibold uppercase tracking-wider text-dim">Hết ván!</p>
                <p className="text-5xl font-black tabular-nums text-gold">{score.toLocaleString("vi-VN")}</p>
                {top > 0 && (
                  <p className="text-sm text-dim">
                    Xe cao nhất: <b className="text-ink">{LADDER[top - 1].name}</b> ({value(top)})
                  </p>
                )}
                {saving ? (
                  <p className="text-sm text-dim">Đang lưu…</p>
                ) : result && "error" in result ? (
                  <p className="text-sm text-danger">{result.error}</p>
                ) : result ? (
                  <div className="space-y-0.5 text-sm">
                    {result.record && <p className="font-bold text-ember">🎉 Kỷ lục mới của bạn!</p>}
                    <p className="text-dim">
                      Cao nhất tuần này: <b className="text-ink">{result.weekBest.toLocaleString("vi-VN")}</b>
                      {result.rank && <> · hạng {result.rank}</>}
                    </p>
                    <p className="text-dim">
                      Kỷ lục: <b className="text-ink">{result.best.toLocaleString("vi-VN")}</b>
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-dim">Kỷ lục: {best.toLocaleString("vi-VN")}</p>
                )}
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={newGame}>
                    🔁 Chơi lại
                  </Button>
                  {!guest && (
                    <Link
                      href={rankingUrl("lendoi")}
                      className="rounded-xl px-3 py-2.5 text-sm font-semibold text-gold ring-1 ring-gold/40"
                    >
                      🏆 Xếp hạng
                    </Link>
                  )}
                </div>
                <InviteButton game="lendoi" score={score} className="w-full" />
                {guest && <GuestNote url={SOLO_GAMES.lendoi.url} />}
              </div>
            </div>
          )}
        </div>

        {phase === "playing" && (
          <Button variant="secondary" className="mx-auto w-full max-w-md" onClick={() => finish(score, top)}>
            🏁 Kết thúc ván, lưu điểm
          </Button>
        )}
      </div>

      <details className="rounded-2xl bg-surface p-3 ring-1 ring-line">
        <summary className="cursor-pointer text-sm font-semibold text-gold">🪜 Thang lên đời (13 bậc)</summary>
        <ol className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {LADDER.map((l, i) => (
            <li
              key={l.bike}
              className={`flex items-center gap-2 rounded-lg p-1 ${i < Math.max(top, bestTop) ? "" : "opacity-45"}`}
              style={{ background: l.bg, color: l.fg }}
            >
              {thumbs[i] && (
                <span className="h-7 w-9 shrink-0 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${thumbs[i]})` }} />
              )}
              <span className="min-w-0 text-xs leading-tight">
                <b>{value(i + 1)}</b>
                <br />
                <span className="truncate">{l.name}</span>
              </span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
