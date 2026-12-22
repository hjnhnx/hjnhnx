// Games played alone on the phone (no game server): their names, pages and score rules.
// Shared by the games (client), the score check (server) and the leaderboards.

export type SoloGameId = "pass" | "moto" | "ghep" | "lendoi" | "thudeo";

type SoloGame = {
  name: string;
  icon: string;
  url: string;
  /** One line on the game list. */
  pitch: string;
  /** The most points an honest run can make per second (and a little slack): more is rejected. */
  maxPerSecond: number;
  /** The most points a run may send (1 000 000 if not said). */
  maxScore?: number;
  slack: number;
  /** What the player can choose (e.g. the bike), stored with the score. */
  variants?: Record<string, string>;
  /** Variants with a board of their own, kept off the overall one. */
  apart?: readonly string[];
  /** A race against the clock: the score is the time (tenths of a second), and the least wins. */
  timed?: { min: number };
  /** The variants are ways to play, not rides: the overall board's name (the ones `apart` have boards of their own). */
  modes?: string;
  /** What a variant's score counts, when not points (e.g. waves). */
  units?: Record<string, string>;
  /** Variants kept but never shown as a board (e.g. how far each one has got). */
  hidden?: readonly string[];
};

export const MOTO_BIKES = {
  r15: "R15",
  mt15: "MT-15",
  tfx: "TFX",
  z1000: "Z1000",
  xr190l: "XR190L",
  cl500: "CL500",
  rebel300: "Rebel 300",
  h48: "Harley 48",
  bicycle: "Xe đạp",
  tractor: "Máy cày",
  wheelchair: "Xe lăn",
  // the special ones, bought with bá khí: last, side by side
  gs1250: "R 1250 GS",
  exciter: "Exciter",
  dibo: "2 cẳng",
} as const;
export type MotoBike = keyof typeof MOTO_BIKES;
/** Bốc Đầu's other ways to play, each with a board of its own. */
export const MOTO_MODES = { doan: "Dẫn đoàn" } as const;

export const SOLO_GAMES: Record<SoloGameId, SoloGame> = {
  // a pillar every ≥ 1.05 s at top speed
  pass: {
    name: "Vượt Đèo",
    icon: "⛰️",
    url: "/game/vuot-deo",
    pitch: "Ride or Die vượt đèo, chạm để rồ ga. Đua điểm cao với cả nhóm.",
    maxPerSecond: 1,
    slack: 2,
  },
  // ≤ 18 distance points/s (×1.5 while the R15 ducks) + flips (a super jump fits a triple: 40, or
  // 120 on Michelin tyres) + skill points (+5 per smash or splash), all +10% with Motul
  moto: {
    name: "Bốc Đầu",
    icon: "🏍️",
    url: "/game/boc-dau",
    pitch: "Chọn xe, mỗi xe một kỹ năng. Nhảy qua chướng ngại, nhào lộn trên không, và coi chừng Kim Anh đố toán!",
    maxPerSecond: 450, // (x2 under the devil's pact)
    slack: 120,
    variants: { ...MOTO_BIKES, ...MOTO_MODES },
    // walking hands over to a random bike, wiping the score on the way; leading a convoy is a game
    // of its own: their own boards only
    apart: ["dibo", "doan"],
  },
  // the time to clear the board, in tenths of a second: the fastest wins
  ghep: {
    name: "Ghép Xế",
    icon: "🧩",
    url: "/game/ghep-xe",
    pitch: "Nối 2 xe giống nhau bằng đường gấp khúc tối đa 2 lần. Dọn sạch bảng nhanh nhất để lên top!",
    maxPerSecond: 0, // (not points: see `timed`)
    slack: 0,
    timed: { min: 175 }, // 28 pairs in under 17.5 s: not by hand
    // the plain game, and the chaos one (the board dealt again after every pair), on a board of its own
    variants: { thuong: "Thường", honloan: "🌀 Hỗn loạn" },
    apart: ["honloan"],
  },
  // 2048 with the rides: a merge scores the new tile's number. To 8192 takes ~3,700 swipes and ~100,000 points
  // (≈ 27 a swipe): even at 10 swipes a second, under 400/s
  lendoi: {
    name: "Lên Đời",
    icon: "⏫",
    url: "/game/len-doi",
    pitch: "2048 phiên bản xe: vuốt cho 2 xe giống nhau đâm vào nhau để lên đời, từ xe lăn tới R 1250 GS… và hơn thế nữa.",
    maxPerSecond: 400,
    slack: 500,
  },
  // tower defence: the board is the endless road's kills (1 a foe, 10 a boss), a few a second at ×3. The story's levels
  // won (0–20) are kept too, unshown: where each one is on the map, and the bosses' bá khí
  thudeo: {
    name: "Thủ Đèo",
    icon: "🏕️",
    url: "/game/thu-deo",
    pitch: "Thủ thành 20 màn có cốt truyện: gọi xe, ghép lên đời, giữ lều trại qua đêm trên đèo. Trùm cuối là… bí mật!",
    maxScore: 10_000_000, // (the endless road has no end now)
    maxPerSecond: 1500, // (the endless road's points: a whole run at ×4 makes about 500 a second)
    slack: 3500,
    variants: { cho: "🛒 Chợ xe", votan: "♾️ Đèo vô tận (cũ)", man: "Tiến độ 20 màn" },
    apart: ["man", "votan"], // (the old endless road's records: kept, not shown)
    hidden: ["man", "votan"],
    modes: "🛒 Chợ xe",
    units: { "": "điểm", cho: "điểm", votan: "kill" },
  },
};

/** A score as shown: points, a count (e.g. "12 đợt"), or (a race against the clock) a time like "1:27,3". */
export function showScore(id: SoloGameId, n: number, variant = "") {
  const unit = SOLO_GAMES[id].units?.[variant];
  if (unit) return `${n} ${unit}`;
  if (!SOLO_GAMES[id].timed) return String(n);
  const m = Math.floor(n / 600);
  const s = ((n % 600) / 10).toFixed(1).replace(".", ",");
  return m > 0 ? `${m}:${s.padStart(4, "0")}` : `${s}s`;
}
/** Is `a` a better score than `b` (the least time, or the most points)? */
export const beats = (id: SoloGameId, a: number, b: number) => (SOLO_GAMES[id].timed ? a < b : a > b);

export const rankingUrl = (id: SoloGameId) => `${SOLO_GAMES[id].url}/xep-hang`;
export const isSoloGame = (id: string): id is SoloGameId => id in SOLO_GAMES;
