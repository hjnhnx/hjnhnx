"use client";

/**
 * The game's 8-bit music, played by Web Audio (no file): a pulse-wave lead, a thinner pulse arpeggio, a triangle bass and
 * noise drums, the way an old console would. Ten tunes, each looped for about SONG_FOR s, then the next.
 */

/**
 * A tune: its tempo, the lead in eighths (a note, "-" held, "." a rest), each bar's chord (the bass's root, the notes the
 * arpeggio runs through, and how: up, up and back down, or down), the drums' sixteenths in a bar.
 */
type Song = { bpm: number; lead: string[]; chords: [string, string[]][]; arp: "up" | "bounce" | "down"; kick: number[]; snare: number[] };

const SONGS: Song[] = [
  // "Lên đèo": A minor, brisk (Am F C G, then a turn round to E)
  {
    bpm: 150,
    lead: [
      "A4 . C5 E5 A5 . G5 E5",
      "F5 . E5 C5 D5 . C5 A4",
      "G4 . C5 E5 G5 . E5 C5",
      "D5 . B4 G4 B4 C5 D5 .",
      "E5 . E5 A5 G5 E5 C5 E5",
      "F5 . A5 F5 E5 . D5 C5",
      "D5 . G5 D5 B4 . G4 B4",
      "E5 - - . G#4 - B4 .",
    ],
    chords: [
      ["A2", ["A4", "C5", "E5"]],
      ["F2", ["F4", "A4", "C5"]],
      ["C3", ["C4", "E4", "G4"]],
      ["G2", ["G4", "B4", "D5"]],
      ["A2", ["A4", "C5", "E5"]],
      ["F2", ["F4", "A4", "C5"]],
      ["G2", ["G4", "B4", "D5"]],
      ["E2", ["E4", "G#4", "B4"]],
    ],
    arp: "up",
    kick: [0, 8],
    snare: [4, 12],
  },
  // "Đêm trên đèo": E minor, a touch slower and rolling (Em C G D, Em C Am, then B to come home)
  {
    bpm: 128,
    lead: [
      "E5 - G5 . B5 - A5 G5",
      "E5 - - . C5 D5 E5 .",
      "D5 - B4 . G4 - A4 B4",
      "A4 - F#4 . D4 . F#4 A4",
      "B4 . E5 . G5 . F#5 E5",
      "C5 - E5 . G5 - E5 C5",
      "A4 . C5 E5 A5 . G5 E5",
      "F#5 - - . D#5 - B4 .",
    ],
    chords: [
      ["E2", ["E4", "G4", "B4"]],
      ["C3", ["C4", "E4", "G4"]],
      ["G2", ["G4", "B4", "D5"]],
      ["D3", ["D4", "F#4", "A4"]],
      ["E2", ["E4", "G4", "B4"]],
      ["C3", ["C4", "E4", "G4"]],
      ["A2", ["A4", "C5", "E5"]],
      ["B2", ["B3", "D#4", "F#4"]],
    ],
    arp: "bounce",
    kick: [0, 6, 8, 14],
    snare: [4, 12],
  },
  // "Về đích": D major, bright (D Bm G A, D F#m G, then A7 to start again)
  {
    bpm: 140,
    lead: [
      "D5 . F#5 A5 D6 - A5 F#5",
      "B5 - A5 . F#5 . D5 F#5",
      "G5 - B5 . D6 - B5 G5",
      "A5 - - . E5 F#5 G5 .",
      "F#5 . A5 F#5 D5 . F#5 A5",
      "C#6 - A5 . F#5 - C#5 .",
      "B5 . G5 B5 D6 . B5 G5",
      "A5 - G5 . E5 - C#5 .",
    ],
    chords: [
      ["D3", ["D4", "F#4", "A4"]],
      ["B2", ["B3", "D4", "F#4"]],
      ["G2", ["G4", "B4", "D5"]],
      ["A2", ["A4", "C#5", "E5"]],
      ["D3", ["D4", "F#4", "A4"]],
      ["F#2", ["F#4", "A4", "C#5"]],
      ["G2", ["G4", "B4", "D5"]],
      ["A2", ["A4", "C#5", "G5"]],
    ],
    arp: "down",
    kick: [0, 8, 10],
    snare: [4, 12],
  },
  // "Mưa rừng": G minor, slow and low (Gm Eb Bb F, Gm Cm, then D to come home; flats written as sharps)
  {
    bpm: 118,
    lead: [
      "G4 - A#4 . D5 - C5 A#4",
      "D#5 - - . D5 C5 A#4 .",
      "F5 - D5 . A#4 - C5 D5",
      "C5 - A4 . F4 . A4 C5",
      "D5 . G5 . F5 D5 A#4 G4",
      "C5 - D#5 . G5 - F5 D#5",
      "D5 - F#5 . A5 - F#5 D5",
      "D5 - - . A4 - F#4 .",
    ],
    chords: [
      ["G2", ["G4", "A#4", "D5"]],
      ["D#3", ["D#4", "G4", "A#4"]],
      ["A#2", ["A#3", "D4", "F4"]],
      ["F2", ["F4", "A4", "C5"]],
      ["G2", ["G4", "A#4", "D5"]],
      ["C3", ["C4", "D#4", "G4"]],
      ["D3", ["D4", "F#4", "A4"]],
      ["D3", ["D4", "F#4", "A4"]],
    ],
    arp: "bounce",
    kick: [0, 10],
    snare: [8],
  },
  // "Chợ đêm": C major, quick and busy (C G Am F, C G F, then G to start again)
  {
    bpm: 160,
    lead: [
      "C5 E5 G5 E5 C6 - G5 E5",
      "D5 G5 B5 G5 D6 - B5 G5",
      "A5 - E5 . C5 E5 A5 .",
      "F5 A5 C6 A5 F5 . E5 D5",
      "E5 . G5 . C6 . G5 E5",
      "D5 . B4 . G4 . B4 D5",
      "C5 . F5 . A5 . F5 C5",
      "D5 - G5 - B5 - D6 .",
    ],
    chords: [
      ["C3", ["C4", "E4", "G4"]],
      ["G2", ["G4", "B4", "D5"]],
      ["A2", ["A4", "C5", "E5"]],
      ["F2", ["F4", "A4", "C5"]],
      ["C3", ["C4", "E4", "G4"]],
      ["G2", ["G4", "B4", "D5"]],
      ["F2", ["F4", "A4", "C5"]],
      ["G2", ["G4", "B4", "D5"]],
    ],
    arp: "up",
    kick: [0, 4, 8, 12],
    snare: [4, 12],
  },
  // "Cung đường biển": F major, easy-going (F C Dm Bb, F C Bb, then C7 to start again; flats written as sharps)
  {
    bpm: 136,
    lead: [
      "F5 . A5 C6 A5 . F5 A5",
      "G5 - E5 . C5 . E5 G5",
      "A5 - F5 . D5 - F5 A5",
      "A#5 - - . F5 G5 A5 .",
      "C6 . A5 F5 C5 . F5 A5",
      "G5 . C6 G5 E5 . C5 E5",
      "D5 . F5 A#5 D6 . A#5 F5",
      "E5 - G5 . C5 - - .",
    ],
    chords: [
      ["F2", ["F4", "A4", "C5"]],
      ["C3", ["C4", "E4", "G4"]],
      ["D3", ["D4", "F4", "A4"]],
      ["A#2", ["A#3", "D4", "F4"]],
      ["F2", ["F4", "A4", "C5"]],
      ["C3", ["C4", "E4", "G4"]],
      ["A#2", ["A#3", "D4", "F4"]],
      ["C3", ["C4", "E4", "A#4"]],
    ],
    arp: "bounce",
    kick: [0, 8],
    snare: [4, 12],
  },
  // "Sương sớm": B minor, slow (Bm G D A, Bm Em, then F# to come home)
  {
    bpm: 112,
    lead: [
      "B4 - D5 . F#5 - E5 D5",
      "G5 - - . D5 E5 F#5 .",
      "F#5 - A5 . D5 - C#5 D5",
      "E5 - C#5 . A4 . C#5 E5",
      "D5 . F#5 . B5 . A5 F#5",
      "G5 - E5 . B4 - E5 G5",
      "F#5 - A#5 . C#6 - A#5 F#5",
      "F#5 - - . C#5 - A#4 .",
    ],
    chords: [
      ["B2", ["B3", "D4", "F#4"]],
      ["G2", ["G4", "B4", "D5"]],
      ["D3", ["D4", "F#4", "A4"]],
      ["A2", ["A4", "C#5", "E5"]],
      ["B2", ["B3", "D4", "F#4"]],
      ["E2", ["E4", "G4", "B4"]],
      ["F#2", ["F#4", "A#4", "C#5"]],
      ["F#2", ["F#4", "A#4", "C#5"]],
    ],
    arp: "down",
    kick: [0, 10],
    snare: [8],
  },
  // "Phố núi": A major, bouncy (A E F#m D, A E D, then E to start again)
  {
    bpm: 146,
    lead: [
      "A5 . C#6 . E6 - C#6 A5",
      "G#5 - B5 . E5 . G#5 B5",
      "A5 - F#5 . C#5 - F#5 A5",
      "F#5 - - . D5 E5 F#5 .",
      "E5 . A5 C#6 A5 . E5 C#5",
      "B4 . E5 G#5 B5 . G#5 E5",
      "F#5 . A5 . D6 . A5 F#5",
      "E5 - - . B4 - G#4 .",
    ],
    chords: [
      ["A2", ["A4", "C#5", "E5"]],
      ["E2", ["E4", "G#4", "B4"]],
      ["F#2", ["F#4", "A4", "C#5"]],
      ["D3", ["D4", "F#4", "A4"]],
      ["A2", ["A4", "C#5", "E5"]],
      ["E2", ["E4", "G#4", "B4"]],
      ["D3", ["D4", "F#4", "A4"]],
      ["E2", ["E4", "G#4", "B4"]],
    ],
    arp: "up",
    kick: [0, 8, 10],
    snare: [4, 12],
  },
  // "Gió Lào": D minor, fast and driving (Dm Bb C A, Dm Gm, then A to come home; flats written as sharps)
  {
    bpm: 154,
    lead: [
      "D5 . F5 A5 D6 . A5 F5",
      "F5 - D5 . A#4 - D5 F5",
      "E5 - G5 . C6 - G5 E5",
      "C#5 - E5 . A5 - - .",
      "D5 F5 A5 F5 D5 . F5 A5",
      "G5 - A#5 . D6 - A#5 G5",
      "A5 . G5 F5 E5 . C#5 E5",
      "A5 - - . E5 - C#5 .",
    ],
    chords: [
      ["D3", ["D4", "F4", "A4"]],
      ["A#2", ["A#3", "D4", "F4"]],
      ["C3", ["C4", "E4", "G4"]],
      ["A2", ["A4", "C#5", "E5"]],
      ["D3", ["D4", "F4", "A4"]],
      ["G2", ["G4", "A#4", "D5"]],
      ["A2", ["A4", "C#5", "E5"]],
      ["A2", ["A4", "C#5", "E5"]],
    ],
    arp: "bounce",
    kick: [0, 4, 8, 12],
    snare: [4, 12],
  },
  // "Bình minh": E major, wide and warm (E B C#m A, E B A, then B to start again)
  {
    bpm: 132,
    lead: [
      "E5 - G#5 . B5 - G#5 E5",
      "D#5 - F#5 . B5 - F#5 D#5",
      "C#5 . E5 G#5 C#6 - G#5 E5",
      "A5 - - . E5 F#5 G#5 .",
      "B5 . G#5 E5 B4 . E5 G#5",
      "F#5 . D#5 B4 F#5 . B5 A5",
      "A5 . C#6 . E6 - C#6 A5",
      "B5 - - . F#5 - D#5 .",
    ],
    chords: [
      ["E2", ["E4", "G#4", "B4"]],
      ["B2", ["B3", "D#4", "F#4"]],
      ["C#3", ["C#4", "E4", "G#4"]],
      ["A2", ["A4", "C#5", "E5"]],
      ["E2", ["E4", "G#4", "B4"]],
      ["B2", ["B3", "D#4", "F#4"]],
      ["A2", ["A4", "C#5", "E5"]],
      ["B2", ["B3", "D#4", "F#4"]],
    ],
    arp: "down",
    kick: [0, 6, 8, 14],
    snare: [4, 12],
  },
];
/** About how long a tune plays (s) before the other: in whole loops of it. */
const SONG_FOR = 120;
const BAR = 16;
const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const freq = (n: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n)!;
  const midi = 12 * (Number(m[3]) + 1) + NAMES[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
};

