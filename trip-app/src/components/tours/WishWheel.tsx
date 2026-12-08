"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

type Option = { key: string; place: string };

/** Slice colors, in turn (text color to match). */
const SLICES = [
  { fill: "var(--color-ember)", text: "#fff" },
  { fill: "var(--color-raised)", text: "var(--color-ink)" },
  { fill: "var(--color-gold)", text: "#1a1206" },
  { fill: "var(--color-ember-deep)", text: "#fff" },
];
const SPIN_MS = 4200;

/** A point on the wheel: `deg` clockwise from the top, radius `r`. */
const at = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180;
  return `${(Math.sin(rad) * r).toFixed(2)} ${(-Math.cos(rad) * r).toFixed(2)}`;
};
const short = (s: string) => (s.length > 14 ? s.slice(0, 13) + "…" : s);

/**
 * "Tôi phân vân": spin a wheel of the places people want to go, then confirm the one it
 * lands on (same as "Đồng ý" on that place).
 */
export default function WishWheel({
  options,
  busy,
  onConfirm,
}: {
  options: Option[];
  busy: boolean;
  onConfirm: (o: Option) => void;
}) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState<Option | null>(null);
  const n = options.length;
  const slice = 360 / n;

  const spin = () => {
    const i = Math.floor(Math.random() * n);
    const center = i * slice + slice / 2;
    const jitter = (Math.random() - 0.5) * slice * 0.6; // not always dead centre
    // Turn so slice i ends under the pointer at the top, after a few full turns.
    const target = (360 - center + jitter + 360) % 360;
    const extra = (target - (rotation % 360) + 360) % 360;
    setPicked(null);
    setSpinning(true);
    setRotation(rotation + 360 * 5 + extra);
    setTimeout(() => {
      setSpinning(false);
      setPicked(options[i]);
    }, SPIN_MS);
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-square w-full max-w-72">
        {/* Pointer at the top */}
        <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1 text-2xl drop-shadow" aria-hidden>
          ▼
        </div>
        <svg
          viewBox="-100 -100 200 200"
          className="h-full w-full"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.15, 0.7, 0.15, 1)` : "none",
          }}
          role="img"
          aria-label={`Vòng quay ${n} địa điểm`}
        >
          {options.map((o, i) => {
            // The last slice touches the first: don't give them the same color.
            const c = SLICES[i === n - 1 && i > 0 && i % SLICES.length === 0 ? 1 : i % SLICES.length];
            const from = i * slice;
            const to = from + slice;
            const mid = from + slice / 2;
            return (
              <g key={o.key}>
                <path
                  d={`M 0 0 L ${at(from, 96)} A 96 96 0 ${slice > 180 ? 1 : 0} 1 ${at(to, 96)} Z`}
                  fill={c.fill}
                  stroke="var(--color-bg)"
                  strokeWidth={1.5}
                />
                <text
                  transform={`rotate(${mid - 90})`}
                  x={58}
                  y={0}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={c.text}
                  fontSize={n > 8 ? 8 : 10}
                  fontWeight={700}
                >
                  {short(o.place)}
                </text>
              </g>
            );
          })}
          <circle r={96} fill="none" stroke="var(--color-gold)" strokeWidth={2} />
          <circle r={14} fill="var(--color-surface)" stroke="var(--color-gold)" strokeWidth={2} />
        </svg>
      </div>

      <div aria-live="polite" className="min-h-6 text-center">
        {picked && (
          <p className="text-lg font-bold">
            🎯 Đi <span className="text-ember">{picked.place}</span> nhé!
          </p>
        )}
      </div>

      {picked ? (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={busy} onClick={spin}>
            Quay lại
          </Button>
          <Button disabled={busy} onClick={() => onConfirm(picked)}>
            {busy ? "Đang lưu…" : "Xác nhận đi"}
          </Button>
        </div>
      ) : (
        <Button className="w-full" disabled={spinning} onClick={spin}>
          {spinning ? "Đang quay…" : "🎡 Quay"}
        </Button>
      )}
    </div>
  );
}
