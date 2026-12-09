"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitSoloScore, type SoloResult } from "@/app/actions/games";
import { Button } from "@/components/ui";
import { holdMusic } from "@/lib/bg-music";
import { rankingUrl, SOLO_GAMES } from "@/lib/solo-games";
import GuestNote from "./GuestNote";
import InviteButton from "./InviteButton";
import { PASS_FLAP, PASS_GRAVITY, PASS_GROUND, PASS_H, PASS_PILLAR_W, PASS_SPACING, PASS_W, passGap, passSpeed } from "@/lib/pass-game";

type Phase = "ready" | "playing" | "dead";
type Pillar = { x: number; gapY: number; gap: number; passed: boolean };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; size: number };

const R = 22; // the logo's radius
const HIT = 17; // its hitbox (a bit forgiving)
const PX = 100; // its x
const LOCAL_BEST = "pass-best";

/** Does the logo's hitbox (circle at x, y) touch the rectangle x1..x2 × y1..y2? */
const hits = (x: number, y: number, x1: number, y1: number, x2: number, y2: number) =>
  Math.hypot(x - Math.max(x1, Math.min(x, x2)), y - Math.max(y1, Math.min(y, y2))) < HIT;

/** Little sounds made in code: wing (well, engine) flap, a point, the crash. */
function useSfx() {
  const ctx = useRef<AudioContext | null>(null);
  const tone = useCallback((from: number, to: number, ms: number, vol: number, type: OscillatorType = "sine") => {
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      if (c.state === "suspended") c.resume();
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + ms / 1000);
    } catch {
      /* no audio */
    }
  }, []);
  return useMemo(
    () => ({
      flap: () => tone(180, 90, 90, 0.12, "sawtooth"),
      point: () => {
        tone(880, 880, 70, 0.06);
        setTimeout(() => tone(1320, 1320, 110, 0.06), 70);
      },
      crash: () => {
        tone(160, 40, 400, 0.4);
        tone(900, 100, 250, 0.08, "square");
      },
    }),
    [tone],
  );
}

/**
 * "Vượt Đèo": the group's logo flies through the gaps between the rock pillars of a mountain pass.
 * Tap (or Space) to rev up. One point per pillar; a pillar or the road ends the run.
 * Runs entirely on the phone; only the score is sent (a weekly personal best is saved).
 */