/** Each tune made ready: its sixteenth (s), its length (sixteenths), its lead by step ([sixteenths long, frequency]), how many times it loops. */
const TUNES = SONGS.map((song) => {
  const step = 60 / song.bpm / 4;
  const notes = new Map<number, [number, number]>();
  let last = -1;
  song.lead.forEach((bar, b) =>
    bar.split(" ").forEach((tok, i) => {
      const at = b * BAR + i * 2;
      if (tok === "-") {
        if (last >= 0) notes.get(last)![0] += 2;
      } else if (tok !== ".") notes.set((last = at), [2, freq(tok)]);
    }),
  );
  const len = song.lead.length * BAR;
  return { song, step, len, notes, loops: Math.max(1, Math.round(SONG_FOR / (len * step))) };
});
type Tune = (typeof TUNES)[number];
/** The arpeggio's note on sixteenth i of a bar: up the chord, up and back down, or down. */
const arpAt = (arp: Song["arp"], i: number) => (arp === "up" ? i % 3 : arp === "down" ? 2 - (i % 3) : [0, 1, 2, 1][i % 4]);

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

/** The music, ready to start and stop (`volume`: its loudest, 0–1). Nothing is made till it starts. */
export function chiptune(volume = 0.05): Chiptune {
  let c: AudioContext | null = null;
  let out: GainNode | null = null;
  let waves: { lead: PeriodicWave; arp: PeriodicWave; noise: AudioBuffer } | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  // where it's got to: the tune, its sixteenth, the loops of it played; when the next sixteenth sounds
  let tune = 0;
  let step = 0;
  let loops = 0;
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

  /** What sounds on sixteenth `s` of tune `t`, at `at`. */
  const play = (t: Tune, s: number, at: number) => {
    const { song, step: len, notes } = t;
    const i = s % BAR;
    const [root, chord] = song.chords[Math.floor(s / BAR)];
    const n = notes.get(s);
    if (n) note(waves!.lead, n[1], at, n[0] * len, 0.32);
    note(waves!.arp, freq(chord[arpAt(song.arp, i)]), at, len * 0.9, 0.1);
    // the bass: the root on the eighths, an octave up on the off-beats
    if (i % 2 === 0) note("triangle", freq(root) * (i % 4 === 2 ? 2 : 1), at, len * 1.8, 0.55);
    if (song.kick.includes(i)) kick(at);
    if (song.snare.includes(i)) noise(at, 0.12, 0.35, 1200);
    if (i % 2 === 1) noise(at, 0.03, 0.12, 7000);
  };

  const tick = () => {
    if (!c) return;
    while (next < c.currentTime + 0.12) {
      const t = TUNES[tune];
      play(t, step, next);
      next += t.step;
      if (++step < t.len) continue;
      // the end of a loop: again, or (played long enough) the next tune
      step = 0;
      if (++loops >= t.loops) [tune, loops] = [(tune + 1) % TUNES.length, 0];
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
