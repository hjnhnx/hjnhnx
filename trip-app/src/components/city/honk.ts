// A horn, made up on the spot (no sound files): a car's, two low notes together, loud; a motorbike's, one high note, short
// and quieter. `vol` (0–1): how near it is.

let ctx: AudioContext | null = null;

export function honk(kind: "car" | "bike", vol: number) {
  if (vol <= 0.02 || typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    const len = kind === "car" ? 0.34 : 0.18;
    const peak = (kind === "car" ? 0.1 : 0.05) * vol;
    const gain = ctx.createGain();
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = kind === "car" ? 1400 : 2600;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.015);
    gain.gain.setValueAtTime(peak, t + len - 0.05);
    gain.gain.linearRampToValueAtTime(0, t + len);
    tone.connect(gain).connect(ctx.destination);
    for (const f of kind === "car" ? [392, 494] : [880]) {
      const o = ctx.createOscillator();
      o.type = kind === "car" ? "square" : "triangle";
      o.frequency.value = f;
      o.connect(tone);
      o.start(t);
      o.stop(t + len + 0.02);
    }
  } catch {}
}
