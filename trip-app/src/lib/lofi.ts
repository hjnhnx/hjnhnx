"use client";

/**
 * Ride or Die City's music: a soft lo-fi loop played by Web Audio (no file). The verse: a warm pad on each chord (Fmaj7,
 * Em7, Dm7, Cmaj7), an electric-piano-ish line picking out chord notes lazily (a little swing, rests), a round bass, a
 * gentle kick and rim, faint hats and vinyl crackle, all through a low-pass filter for warmth. Every four times round
 * the verse, the chorus: eight bars (Bbmaj7 Am7 Dm7 Gm7, Bbmaj7 Am7 Gm7 C7: the C7 leading home to the verse's Fmaj7),
 * a soft flute-like tune over it, the drums a touch fuller.
 */

const BPM = 76;
const BEAT = 60 / BPM;
const EIGHTH = BEAT / 2;
/** The chords, one a bar (four beats): the bass's root, the pad's four notes. */
const CHORDS: [string, string[]][] = [
  ["F2", ["F3", "A3", "C4", "E4"]],
  ["E2", ["E3", "G3", "B3", "D4"]],
  ["D2", ["D3", "F3", "A3", "C4"]],
  ["C2", ["C3", "E3", "G3", "B3"]],
];
/** The piano line over each bar: eighths, each an index into the chord one octave up (or "." a rest). Varied bar to bar. */
const LINES = ["0 . 2 3 . 2 1 .", ". 3 . 2 0 . 1 .", "2 . 3 . 1 2 . 0", "3 2 . 1 . . 0 ."];
/** The chorus: its chords, one a bar … */
const CHORUS: [string, string[]][] = [
  ["Bb1", ["Bb2", "D3", "F3", "A3"]],
  ["A1", ["A2", "C3", "E3", "G3"]],
  ["D2", ["D3", "F3", "A3", "C4"]],
  ["G1", ["G2", "Bb2", "D3", "F3"]],
  ["Bb1", ["Bb2", "D3", "F3", "A3"]],
  ["A1", ["A2", "C3", "E3", "G3"]],
  ["G1", ["G2", "Bb2", "D3", "F3"]],
  ["C2", ["C3", "E3", "G3", "Bb3"]],
];
/** … and its tune, in eighths: a note, "-" held on, "." a rest. */
const TUNE = [
  "A4 - C5 D5 - - C5 A4",
  "G4 - - E4 - G4 A4 -",
  "F4 - A4 C5 - - D5 C5",
  "A4 - G4 - F4 - D4 -",
  "A4 - C5 D5 - F5 E5 D5",
  "C5 - - A4 - G4 E4 -",
  "D4 - F4 G4 - A4 Bb4 -",
  "C5 - - - - . . .",
];
/** The song's shape: the verse (four bars) four times, then the chorus (eight bars); round again. */
const VERSE_BARS = CHORDS.length * 4;
const SONG_BARS = VERSE_BARS + CHORUS.length;

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** A note's frequency ("A4": 440 Hz; "C#5", "Bb2"). */
function freq(n: string) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(n)!;
  const semis = NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semis - 69) / 12);
}

export type Lofi = { start: () => void; stop: () => void; close: () => void };

