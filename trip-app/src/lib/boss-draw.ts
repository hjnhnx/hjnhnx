/**
 * Three of the bosses, drawn by hand: the cat (a fat tabby boss of the street), the red light (a traffic light in a
 * traffic warden's cap, its countdown running, a baton waving) and Death (a hooded skull with a big scythe, a pink
 * helmet on top). Each about 50 units tall, its feet near y = 20, facing left (flip: right).
 */
type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function ell(c: C, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fill();
}
function stroke(c: C, w: number, col: string, draw: () => void) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  draw();
  c.stroke();
}
function rr(c: C, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
/** Dizzy eyes: an x each. */
function xEyes(c: C, pts: [number, number][], r: number, col = "#1c1917") {
  stroke(c, 1.5, col, () => {
    for (const [x, y] of pts) {
      c.moveTo(x - r, y - r);
      c.lineTo(x + r, y + r);
      c.moveTo(x + r, y - r);
      c.lineTo(x - r, y + r);
    }
  });
}

/** The cat boss: a fat orange tabby, a band-aid on its head, a fish bone in its mouth, a bell on a red collar. */
export function drawCat(c: C, x: number, y: number, t: number, asleep: boolean, flip: boolean, stunned: boolean) {
  c.save();
  c.translate(x, y + 2);
  if (flip) c.scale(-1, 1);
  const still = asleep || stunned;
  const ph = still ? 0 : Math.sin(t * 7);
  const sink = asleep ? 3 : 0;
  // the tail: striped, swishing
  const wag = Math.sin(t * (asleep ? 1.5 : 5)) * 0.5;
  const tail = () => {
    c.moveTo(18, 2 + sink);
    c.quadraticCurveTo(33, -4 + wag * 10, 27 + wag * 3, -20 + wag * 6);
  };
  stroke(c, 6.5, "#f59e0b", tail);
  c.setLineDash([3, 4]);
  stroke(c, 6.5, "#b45309", tail);
  c.setLineDash([]);
  // the legs (tucked in, asleep): stepping, white paws
  if (!asleep)
    for (const [lx, s, col] of [
      [-9, ph, "#f59e0b"],
      [-2, -ph, "#d97706"],
      [11, -ph, "#d97706"],
      [17, ph, "#f59e0b"],
    ] as const) {
      rr(c, lx - 3 - s * 2, 7, 6, 11, 3, col);
      ell(c, lx - s * 2.5, 17.5, 3.6, 2.2, "#fff7ed");
    }
  // the body, its stripes, a pale belly
  c.save();
  c.beginPath();
  c.ellipse(4, 4 + sink, 18, 12.5, 0, 0, TAU);
  c.fillStyle = "#f59e0b";
  c.fill();
  c.clip();
  ell(c, 0, 11 + sink, 11, 5.5, "#fff7ed");
  for (let k = 0; k < 4; k++)
    stroke(c, 2.6, "#c2410c", () => {
      c.moveTo(2 + k * 5, -9 + sink);
      c.quadraticCurveTo(5 + k * 5, -2 + sink, 2 + k * 5, 3 + sink);
    });
  c.restore();
  if (asleep) for (const px of [-12, -4]) ell(c, px, 15, 4, 2.4, "#fff7ed");
  // the head
  const hy = -11 + sink;
  for (const s of [-1, 1]) {
    c.fillStyle = "#f59e0b";
    c.beginPath();
    c.moveTo(-11 + s * 5, hy - 8);
    c.lineTo(-11 + s * 12, hy - 20);
    c.lineTo(-11 + s * 12.5, hy - 4);
    c.fill();
    c.fillStyle = "#fda4af";
    c.beginPath();
    c.moveTo(-11 + s * 7, hy - 8);
    c.lineTo(-11 + s * 11, hy - 16);
    c.lineTo(-11 + s * 11, hy - 7);
    c.fill();
  }
  ell(c, -11, hy, 13.5, 12, "#f59e0b");
  // the tabby's "M" and a band-aid
  stroke(c, 1.8, "#c2410c", () => {
    c.moveTo(-16, hy - 7);
    c.lineTo(-14, hy - 11);
    c.lineTo(-11, hy - 8);
    c.lineTo(-8, hy - 11);
    c.lineTo(-6, hy - 7);
  });
  c.save();
  c.translate(-2, hy - 8);
  c.rotate(0.6);
  rr(c, -4.5, -1.6, 9, 3.2, 1.5, "#fde7c7");
  rr(c, -1.4, -1.6, 2.8, 3.2, 0.4, "#f5d0a9");
  c.restore();
  // the muzzle, cheeks
  ell(c, -15, hy + 4.5, 4.8, 3.6, "#fff7ed");
  ell(c, -7, hy + 4.5, 4.8, 3.6, "#fff7ed");
  ell(c, -20, hy + 1.5, 2.2, 1.4, "rgba(251,113,133,0.55)");
  ell(c, -2, hy + 1.5, 2.2, 1.4, "rgba(251,113,133,0.55)");
  c.fillStyle = "#e11d48";
  c.beginPath();
  c.moveTo(-13, hy + 1.5);
  c.lineTo(-9, hy + 1.5);
  c.lineTo(-11, hy + 3.6);
  c.fill();
  // the eyes: green, slit (asleep: shut; stunned: x)
  if (stunned)
    xEyes(
      c,
      [
        [-15.5, hy - 3],
        [-6.5, hy - 3],
      ],
      2.4,
    );
  else if (asleep)
    stroke(c, 1.6, "#1c1917", () => {
      for (const ex of [-15.5, -6.5]) {
        c.moveTo(ex - 2.6, hy - 3);
        c.quadraticCurveTo(ex, hy - 0.8, ex + 2.6, hy - 3);
      }
    });
  else
    for (const ex of [-15.5, -6.5]) {
      ell(c, ex, hy - 3, 3.2, 3.8, "#a3e635");
      ell(c, ex - 0.3, hy - 3, 1, 3, "#111827");
      ell(c, ex + 1, hy - 4.6, 0.9, 0.9, "#fff");
    }
  // whiskers
  stroke(c, 0.8, "rgba(28,25,23,0.65)", () => {
    for (const s of [-1, 1]) {
      c.moveTo(-11 + s * 7, hy + 4);
      c.lineTo(-11 + s * 16, hy + 2);
      c.moveTo(-11 + s * 7, hy + 5.5);
      c.lineTo(-11 + s * 16, hy + 7);
    }
  });
  // a fish bone hanging from its mouth (not asleep)
  if (!asleep) {
    c.save();
    c.translate(-12, hy + 6.5);
    c.rotate(0.25 + Math.sin(t * 5) * 0.08);
    stroke(c, 1.2, "#f8fafc", () => {
      c.moveTo(0, 0);
      c.lineTo(-11, 0);
      for (const bx of [-3, -6, -9]) {
        c.moveTo(bx, -2.6);
        c.lineTo(bx, 2.6);
      }
    });
    c.fillStyle = "#f8fafc";
    c.beginPath();
    c.moveTo(-11, 0);
    c.lineTo(-15, -3);
    c.lineTo(-15, 3);
    c.fill();
    c.restore();
  }
  // the collar and its bell
  stroke(c, 2.4, "#dc2626", () => {
    c.moveTo(-20, hy + 10);
    c.quadraticCurveTo(-11, hy + 14, -2, hy + 10);
  });
  ell(c, -11, hy + 14.5, 2.8, 2.8, "#facc15");
  stroke(c, 0.8, "#a16207", () => {
    c.moveTo(-11, hy + 14.5);
    c.lineTo(-11, hy + 17);
  });
  c.restore();
  if (asleep) {
    c.fillStyle = "#e0e7ff";
    c.font = "bold 11px sans-serif";
    c.fillText("z", x + 8, y - 26 - ((t * 10) % 6));
    c.fillText("Z", x + 14, y - 34 - ((t * 10) % 6));
  }
}

/**
 * The red light: a traffic light in a warden's cap, white gloves, a striped baton waving; its lit lamp has a face (red:
 * cross, yellow: worried, green: grinning) and the countdown under the lamps ticks in its colour.
 */
export function drawLight(c: C, x: number, y: number, t: number, light: string | null, stunned: boolean) {
  c.save();
  c.translate(x, y - 8);
  const step = stunned ? 0 : Math.sin(t * 8) * 3;
  // the feet
  stroke(c, 3, "#1f2937", () => {
    c.moveTo(-6, 24);
    c.lineTo(-6 + step, 31);
    c.moveTo(6, 24);
    c.lineTo(6 - step, 31);
  });
  ell(c, -7 + step, 32, 3.6, 1.8, "#111827");
  ell(c, 7 - step, 32, 3.6, 1.8, "#111827");
  // the arms: the baton waved up, the other hand on the hip
  const wave = stunned ? 0.3 : Math.sin(t * 5) * 0.5;
  c.save();
  c.translate(-15, -2);
  c.rotate(-0.9 + wave);
  stroke(c, 2.6, "#1f2937", () => {
    c.moveTo(0, 0);
    c.lineTo(-10, 0);
  });
  c.translate(-11, 0);
  c.rotate(-0.4);
  for (let k = 0; k < 5; k++) rr(c, -2 - k * 3.4, -1.4, 3.4, 2.8, 0.6, k % 2 ? "#f8fafc" : "#ef4444");
  ell(c, 0, 0, 2.6, 2.6, "#f8fafc");
  c.restore();
  // the back plate: yellow and black stripes; the black front
  c.save();
  c.beginPath();
  c.roundRect(-16, -32, 32, 58, 9);
  c.fillStyle = "#facc15";
  c.fill();
  c.clip();
  c.strokeStyle = "#1c1917";
  c.lineWidth = 3;
  c.beginPath();
  for (let k = -8; k < 8; k++) {
    c.moveTo(-16 + k * 7, 26);
    c.lineTo(16 + k * 7, -32);
  }
  c.stroke();
  c.restore();
  rr(c, -12.5, -28, 25, 50, 6, "#111827");
  // the lamps, each under its hood
  const lamps: [string, string, string][] = [
    ["red", "#ef4444", "#4b1d1d"],
    ["yellow", "#facc15", "#4a3b0b"],
    ["green", "#22c55e", "#0f3a1f"],
  ];
  lamps.forEach(([name, on, off], i) => {
    const ly = -20 + i * 12;
    const lit = light === name;
    if (lit) {
      const glow = c.createRadialGradient(0, ly, 2, 0, ly, 17);
      glow.addColorStop(0, on + "aa");
      glow.addColorStop(1, on + "00");
      c.fillStyle = glow;
      c.beginPath();
      c.arc(0, ly, 17, 0, TAU);
      c.fill();
    }
    ell(c, 0, ly, 5.2, 5.2, lit ? on : off);
    if (lit) ell(c, -1.8, ly - 2, 1.4, 1, "rgba(255,255,255,0.7)");
    stroke(c, 2, "#374151", () => c.arc(0, ly, 6.6, Math.PI * 1.1, Math.PI * 1.9));
    if (lit) {
      if (stunned)
        xEyes(
          c,
          [
            [-2, ly - 0.8],
            [2, ly - 0.8],
          ],
          1.1,
        );
      else {
        ell(c, -2, ly - 0.8, 0.9, 0.9, "#1c1917");
        ell(c, 2, ly - 0.8, 0.9, 0.9, "#1c1917");
        stroke(c, 0.9, "#1c1917", () => {
          if (name === "red") {
            // cross brows, a frown
            c.moveTo(-3.4, ly - 3.4);
            c.lineTo(-0.8, ly - 2.2);
            c.moveTo(3.4, ly - 3.4);
            c.lineTo(0.8, ly - 2.2);
            c.moveTo(-1.8, ly + 2.6);
            c.quadraticCurveTo(0, ly + 1, 1.8, ly + 2.6);
          } else if (name === "yellow") {
            c.moveTo(-1.6, ly + 2);
            c.lineTo(1.6, ly + 2);
          } else c.arc(0, ly + 0.6, 2, 0.15 * Math.PI, 0.85 * Math.PI);
        });
      }
    }
  });
  // the other hand on the hip
  stroke(c, 2.6, "#1f2937", () => {
    c.moveTo(14, -4);
    c.lineTo(22, 3);
    c.lineTo(16, 9);
  });
  ell(c, 16, 9, 2.4, 2.4, "#f8fafc");
  // the countdown, in the lit lamp's colour
  rr(c, -9, 12, 18, 8.5, 2, "#020617");
  const col = lamps.find(([n]) => n === light)?.[1] ?? "#64748b";
  c.fillStyle = col;
  c.font = "bold 8px monospace";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(stunned ? "--" : String(9 - Math.floor(t % 9)).padStart(2, "0"), 0, 16.6);
  // the warden's cap: mustard, a red band, a gold star
  ell(c, 0, -33, 15, 3, "#1c1917");
  c.fillStyle = "#ca8a04";
  c.beginPath();
  c.moveTo(-12, -33);
  c.quadraticCurveTo(-13, -43, 0, -44);
  c.quadraticCurveTo(13, -43, 12, -33);
  c.fill();
  rr(c, -12, -36, 24, 3, 1, "#dc2626");
  c.fillStyle = "#fde047";
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 1.4 : 3.2;
    c.lineTo(Math.cos(a) * r, -40 + Math.sin(a) * r);
  }
  c.fill();
  c.restore();
}

