"use client";

/**
 * A little 8-bit loop, played by Web Audio (no file): a pulse-wave lead, a thinner pulse arpeggio, a triangle bass and
 * noise drums, the way an old console would. 8 bars in A minor (Am F C G, then a turn round to E), looped.
 */

// the tune, in eighths: a note, "-" (held), "." (a rest)
const LEAD = [
  "A4 . C5 E5 A5 . G5 E5",
  "F5 . E5 C5 D5 . C5 A4",
  "G4 . C5 E5 G5 . E5 C5",
  "D5 . B4 G4 B4 C5 D5 .",
  "E5 . E5 A5 G5 E5 C5 E5",
  "F5 . A5 F5 E5 . D5 C5",
  "D5 . G5 D5 B4 . G4 B4",
  "E5 - - . G#4 - B4 .",
];
// a bar's chord: the bass's root, and the notes the arpeggio runs through
const CHORDS: [string, string[]][] = [
  ["A2", ["A4", "C5", "E5"]],
  ["F2", ["F4", "A4", "C5"]],
  ["C3", ["C4", "E4", "G4"]],
  ["G2", ["G4", "B4", "D5"]],
  ["A2", ["A4", "C5", "E5"]],
  ["F2", ["F4", "A4", "C5"]],
  ["G2", ["G4", "B4", "D5"]],
  ["E2", ["E4", "G#4", "B4"]],
];
const BPM = 150;
const STEP = 60 / BPM / 4; // a sixteenth, in s
const BAR = 16;
const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const freq = (n: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n)!;
  const midi = 12 * (Number(m[3]) + 1) + NAMES[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
};

/** The lead's notes: [step, sixteenths long, frequency]. */
const leadNotes = (() => {
  const out: [number, number, number][] = [];
  LEAD.forEach((bar, b) =>
    bar.split(" ").forEach((tok, i) => {
      const step = b * BAR + i * 2;
      if (tok === "-") {
        if (out.length) out[out.length - 1][1] += 2;
      } else if (tok !== ".") out.push([step, 2, freq(tok)]);
    }),
  );
  return out;
})();
const LOOP = LEAD.length * BAR;

/** A pulse wave of duty `d` (the 8-bit sound: 0.5 is a square, 0.125 a thin, nasal one). */
function pulse(c: BaseAudioContext, d: number) {
  const n = 32;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) {
    real[k] = (2 / (k * Math.PI)) * Math.sin(2 * Math.PI * k * d);
    imag[k] = (2 / (k * Math.PI)) * (1 - Math.cos(2 * Math.PI * k * d));
  }
  return c.createPeriodicWave(real, imag);
}

export type Chiptune = { start: () => void; stop: () => void; close: () => void };

/** The loop, ready to start and stop (`volume`: its loudest, 0–1). Nothing is made till it starts. */
export function chiptune(volume = 0.05): Chiptune {
  let c: AudioContext | null = null;
  let out: GainNode | null = null;
  let waves: { lead: PeriodicWave; arp: PeriodicWave; noise: AudioBuffer } | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let step = 0;
  let next = 0;

  const note = (wave: PeriodicWave | OscillatorType, f: number, at: number, len: number, vol: number) => {
    const o = c!.createOscillator();
    const g = c!.createGain();
    if (typeof wave === "string") o.type = wave as OscillatorType;
    else o.setPeriodicWave(wave);
    o.frequency.value = f;
    g.gain.setValueAtTime(vol, at);
    g.gain.linearRampToValueAtTime(vol * 0.6, at + len * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, at + len * 0.95);
    o.connect(g).connect(out!);
    o.start(at);
    o.stop(at + len);
  };
  const noise = (at: number, len: number, vol: number, hp: number) => {
    const s = c!.createBufferSource();
    s.buffer = waves!.noise;
    const f = c!.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp;
    const g = c!.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(out!);
    s.start(at, Math.random() * 0.5);
    s.stop(at + len);
  };
  const kick = (at: number) => {
    const o = c!.createOscillator();
    const g = c!.createGain();
    o.frequency.setValueAtTime(150, at);
    o.frequency.exponentialRampToValueAtTime(40, at + 0.12);
    g.gain.setValueAtTime(0.9, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
    o.connect(g).connect(out!);
    o.start(at);
    o.stop(at + 0.15);
  };

  /** What sounds on sixteenth `s` of the loop, at `at`. */
  const play = (s: number, at: number) => {
    const bar = Math.floor(s / BAR);
    const i = s % BAR;
    const [root, chord] = CHORDS[bar];
    for (const [st, len, f] of leadNotes) if (st === s) note(waves!.lead, f, at, len * STEP, 0.32);
    note(waves!.arp, freq(chord[i % 3]), at, STEP * 0.9, 0.1);
    // the bass: the root on the eighths, an octave up on the off-beats
    if (i % 2 === 0) note("triangle", freq(root) * (i % 4 === 2 ? 2 : 1), at, STEP * 1.8, 0.55);
    if (i % 8 === 0) kick(at);
    if (i % 8 === 4) noise(at, 0.12, 0.35, 1200);
    if (i % 2 === 1) noise(at, 0.03, 0.12, 7000);
  };

  const tick = () => {
    if (!c) return;
    while (next < c.currentTime + 0.12) {
      play(step, next);
      step = (step + 1) % LOOP;
      next += STEP;
    }
  };

  return {
    start() {
      try {
        if (!c) {
          c = new AudioContext();
          out = c.createGain();
          out.connect(c.destination);
          const buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
          const d = buf.getChannelData(0);
          for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
          waves = { lead: pulse(c, 0.25), arp: pulse(c, 0.125), noise: buf };
        }
        void c.resume();
        out!.gain.cancelScheduledValues(c.currentTime);
        out!.gain.setValueAtTime(0.0001, c.currentTime);
        out!.gain.linearRampToValueAtTime(volume, c.currentTime + 0.3);
        if (timer) return;
        next = c.currentTime + 0.05;
        timer = setInterval(tick, 25);
        tick();
      } catch {
        /* no sound */
      }
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
      if (!c || !out) return;
      out.gain.cancelScheduledValues(c.currentTime);
      out.gain.setValueAtTime(out.gain.value, c.currentTime);
      out.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.15);
    },
    close() {
      this.stop();
      void c?.close();
      c = null;
    },
  };
}
