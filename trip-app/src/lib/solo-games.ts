// Games played alone on the phone (no game server): their names, pages and score rules.
// Shared by the games (client), the score check (server) and the leaderboards.

export type SoloGameId = "pass" | "moto";

type SoloGame = {
  name: string;
  icon: string;
  url: string;
  /** One line on the game list. */
  pitch: string;
  /** The most points an honest run can make per second (and a little slack): more is rejected. */
  maxPerSecond: number;
  slack: number;
  /** What the player can choose (e.g. the bike), stored with the score. */
  variants?: Record<string, string>;
  /** Variants with a board of their own, kept off the overall one. */
  apart?: readonly string[];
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
  gs1250: "R 1250 GS",
  bicycle: "Xe đạp",
  tractor: "Máy cày",
  wheelchair: "Xe lăn",
  // the two special ones, bought with bá khí: last, side by side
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
    maxPerSecond: 450, // (x3 under the devil's pact)
    slack: 120,
    variants: { ...MOTO_BIKES, ...MOTO_MODES },
    // walking hands over to a random bike, wiping the score on the way; leading a convoy is a game
    // of its own: their own boards only
    apart: ["dibo", "doan"],
  },
};

export const rankingUrl = (id: SoloGameId) => `${SOLO_GAMES[id].url}/xep-hang`;
export const isSoloGame = (id: string): id is SoloGameId => id in SOLO_GAMES;