/** The loop, ready to start and stop (`volume`: its loudest, 0–1). Nothing is made till it starts. */
export function lofi(volume = 0.06): Lofi {
  let c: AudioContext | null = null;
  let out: GainNode | null = null;
  let warm: BiquadFilterNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let step = 0; // eighths since the start
  let next = 0;

  const voice = (type: OscillatorType, f: number, at: number, len: number, vol: number, attack: number, detune = 0) => {
    const o = c!.createOscillator();
    const g = c!.createGain();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(warm!);
    o.start(at);
    o.stop(at + len + 0.05);
  };
  const noise = (at: number, len: number, vol: number, type: BiquadFilterType, f: number) => {
    const s = c!.createBufferSource();
    s.buffer = noiseBuf!;
    const fl = c!.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    const g = c!.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(fl).connect(g).connect(warm!);
    s.start(at, Math.random() * 0.8);
    s.stop(at + len + 0.02);
  };
  const kick = (at: number) => {
    const o = c!.createOscillator();
    const g = c!.createGain();
    o.frequency.setValueAtTime(110, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.18);
    g.gain.setValueAtTime(0.7, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    o.connect(g).connect(warm!);
    o.start(at);
    o.stop(at + 0.32);
  };

  /** What sounds on eighth `s`, at `at`. */
  const play = (s: number, at: number) => {
    const bar = Math.floor(s / 8);
    const i = s % 8;
    // where in the song: the verse (its bar), or the chorus (its bar)
    const inSong = bar % SONG_BARS;
    const chorus = inSong >= VERSE_BARS ? inSong - VERSE_BARS : -1;
    const [root, chord] = chorus >= 0 ? CHORUS[chorus] : CHORDS[bar % CHORDS.length];
    // the chorus's tune: a soft flute (a triangle and a sine an octave up, a slow swell), each note held as long as it's written
    if (chorus >= 0) {
      const notes = TUNE[chorus].split(" ");
      const n = notes[i];
      if (n !== "-" && n !== ".") {
        let held = 1;
        while (i + held < 8 && notes[i + held] === "-") held++;
        const len = held * EIGHTH * 1.05;
        voice("triangle", freq(n), at, len + 0.25, 0.085, 0.06);
        voice("sine", freq(n) * 2, at, len + 0.15, 0.018, 0.08);
      }
    }
    // the pad: the whole chord, held the bar, slow to swell (two detuned voices: wide, soft)
    if (i === 0)
      for (const n of chord) {
        voice("sine", freq(n), at, BEAT * 4.2, 0.07, 0.8, -6);
        voice("triangle", freq(n), at, BEAT * 4.2, 0.035, 1.0, 7);
      }
    // the bass: the root on beat 1, again just before beat 3
    if (i === 0 || i === 5) voice("sine", freq(root), at, BEAT * 1.6, 0.32, 0.02);
    // the piano line (a little late on the off-beats: swing)
    // (in the chorus: lighter, so the tune is heard)
    const k = chorus >= 0 && i % 2 ? "." : LINES[bar % LINES.length].split(" ")[i];
    if (k !== ".") {
      const f = freq(chord[Number(k)]) * 2;
      const t = at + (i % 2 ? EIGHTH * 0.12 : 0);
      voice("sine", f, t, BEAT * 1.4, 0.11, 0.01);
      voice("sine", f * 2, t, BEAT * 0.5, 0.02, 0.005);
    }
    // drums: a soft kick on 1 and 3 (and a ghost), a rim on 2 and 4, faint hats on the off-beats
    if (i === 0 || i === 4 || (i === 7 && bar % 2)) kick(at);
    if (i === 2 || i === 6) noise(at, 0.09, 0.16, "bandpass", 1800);
    if (i % 2 === 1) noise(at + EIGHTH * 0.12, 0.04, 0.05, "highpass", 8000);
    // the chorus: an open hat on the off-beats, a kick pushing into beat 3
    if (chorus >= 0 && (i === 3 || i === 7)) noise(at + EIGHTH * 0.12, 0.22, 0.05, "highpass", 6500);
    if (chorus >= 0 && i === 3) kick(at + EIGHTH * 0.5);
    // vinyl crackle, now and then
    if (Math.random() < 0.35) noise(at + Math.random() * EIGHTH, 0.012, 0.04, "highpass", 3000);
  };

  const tick = () => {
    if (!c) return;
    while (next < c.currentTime + 0.15) {
      play(step++, next);
      next += EIGHTH;
    }
  };

  return {
    start() {
      try {
        if (!c) {
          c = new AudioContext();
          out = c.createGain();
          warm = c.createBiquadFilter();
          warm.type = "lowpass";
          warm.frequency.value = 2400;
          warm.Q.value = 0.4;
          warm.connect(out).connect(c.destination);
          noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
        }
        void c.resume();
        out!.gain.cancelScheduledValues(c.currentTime);
        out!.gain.setValueAtTime(0.0001, c.currentTime);
        out!.gain.linearRampToValueAtTime(volume, c.currentTime + 1.2);
        if (timer) return;
        next = c.currentTime + 0.05;
        timer = setInterval(tick, 30);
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
      out.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.4);
    },
    close() {
      this.stop();
      void c?.close();
      c = null;
    },
  };
}