/**
 * Death: floating, a tattered dark robe on a wisp of smoke, a skull in the hood (eyes glowing), a pink helmet on top,
 * a big scythe in a bony hand, an hourglass at the belt, two soul flames going round.
 */
export function drawDeath(c: C, x: number, y: number, t: number, flip: boolean, stunned: boolean) {
  c.save();
  c.translate(x, y - 6 + (stunned ? 0 : Math.sin(t * 3) * 2.5));
  if (flip) c.scale(-1, 1);
  const flame = (a: number, front: boolean) => {
    const fx = Math.cos(a) * 22;
    const fy = Math.sin(a) * 7 - 2;
    if (Math.sin(a) > 0 !== front) return;
    const g = c.createRadialGradient(fx, fy, 0.5, fx, fy, 6);
    g.addColorStop(0, "rgba(233,213,255,0.95)");
    g.addColorStop(0.5, "rgba(168,85,247,0.7)");
    g.addColorStop(1, "rgba(168,85,247,0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(fx, fy, 6, 0, TAU);
    c.fill();
    c.fillStyle = "rgba(216,180,254,0.9)";
    c.beginPath();
    c.moveTo(fx - 2.4, fy);
    c.quadraticCurveTo(fx, fy - 7 - Math.sin(t * 12 + a) * 1.5, fx + 2.4, fy);
    c.arc(fx, fy, 2.4, 0, Math.PI);
    c.fill();
  };
  const orbit = stunned ? 0 : t * 2.2;
  flame(orbit, false);
  flame(orbit + Math.PI, false);
  // the smoke it floats on
  for (let k = 0; k < 3; k++) {
    const p = (t * 0.8 + k / 3) % 1;
    ell(c, Math.sin(k * 2 + t) * 4, 22 + p * 6, 10 - p * 4, 3.5 - p * 1.5, `rgba(76,29,149,${0.35 * (1 - p)})`);
  }
  // the scythe: the shaft, the blade (a glint running along it), a pink ribbon
  stroke(c, 2.6, "#78350f", () => {
    c.moveTo(-17, 24);
    c.quadraticCurveTo(-19, 0, -16, -40);
  });
  const blade = c.createLinearGradient(-16, -48, 16, -32);
  blade.addColorStop(0, "#f8fafc");
  blade.addColorStop(1, "#94a3b8");
  c.fillStyle = blade;
  c.beginPath();
  c.moveTo(-16, -41);
  c.quadraticCurveTo(2, -52, 17, -32);
  c.quadraticCurveTo(1, -41, -16, -35);
  c.fill();
  stroke(c, 0.8, "#475569", () => {
    c.moveTo(-16, -35);
    c.quadraticCurveTo(1, -41, 17, -32);
  });
  if (!stunned) {
    const g = (t * 0.7) % 1;
    ell(c, -14 + g * 29, -42 - Math.sin(g * Math.PI) * 3.5 + g * 9, 1.6, 1.6, "rgba(255,255,255,0.95)");
  }
  c.fillStyle = "#f472b6";
  c.beginPath();
  c.moveTo(-17, -20);
  c.lineTo(-22, -16);
  c.lineTo(-18, -15);
  c.lineTo(-20, -11);
  c.lineTo(-16.5, -17);
  c.fill();
  // the robe: dark, its hem torn and fluttering
  const robe = c.createLinearGradient(0, -24, 0, 22);
  robe.addColorStop(0, "#3b2a5a");
  robe.addColorStop(1, "#1e1b2e");
  c.fillStyle = robe;
  c.beginPath();
  c.moveTo(0, -25);
  c.quadraticCurveTo(16, -23, 14, 4);
  for (let k = 0; k <= 6; k++) {
    const hx = 16 - k * 5.3;
    const hy = 21 + (k % 2 ? -4 : 0) + Math.sin(t * 6 + k) * 1.5;
    c.lineTo(hx, hy);
  }
  c.lineTo(-14, 4);
  c.quadraticCurveTo(-16, -23, 0, -25);
  c.fill();
  // the belt, an hourglass on it
  stroke(c, 1.6, "#a16207", () => {
    c.moveTo(-12, 4);
    c.quadraticCurveTo(0, 7, 12, 4);
  });
  c.save();
  c.translate(5, 10);
  rr(c, -3.2, -5.2, 6.4, 1.4, 0.4, "#ca8a04");
  rr(c, -3.2, 3.8, 6.4, 1.4, 0.4, "#ca8a04");
  c.fillStyle = "rgba(224,242,254,0.6)";
  c.beginPath();
  c.moveTo(-2.4, -3.8);
  c.lineTo(2.4, -3.8);
  c.lineTo(0.4, 0);
  c.lineTo(2.4, 3.8);
  c.lineTo(-2.4, 3.8);
  c.lineTo(-0.4, 0);
  c.fill();
  const sand = stunned ? 0.5 : (t * 0.25) % 1;
  c.fillStyle = "#fbbf24";
  c.beginPath();
  c.moveTo(-1.8 * (1 - sand), -3.2 + sand * 3);
  c.lineTo(1.8 * (1 - sand), -3.2 + sand * 3);
  c.lineTo(0, -0.2);
  c.fill();
  c.beginPath();
  c.moveTo(-2.2 * sand, 3.8 - sand * 2.4);
  c.lineTo(2.2 * sand, 3.8 - sand * 2.4);
  c.lineTo(2.4, 3.8);
  c.lineTo(-2.4, 3.8);
  c.fill();
  c.restore();
  // the bony hand on the shaft
  ell(c, -14, -4, 3, 2.6, "#e7e5e4");
  stroke(c, 1.1, "#e7e5e4", () => {
    for (const fy of [-6, -4, -2]) {
      c.moveTo(-14, fy);
      c.lineTo(-18.5, fy + 0.5);
    }
  });
  // the hood, dark inside; the skull in it
  c.fillStyle = "#2e1f47";
  c.beginPath();
  c.moveTo(-13, 0);
  c.quadraticCurveTo(-15, -25, 0, -26);
  c.quadraticCurveTo(15, -25, 13, 0);
  c.quadraticCurveTo(0, -4, -13, 0);
  c.fill();
  ell(c, 0, -10, 10, 11, "#0b0716");
  ell(c, 0, -10, 7.6, 8, "#f1f5f9");
  ell(c, 0, -4.5, 5, 3.6, "#f1f5f9");
  if (stunned)
    xEyes(
      c,
      [
        [-3, -11],
        [3, -11],
      ],
      1.8,
      "#1c1917",
    );
  else
    for (const ex of [-3, 3]) {
      ell(c, ex, -11, 2.5, 2.8, "#1c1917");
      const glow = 1 + Math.sin(t * 6) * 0.25;
      ell(c, ex, -11, 1.1 * glow, 1.1 * glow, "#e879f9");
    }
  c.fillStyle = "#1c1917";
  c.beginPath();
  c.moveTo(-1, -6.6);
  c.lineTo(1, -6.6);
  c.lineTo(0, -8.4);
  c.fill();
  stroke(c, 0.8, "#1c1917", () => {
    c.moveTo(-3.6, -3.4);
    c.lineTo(3.6, -3.4);
    for (const tx of [-2.4, -0.8, 0.8, 2.4]) {
      c.moveTo(tx, -4.6);
      c.lineTo(tx, -2.2);
    }
  });
  ell(c, -6, -6.5, 1.6, 1, "rgba(244,114,182,0.6)");
  ell(c, 6, -6.5, 1.6, 1, "rgba(244,114,182,0.6)");
  // the pink helmet, over the hood
  c.fillStyle = "#f472b6";
  c.beginPath();
  c.arc(0, -19, 11.5, Math.PI, TAU);
  c.fill();
  rr(c, -11.5, -20, 23, 2.6, 1, "#fdf2f8");
  ell(c, -4, -25, 3, 1.4, "rgba(255,255,255,0.5)", -0.4);
  flame(orbit, true);
  flame(orbit + Math.PI, true);
  c.restore();
}