/** `guest`: not logged in: the record stays on this phone, nothing is sent. */
export default function PassGame({ initialBest, guest = false }: { initialBest: number; guest?: boolean }) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<SoloResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [localBest, setLocalBest] = useState(initialBest);
  const sfx = useSfx();

  // everything the loop touches lives in a ref (no re-render per frame)
  const s = useRef({
    phase: "ready" as Phase,
    y: PASS_H / 2 - 40,
    vy: 0,
    t: 0,
    score: 0,
    pillars: [] as Pillar[],
    sparks: [] as Spark[],
    scroll: 0,
    startedAt: 0,
    deadAt: 0,
    shake: 0,
  });
  const logo = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/logo.jpg";
    logo.current = img;
    const stored = Number(localStorage.getItem(LOCAL_BEST)) || 0;
    if (stored > initialBest) setTimeout(() => setLocalBest(stored), 0);
  }, [initialBest]);

  // the app's music waits while you play: the game has its own sounds
  useEffect(() => {
    holdMusic(true);
    return () => holdMusic(false);
  }, []);

  const reset = useCallback(() => {
    Object.assign(s.current, { phase: "ready", y: PASS_H / 2 - 40, vy: 0, score: 0, pillars: [], sparks: [], scroll: 0, shake: 0 });
    setScore(0);
    setResult(null);
    setPhase("ready");
  }, []);

  const die = useCallback(() => {
    const st = s.current;
    if (st.phase !== "playing") return;
    st.phase = "dead";
    st.deadAt = performance.now();
    st.shake = 0.35;
    sfx.crash();
    try {
      navigator.vibrate?.(200);
    } catch {
      /* not supported */
    }
    const final = st.score;
    const ms = Date.now() - st.startedAt;
    setPhase("dead");
    setScore(final);
    if (final > (Number(localStorage.getItem(LOCAL_BEST)) || 0)) {
      localStorage.setItem(LOCAL_BEST, String(final));
    }
    setLocalBest((b) => Math.max(b, final));
    if (final > 0 && !guest) {
      setSaving(true);
      submitSoloScore("pass", final, ms)
        .then((r) => {
          setResult(r);
          if ("record" in r && r.weekBest === final) router.refresh();
        })
        .catch(() => setResult({ error: "Không lưu được điểm (mất mạng?)" }))
        .finally(() => setSaving(false));
    }
  }, [sfx, router, guest]);

  const flap = useCallback(() => {
    const st = s.current;
    if (st.phase === "dead") return;
    if (st.phase === "ready") {
      st.phase = "playing";
      st.startedAt = Date.now();
      st.pillars = [{ x: PASS_W + 60, gapY: PASS_H / 2 - 30, gap: passGap(0), passed: false }];
      setPhase("playing");
    }
    st.vy = PASS_FLAP;
    sfx.flap();
  }, [sfx]);

  // keyboard: Space / ↑
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (s.current.phase === "dead") {
          if (performance.now() - s.current.deadAt > 600) reset();
        } else flap();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [flap, reset]);

  // the loop
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now();

    // stars and two mountain ranges, made once
    const stars = Array.from({ length: 40 }, () => ({
      x: Math.random() * PASS_W,
      y: Math.random() * PASS_H * 0.55,
      r: Math.random() * 1.3 + 0.3,
    }));
    const range = (n: number, lo: number, hi: number) => Array.from({ length: n }, () => lo + Math.random() * (hi - lo));
    const far = range(12, 0.38, 0.6);
    const near = range(10, 0.52, 0.72);

    const fit = () => {
      const w = canvas.clientWidth;
      const dpr = Math.min(devicePixelRatio || 1, 3);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round((w * PASS_H * dpr) / PASS_W);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    const mountains = (peaks: number[], speed: number, color: string) => {
      const seg = PASS_W / (peaks.length - 2);
      const off = (s.current.scroll * speed) % seg;
      const shift = Math.floor((s.current.scroll * speed) / seg);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, PASS_H);
      for (let i = 0; i < peaks.length; i++) ctx.lineTo(i * seg - off, PASS_H * peaks[(i + shift) % peaks.length]);
      ctx.lineTo(PASS_W, PASS_H);
      ctx.fill();
    };

    const pillar = (x: number, top: number, bottom: number, capDown: boolean) => {
      const g = ctx.createLinearGradient(x, 0, x + PASS_PILLAR_W, 0);
      g.addColorStop(0, "#2a1d17");
      g.addColorStop(0.45, "#5b3f30");
      g.addColorStop(1, "#24180f");
      ctx.fillStyle = g;
      ctx.fillRect(x, top, PASS_PILLAR_W, bottom - top);
      // the edge facing the gap: a rocky lip with a glow of the flames
      const lipY = capDown ? bottom - 18 : top;
      ctx.fillStyle = "#6e4b37";
      ctx.fillRect(x - 5, lipY, PASS_PILLAR_W + 10, 18);
      ctx.fillStyle = "rgba(242,107,29,0.55)";
      ctx.fillRect(x - 5, capDown ? bottom - 3 : top, PASS_PILLAR_W + 10, 3);
    };

    const frame = (now: number) => {
      const dt = Math.max(0, Math.min((now - last) / 1000, 1 / 30));
      last = now;
      const st = s.current;
      const groundY = PASS_H - PASS_GROUND;

      // ---- update ----
      if (st.phase === "ready") {
        st.t += dt;
        st.y = PASS_H / 2 - 40 + Math.sin(st.t * 3) * 8;
        st.scroll += 60 * dt;
      } else if (st.phase === "playing") {
        const speed = passSpeed(st.score);
        st.scroll += speed * dt;
        st.vy += PASS_GRAVITY * dt;
        st.y += st.vy * dt;
        if (st.y < R) {
          st.y = R;
          st.vy = 0;
        }
        for (const p of st.pillars) p.x -= speed * dt;
        const lastP = st.pillars[st.pillars.length - 1];
        if (lastP.x < PASS_W - PASS_SPACING) {
          const gap = passGap(st.score);
          const margin = 50;
          const gapY = margin + gap / 2 + Math.random() * (groundY - 2 * margin - gap);
          // don't jump too far from the last gap
          const clamped = Math.max(lastP.gapY - 190, Math.min(lastP.gapY + 190, gapY));
          st.pillars.push({ x: lastP.x + PASS_SPACING, gapY: clamped, gap, passed: false });
        }
        st.pillars = st.pillars.filter((p) => p.x > -PASS_PILLAR_W - 10);
        for (const p of st.pillars) {
          if (!p.passed && p.x + PASS_PILLAR_W < PX - HIT) {
            p.passed = true;
            st.score++;
            setScore(st.score);
            sfx.point();
          }
          // the logo (a circle) against the two pillars, lips included
          const left = p.x - 5;
          const right = p.x + PASS_PILLAR_W + 5;
          if (hits(PX, st.y, left, -1000, right, p.gapY - p.gap / 2) || hits(PX, st.y, left, p.gapY + p.gap / 2, right, groundY)) die();
        }
        if (st.y + HIT > groundY) {
          st.y = groundY - HIT;
          die();
        }
        // flames behind the logo
        for (let i = 0; i < 2; i++) {
          st.sparks.push({
            x: PX - R + 4,
            y: st.y + (Math.random() - 0.5) * 14,
            vx: -80 - Math.random() * 80,
            vy: (Math.random() - 0.5) * 40,
            life: 0.45,
            size: 4 + Math.random() * 5,
          });
        }
      } else if (st.y + HIT < groundY) {
        // dead: fall to the road
        st.vy += PASS_GRAVITY * dt;
        st.y = Math.min(groundY - HIT, st.y + st.vy * dt);
      }
      for (const sp of st.sparks) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
      }
      st.sparks = st.sparks.filter((sp) => sp.life > 0);
      st.shake = Math.max(0, st.shake - dt);

      // ---- draw ----
      const k = canvas.width / PASS_W;
      const sx = st.shake ? (Math.random() - 0.5) * 10 * st.shake * 3 : 0;
      const sy = st.shake ? (Math.random() - 0.5) * 10 * st.shake * 3 : 0;
      ctx.setTransform(k, 0, 0, k, sx * k, sy * k);

      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, "#0a0a18");
      sky.addColorStop(0.55, "#2b1431");
      sky.addColorStop(1, "#6b2a14");
      ctx.fillStyle = sky;
      ctx.fillRect(-10, -10, PASS_W + 20, PASS_H + 20);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (const star of stars) {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      mountains(far, 0.15, "#1b1024");
      mountains(near, 0.35, "#120b14");

      for (const p of st.pillars) {
        pillar(p.x, -10, p.gapY - p.gap / 2, true);
        pillar(p.x, p.gapY + p.gap / 2, groundY, false);
      }

      // the road
      ctx.fillStyle = "#151515";
      ctx.fillRect(-10, groundY, PASS_W + 20, PASS_GROUND + 10);
      ctx.fillStyle = "#f26b1d";
      ctx.fillRect(-10, groundY, PASS_W + 20, 3);
      ctx.fillStyle = "#e8c46a";
      const dash = 34;
      const off = st.scroll % (dash * 2);
      for (let x = -off; x < PASS_W; x += dash * 2) ctx.fillRect(x, groundY + PASS_GROUND / 2 - 2, dash, 4);

      for (const sp of st.sparks) {
        const a = Math.max(0, sp.life / 0.45);
        ctx.fillStyle = `rgba(${255},${Math.round(120 + 100 * a)},${Math.round(30 * a)},${a})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * a, 0, Math.PI * 2);
        ctx.fill();
      }

      // the logo
      ctx.save();
      ctx.translate(PX, st.y);
      ctx.rotate(st.phase === "ready" ? 0 : Math.max(-0.45, Math.min(1.2, st.vy / 650)));
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = "#000";
      ctx.fill();
      ctx.save();
      ctx.clip();
      const img = logo.current;
      if (img?.complete && img.naturalWidth) ctx.drawImage(img, -R * 1.25, -R * 1.2, R * 2.5, R * 2.5);
      ctx.restore();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f26b1d";
      ctx.stroke();
      ctx.restore();

      // the score
      if (st.phase !== "ready") {
        ctx.font = "900 52px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.strokeText(String(st.score), PASS_W / 2, 80);
        ctx.fillStyle = "#fff";
        ctx.fillText(String(st.score), PASS_W / 2, 80);
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [die, sfx]);

  const onPress = (e: React.PointerEvent) => {
    e.preventDefault();
    if (s.current.phase !== "dead") flap();
  };

  const best = Math.max(localBest, score);
  return (
    <div className="mx-auto w-full max-w-[min(430px,calc((100dvh-120px)*0.6))]">
      <div className="relative touch-none select-none overflow-hidden rounded-2xl ring-1 ring-line" onPointerDown={onPress}>
        <canvas ref={canvasRef} className="block aspect-[3/5] w-full" />
        {phase === "ready" && (
          <div className="pointer-events-none absolute inset-x-0 top-[18%] space-y-2 text-center">
            <p className="text-3xl font-black text-white drop-shadow">⛰️ Vượt Đèo</p>
            <p className="animate-pulse text-lg font-semibold text-white/90">Chạm để bay</p>
            {best > 0 && <p className="text-sm text-white/70">Kỷ lục của bạn: {best}</p>}
          </div>
        )}
        {phase === "dead" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-6">
            <div className="w-full space-y-3 rounded-2xl bg-surface/95 p-5 text-center ring-1 ring-line">
              <p className="text-sm font-semibold uppercase tracking-wider text-dim">Toang rồi!</p>
              <p className="text-6xl font-black text-gold">{score}</p>
              {saving ? (
                <p className="text-sm text-dim">Đang lưu điểm…</p>
              ) : result && "error" in result ? (
                <p className="text-sm text-danger">{result.error}</p>
              ) : result ? (
                <div className="space-y-0.5 text-sm">
                  {result.record && <p className="font-bold text-ember">🎉 Kỷ lục mới của bạn!</p>}
                  <p className="text-dim">
                    Tốt nhất tuần này: <b className="text-ink">{result.weekBest}</b>
                    {result.rank && <> · hạng {result.rank}</>}
                  </p>
                  <p className="text-dim">
                    Kỷ lục: <b className="text-ink">{result.best}</b>
                  </p>
                </div>
              ) : (
                <p className="text-sm text-dim">Kỷ lục: {best}</p>
              )}
              <div className="flex gap-2">
                <Button className="flex-1" onClick={reset}>
                  🔁 Chơi lại
                </Button>
                {!guest && (
                  <Link href={rankingUrl("pass")} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-gold ring-1 ring-gold/40">
                    🏆 Xếp hạng
                  </Link>
                )}
              </div>
              {score > 0 && <InviteButton game="pass" score={score} className="w-full" />}
              {guest && <GuestNote url={SOLO_GAMES.pass.url} />}
            </div>
          </div>
        )}
      </div>
      <p className="mt-2 text-center text-xs text-dim">Chạm màn hình (hoặc phím cách) để rồ ga bay lên. Qua mỗi cột đá được 1 điểm.</p>
    </div>
  );
}
