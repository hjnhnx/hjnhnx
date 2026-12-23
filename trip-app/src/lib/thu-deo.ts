// "Thủ Đèo": tower defence with Bốc Đầu's rides. The rules and the simulation, with no drawing (so a bot can play it too).
// Logical space: 360 × 520, y down. Distances in px; one "ô" (a parking spot's spacing) is 55 px.

import type { ArtBike } from "./moto-draw";

export const W = 360;
export const H = 520;
export const TENT_HP = 20;
export const WAVES = 10;
export const START_FUEL = 100;
const BOLT_SPEED = 360; // px/s, the shots: they hurt as they land
const BOLT_MAX = 0.45; // s, the longest flight
const TURN = 14; // rad/s a ride turns to its target
const FACING = 0.5; // rad: it shoots once it faces its target this nearly
export const UP = -Math.PI / 2; // a new ride faces up the screen
/** The turn from a to b, the short way round (−π…π). */
const turnTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The bench under the controls: rides put by (they don't fight there), and new ones when the field is full. */
export const BENCH = 6;
const MOVE_LOCK = 1; // s a ride moved during a wave can't shoot ("dắt xe")
/** "Ghép hết": costs fuel, and waits between goes (12.1 s of the clock: about 19 s at ×1, the game running at 0.64). */
/** The difficulty knobs (tuned with a bot that plays every level). */
export const TUNE = { grow: 1.72, boss: 1.3, gap: 0.65 };
// s (game time) of rest between a cleared wave and the next: 5 real seconds at ×1 (the page runs the game at 0.64)
const BREAK = 3.2;

// ---------- the rides ----------

const SHORT = 85;
const MID = 140;
/** How far a GS's lamp reaches (it shows fog; on the shop road, foes in it take LAMP× the harm). */
export const FAR = 220;
export const LAMP = 1.2;
const ALL = 9999;

export type Ride = { bike: ArtBike; name: string; rate: number; range: number; skill: string; info: string; bg: string; fg: string };
/** The ladder, level 1 to 13 (index + 1): damage 2^(level - 1). */
export const RIDES: Ride[] = [
  {
    bike: "wheelchair",
    name: "Xe lăn",
    rate: 2,
    range: ALL,
    skill: "Chăm trại",
    info: "Hết mỗi đợt hồi 1 máu lều (tối đa 3 mỗi đợt)",
    bg: "#e7e5e4",
    fg: "#44403c",
  },
  {
    bike: "bicycle",
    name: "Xe đạp",
    rate: 2.4,
    range: ALL,
    skill: "Kính coong",
    info: "15% bắn liền 2 phát",
    bg: "#fef3c7",
    fg: "#78350f",
  },
  {
    bike: "tfx",
    name: "TFX",
    rate: 2,
    range: ALL,
    skill: "Lên ga",
    info: "Cứ 8 giây bắn nhanh gấp đôi trong 2 giây",
    bg: "#fde68a",
    fg: "#78350f",
  },
  {
    bike: "mt15",
    name: "MT-15",
    rate: 2.4,
    range: ALL,
    skill: "Mắt cú",
    info: "Quái trúng đạn bị đánh dấu: nhận thêm 35% sát thương trong 5 giây",
    bg: "#fdba74",
    fg: "#7c2d12",
  },
  {
    bike: "r15",
    name: "R15",
    rate: 5,
    range: ALL,
    skill: "Bắn tỉa",
    info: "Luôn bắn con nhiều máu nhất trong tầm",
    bg: "#fb923c",
    fg: "#431407",
  },
  {
    bike: "xr190l",
    name: "XR190L",
    rate: 1.6,
    range: SHORT,
    skill: "Hất bùn",
    info: "Sát thương lan 1 ô, làm chậm 30% trong 2 giây",
    bg: "#f87171",
    fg: "#450a0a",
  },
  {
    bike: "rebel300",
    name: "Rebel 300",
    rate: 1.4,
    range: SHORT,
    skill: "Nẹt pô",
    info: "Cứ 6 giây làm choáng mọi quái trong tầm 1 giây",
    bg: "#f9a8d4",
    fg: "#500724",
  },
  {
    bike: "cl500",
    name: "CL500",
    rate: 1.8,
    range: MID,
    skill: "Bùn đặc",
    info: "Lan 1 ô, làm chậm 40%; quái chết vì bùn dễ rơi can xăng gấp đôi",
    bg: "#c4b5fd",
    fg: "#2e1065",
  },
  {
    bike: "z1000",
    name: "Z1000",
    rate: 3,
    range: MID,
    skill: "Hú ga",
    info: "Xe ở ô liền kề bắn nhanh thêm 25%",
    bg: "#86efac",
    fg: "#052e16",
  },
  {
    bike: "h48",
    name: "Harley 48",
    rate: 1.2,
    range: MID,
    skill: "Pô bô",
    info: "Cứ 5 giây choáng cả vùng 1,5 giây và phá giáp",
    bg: "#7dd3fc",
    fg: "#082f49",
  },
  {
    bike: "gs1250",
    name: "R 1250 GS",
    rate: 1.6,
    range: FAR,
    skill: "Đèn pha",
    info: "Đạn xuyên 3 quái, bắn rất xa",
    bg: "#facc15",
    fg: "#422006",
  },
  {
    bike: "exciter",
    name: "Exciter",
    rate: 8,
    range: MID + 25, // (165: a little past the others' "vừa")
    skill: "Lạng lách",
    info: "Mỗi phát nảy tiếp sang 3 quái",
    bg: "#dc2626",
    fg: "#fff7ed",
  },
  {
    bike: "dibo",
    name: "2 cẳng",
    rate: 2,
    range: ALL,
    skill: "Dắt bộ qua đèo",
    info: "Bắn cả bản đồ; cứ 10 giây (mỗi sao bớt nửa giây) quét cả đường, đẩy quái lùi 1 ô (mỗi quái bị đẩy tối đa 1 lần mỗi 7 giây, dính thêm trong lúc đó thì choáng 0,8 giây); đạn hạ gục quái: 65% nhặt được 15⛽, luôn được 2 bá khí (đã đăng nhập); 2 cẳng 1–8 sao hạ gục còn 2% rơi ra 1 xe Exciter",
    bg: "#fafafa",
    fg: "#0c0a09",
  },
];
export const TOP = RIDES.length;
/**
 * The shop road's own rides, after the story's 13 (their bậc: 14…, the shop's ids; never merged into by hand). Tier 1's
 * (here and the story's three) grow 0.5 harm for each foe they take down; none of tiers 1–3 dazes.
 */
export const SHOP_RIDES: Ride[] = [
  {
    bike: "ebike",
    name: "Xe máy điện",
    rate: 2.2,
    range: ALL,
    skill: "Êm ru",
    info: "Bắn thường",
    bg: "#5eead4",
    fg: "#042f2e",
  },
  {
    bike: "cbr150",
    name: "CBR150R",
    rate: 2.6,
    range: ALL,
    skill: "Vào cua",
    info: "Bắn thường",
    bg: "#ef4444",
    fg: "#fff",
  },
  {
    bike: "r150",
    name: "Suzuki R150",
    rate: 2.8,
    range: ALL,
    skill: "Gió xanh",
    info: "Bắn thường",
    bg: "#3b82f6",
    fg: "#fff",
  },
  {
    bike: "xsr155",
    name: "XSR155",
    rate: 1.8,
    range: ALL,
    skill: "Đạn xuyên",
    info: "Đạn xuyên qua, trúng thêm 1 quái ngay cạnh mục tiêu",
    bg: "#d6d3d1",
    fg: "#1c1917",
  },
  {
    bike: "duke790",
    name: "Duke 790",
    rate: 2.4,
    range: ALL,
    skill: "Xả ga",
    info: "Cứ 6 giây xả một loạt 5 phát nhanh",
    bg: "#f97316",
    fg: "#111827",
  },
  {
    bike: "cb650r",
    name: "CB650R",
    rate: 2.2,
    range: ALL,
    skill: "Kết liễu",
    info: "Gấp đôi sát thương lên quái còn dưới 30% máu",
    bg: "#b91c1c",
    fg: "#fff",
  },
  {
    bike: "trident660",
    name: "Trident 660",
    rate: 1.6,
    range: ALL,
    skill: "Ba nòng",
    info: "Mỗi lần bắn 3 viên vào 3 quái khác nhau",
    bg: "#e5e7eb",
    fg: "#7f1d1d",
  },
  {
    bike: "monster821",
    name: "Monster 821",
    rate: 1.8,
    range: ALL,
    skill: "Gầm",
    info: "Cứ 8 giây gầm: mọi quái trong tầm mất sát thương ×2",
    bg: "#ef4444",
    fg: "#fde047",
  },
  {
    bike: "mt09",
    name: "MT-09",
    rate: 1 / 1.2,
    range: ALL,
    skill: "Bóng tối",
    info: "Luôn bắn cả bản đồ, 1,2 giây 1 phát, sát thương rất to, mỗi quái nó kết liễu được thêm ngẫu nhiên 10–99 điểm (Đèo vô tận); luôn vượt đèn đỏ (Đèn Đỏ bật đỏ vẫn bắn); mỗi quái hạ gục +6 sát thương vĩnh viễn vào kho tích lũy chung của mọi MT-09 (bán hết rồi mua lại vẫn giữ); cứ 300 sát thương đã tích thì mỗi phát gây thêm 0,25% máu tối đa của quái (trùm 1/5), bắn nhanh thêm 2% và thêm 0,2% kết liễu ngay quái trúng đạn (trừ trùm); kho chỉ tính đủ cho MT-09 trên bãi, MT-09 ở hàng chờ (cả ô nạp) chỉ được 10% số đã tích; có MT-09 trên bãi thì ô hàng chờ ngoài cùng bên phải sáng xanh: xe đặt ở đó nạp 25% / 50% / 100% (★1/★2/★3 của MT-09) sát thương của nó vào mỗi phát của MT-09, và MT-09 bắn nhanh thêm 20% / 40% / 60% theo sao của xe nạp",
    bg: "#06b6d4",
    fg: "#0f172a",
  },
  {
    bike: "hayabusa",
    name: "Hayabusa",
    rate: 7,
    range: ALL,
    skill: "Thần gió",
    info: "Bắn cực nhanh 1 mục tiêu, mỗi viên làm quái mất 1% / 3% / 7% máu tối đa (★1/★2/★3); quái chết thì phần thừa sang quái gần nhất",
    bg: "#d4af37",
    fg: "#1c1917",
  },
  // the second batch: a tourer and a trail bike (1⛽), two small ones (2⛽), two middle ones (3⛽), a big naked (4⛽)
  {
    bike: "goldwing",
    name: "Goldwing",
    rate: 1.6,
    range: ALL,
    skill: "Xe đầm",
    info: "Hết mỗi đợt, mỗi Goldwing trên bãi cho +1⛽ (tối đa +3⛽ mỗi đợt)",
    bg: "#7f1d1d",
    fg: "#fee2e2",
  },
  {
    bike: "wr155",
    name: "WR155",
    rate: 2.2,
    range: ALL,
    skill: "Trinh sát",
    info: "Tầm bắn hơn các xe khác một sao (★1 đã bắn qua 2 đường, ★2 cả bản đồ); quái sương mù trúng đạn bị lộ 2 giây",
    bg: "#1d4ed8",
    fg: "#fff",
  },
  {
    bike: "z300",
    name: "Z300",
    rate: 2,
    range: ALL,
    skill: "Nước rút",
    info: "Luôn nhắm quái chạy nhanh nhất trong tầm; bắn quái nhanh (chó, Honda Cub, gió lốc, thông báo) đau gấp đôi",
    bg: "#65a30d",
    fg: "#fff",
  },
  {
    bike: "rc390",
    name: "RC 390",
    rate: 2,
    range: ALL,
    skill: "Ôm cua",
    info: "Cứ 4 phát có 1 phát chí mạng gây ×3 sát thương",
    bg: "#f97316",
    fg: "#111827",
  },
  {
    bike: "ninja650",
    name: "Ninja 650",
    rate: 1.5,
    range: ALL,
    skill: "Phi tiêu",
    info: "Phi tiêu bay xuyên qua mọi quái trên đường tới mục tiêu rồi bay ngược về xe, trúng thêm lượt nữa; mỗi lượt trúng 15% chí mạng ×2",
    bg: "#16a34a",
    fg: "#fff",
  },
  {
    bike: "cb500x",
    name: "CB500X",
    rate: 1.8,
    range: ALL,
    skill: "Chặn cuối",
    info: "Luôn nhắm quái gần lều nhất; quái càng gần lều càng mất nhiều máu: tới ×2 ở 20% đoạn đường cuối",
    bg: "#b91c1c",
    fg: "#fff",
  },
  {
    bike: "speedtriple",
    name: "Speed Triple",
    rate: 0.5,
    range: ALL,
    skill: "Nhiễm bệnh",
    info: "Cứ 2 giây bắn 1 phát vào quái nhiều máu nhất, gây nhiễm bệnh: mất 1% máu tối đa mỗi giây trong 5 giây (trùm 0,2%), lây sang 2 quái gần nhất (quái bị lây không lây tiếp)",
    bg: "#111827",
    fg: "#facc15",
  },
];
/** Any ride by its bậc: the story's 1…13, then the shop road's own. */
export const rideInfo = (lvl: number) => (lvl <= RIDES.length ? RIDES[lvl - 1] : SHOP_RIDES[lvl - RIDES.length - 1]);
/** The shop road's rides' bậc: the story's ones, then its own. */
export const ALL_LVLS = RIDES.length + SHOP_RIDES.length;
export const LV = {
  rebel: 7,
  z1000: 9,
  harley: 10,
  gs: 11,
  exciter: 12,
  ebike: 14,
  cbr: 15,
  r150: 16,
  xsr: 17,
  duke: 18,
  cb650r: 19,
  trident: 20,
  monster: 21,
  mt09: 22,
  hayabusa: 23,
  goldwing: 24,
  wr155: 25,
  z300: 26,
  rc390: 27,
  ninja: 28,
  cb500x: 29,
  triple: 30,
};
/** The makers with more than one ride, ride (lvl) by ride: their rides share one name card on the field. */
export const BRAND: Record<number, "yamaha" | "honda" | "kawasaki" | "suzuki" | "ktm" | "triumph"> = {
  3: "yamaha",
  4: "yamaha",
  5: "yamaha",
  12: "yamaha",
  17: "yamaha",
  22: "yamaha",
  25: "yamaha",
  6: "honda",
  7: "honda",
  8: "honda",
  15: "honda",
  19: "honda",
  24: "honda",
  29: "honda",
  9: "kawasaki",
  26: "kawasaki",
  28: "kawasaki",
  16: "suzuki",
  23: "suzuki",
  18: "ktm",
  27: "ktm",
  20: "triumph",
  30: "triumph",
};
/** Each maker's name card: [card, letters]. */
export const BRAND_TAG = {
  yamaha: ["#1d4ed8", "#fff"],
  honda: ["#dc2626", "#fff"],
  kawasaki: ["#84cc16", "#14532d"],
  suzuki: ["#22d3ee", "#082f49"],
  ktm: ["#f97316", "#111827"],
  triumph: ["#e5e7eb", "#7f1d1d"],
} as const;
/** What a 2 cẳng becomes at STAR_MAX stars: a tractor, bombing the pass (see the game's TOP powers). */
export const TRACTOR: Ride = {
  bike: "tractor",
  name: "Máy cày",
  rate: 0,
  range: ALL,
  skill: "☢️ Bom nguyên tử",
  info: "Không bắn thường, không đẩy lùi: cứ 7 giây phóng 1 tên lửa bom nguyên tử vào giữa đèo, mọi quái mất 35% máu (trùm 20%), còn dưới 35% thì chết ngay, kể cả trùm; quái bị bom hạ có 5% rơi ra 1 xe 2 cẳng; bom cũng nổ tung mọi xe từ Harley 48 trở xuống, cả trên bãi lẫn hàng chờ",
  bg: "#b91c1c",
  fg: "#fde047",
};
/** How a ride looks and is called: a 2 cẳng of STAR_MAX stars is a tractor. */
export const rideOf = (b: { lvl: number; star?: number; shop?: boolean }) => (isTractor(b) ? TRACTOR : rideInfo(b.lvl));
// (many small shots, not a few big ones: half the damage a shot, twice the shots; the same harm a second)
export const damageOf = (lvl: number) => 2 ** (lvl - 1) / 2;

// ---------- Chợ xe: the shop road (rides bought, three of a kind one star up) ----------
/** A ride's tier in the shop (its price, in fuel), by bậc (the story's 13, then the shop's own: see SHOP_RIDES). */
// (Rebel 300 down to 2, Z1000 up to 4)
export const SHOP_TIER = [1, 1, 1, 2, 2, 2, 2, 3, 4, 4, 4, 5, 5, 1, 1, 1, 2, 3, 3, 3, 3, 4, 5, 1, 1, 2, 2, 3, 3, 4];
/** The copies of each ride of a tier there are, all told (bought ones are out of the shop till sold). */
export const SHOP_POOL = [22, 19, 18, 12, 9];
/** The 2 cẳng's copies (nine: a tractor's worth). */
const POOL_TOP = 9;
/** …the MT-09's, 9 (one ★3 at most). */
const POOL_MT09 = 9;
/** The copies of ride `lvl` there are, all told. */
export const poolOf = (lvl: number) => (lvl === TOP ? POOL_TOP : lvl === LV.mt09 ? POOL_MT09 : SHOP_POOL[SHOP_TIER[lvl - 1] - 1]);
/** By the shop's level: how likely each card is of tier 1…5 (%). */
export const SHOP_ODDS = [
  [100, 0, 0, 0, 0],
  [75, 25, 0, 0, 0],
  [55, 30, 15, 0, 0],
  [45, 33, 22, 0, 0],
  [40, 35, 25, 0, 0],
  [37, 32, 26, 5, 0],
  [34.9, 30, 26, 9, 0.1],
  [35.5, 26, 24, 14, 0.5],
  [36.25, 21, 23, 18, 1.75],
];
/** What the next level of the shop costs (from level 1: one press, one level). */
// (dearer level by level: one saving for the top gets two 5⛽ ★3 about wave 65, not 35)
export const SHOP_UP = [8, 16, 32, 48, 80, 105, 200, 348];
/** Presses each of those takes (the price split among them): to level 6, 2; to level 7, 3; to level 8, 5; to level 9, 6. */
/** Each wave dealt with takes this much off the shop's next press (worn to nothing: done by itself). */
export const UP_DRIFT = 2;
export const SHOP_UP_STEPS = [1, 1, 1, 1, 2, 3, 5, 6];
/** How many rides may be on the field, by the shop's level. */
export const SHOP_CAP = [3, 5, 7, 9, 11, 13, 15, 17, 18];
/** …on the endless road: slower, the whole field (15) only at the top level (many clans at once came too early else). */
export const SHOP_CAP_ENDLESS = [3, 5, 7, 8, 9, 10, 11, 13, 15];
/**
 * `roll`: a new shop; `cards`: in it; `bench`: its spots; `start`: the fuel to start with; `boss`: a boss taken down pays;
 * `can`: a fuel can holds; `interestPer`: a wave dealt with pays 1 more for each this much fuel kept (`interestMax` at most);
 * `dearChance`: how likely a new shop has one card at double the price.
 */
export const SHOP = { roll: 2, cards: 5, bench: 8, start: 15, boss: 5, can: 1, interestPer: 10, interestMax: 10, dearChance: 0.7 };
/** A wave dealt with pays this (it grows a little, then stops). */
export const SHOP_INCOME = { base: 6, every: 4, cap: 15 };
export const shopIncome = (w: number) => Math.min(SHOP_INCOME.cap, SHOP_INCOME.base + Math.floor(w / SHOP_INCOME.every));
/** Three copies make one star more; a ride has 0 (★1) to SHOP_STAR_MAX (★3) stars, a 2 cẳng at ★3 a tractor. */
export const SHOP_STAR_MAX = 2;
const SHOP_STAR = { dmg: [1, 1.8, 3.2], rate: [1, 1.1, 1.25] };
/** A ★3 of tier 1…4 hits this much harder still (5⛽ ones: see SHOP_TUNE.top). */
const SHOP_STAR3_TIER = [1.05, 1.1, 1.15, 1.2];
/** …and the 3⛽ rides' ★3 harder again, by their bậc (they fell behind the 2⛽ ones that grow). */
// (tuned so each one's ★3, on a field with the whole 2⛽ set at ★3, does a little more than a 2⛽ ★3 there)
export const STAR3_EXTRA: Record<number, number> = { 8: 1.2, 18: 3.6, 19: 3, 20: 3, 21: 1.7, 28: 2, 29: 3.2 };
/**
 * The shop road's knobs (tuned with a bot): the rides' harm, × ; the foes' health, × `grow` a wave till wave `bend`, × `late`
 * a wave after; `top`: a 5⛽ ride's harm by its stars (in place of SHOP_STAR's: a 5⛽ ★2 carries a team to about wave 50,
 * a ★3 to about 80, two ★3 all the way); `ka`: Kim Anh's health there, × (she'd be a wall at wave 40 else).
 */
export const SHOP_TUNE = {
  power: 30,
  grow: 1.21,
  bend: 38,
  late: 1.12,
  top: [1, 25, 250],
  ka: 0.05,
  exStun: { p: 0.2, s: 0.8 }, // (the Exciter's hops: a daze now and then, to stand by the 2 cẳng)
};
/** The story's levels (played the shop's way): the foes' health, × `base`, × `grow` a wave, × `hp` (the level's) by its last wave; a boss × `boss`. */
/** The story's bosses whose health is cut (by this), so a good run can keep 3 stars: Mèo (level 5), Đèn Đỏ (level 10). */
export const STORY_BOSS_HP: Partial<Record<FoeKind, number>> = { cat: 0.85, den: 0.85 };
export const STORY = {
  base: 1,
  grow: 1.13,
  boss: 2,
  /** Kim Anh's health, × (she'd be a wall else) */
  ka: 0.02,
  // each level's own: × this at its last wave (none at its first), tuned with a bot level by level
  // (from what the weak bot can just win: about an 1/8 of it early on, 1/4 mid-way, 1/2 late, the bosses' levels
  // at a little more than their neighbours')
  hp: [8, 9.4, 21.9, 25.6, 15, 35, 20.5, 24, 14, 32.9, 19.2, 22.5, 13.2, 30.8, 9, 21.1, 18.5, 21.6, 20.2, 19.7],
};
/** The shop road's foes' health at wave w, × (1 at wave 1). */
const growTo = (w: number) => SHOP_TUNE.grow ** (Math.min(w, SHOP_TUNE.bend) - 1) * SHOP_TUNE.late ** Math.max(0, w - SHOP_TUNE.bend);
/** The harm a second, as a Xe lăn's (★1; the R15: 10 a shot, 5 shots a second) — per foe hit: the mud, the GS's three shots and the Exciter's hops hit more. */
const SHOP_DPS = [
  1,
  1.1,
  1.2,
  1.8,
  50 / SHOP_TUNE.power,
  2,
  2.2,
  2.6,
  4.5,
  5,
  2.4,
  5.5,
  200 / SHOP_TUNE.power,
  1.1,
  1.2,
  1.25,
  2,
  3,
  3.2,
  1.5,
  3,
  125 / SHOP_TUNE.power, // (the MT-09 ★1: 150 a shot, one each 1.2 s)
  8,
  // the second batch (see SHOP_RIDES): Goldwing, WR155, Z300, RC 390 (×3 one shot in four), Ninja 650 (each foe hit twice),
  // CB500X (×1–2 near the tent), Speed Triple (300 a shot, one each 2 s, its sickness besides)
  1.15,
  1.15,
  3.4,
  3.8,
  1.1,
  3.2,
  150 / SHOP_TUNE.power,
]; // (the 2 cẳng ★1: 100 a shot)
/** The Exciter ★1's hops hit this much harder (flat). */
const EXCITER_ONE = 10;
/** A Z1000 with a ride on every side of it: the whole map, this much harder (by its stars), and Z_FULL_RATE faster by the
 * dearest of the four (1⛽ … 5⛽). */
export const Z_FULL = [20, 60, 150];
/** The second batch's skills: Goldwing (fuel a wave), Z300 (the quick foes, harder), RC 390 (a crit in CRIT_EVERY), Ninja 650
 * (its star's reach about the line, its crits), CB500X (harder near the tent), Speed Triple (the sickness). */
const GOLD_FUEL = 1;
const GOLD_MAX = 3;
const FAST: FoeKind[] = ["cho", "cub", "gio", "noti"];
const RC_EVERY = 4;
const RC_CRIT = 3;
const NINJA_WIDTH = 16;
const NINJA_CRIT = { p: 0.15, k: 2 };
const CB500X_FROM = 0.8;
export const SICK = { s: 5, pct: 0.01, boss: 0.002, spread: 2 };
/** The GS 1250's and the Harley 48's shots: this share of the foe's full health more (a boss's too). */
export const BITE = 0.002;
/** A ★1/★2 ride next to a Z1000 shoots this much farther. */
export const Z_REACH = 1.2;
export const Z_FULL_RATE = [0.05, 0.08, 0.11, 0.17, 0.22];
/** The tier whose rides grow harder by their kills: GROW a kill, GROW_CHANCE of the time, up to GROW_CAP by their stars (one
 * lucky ★3 would carry a team alone else); the MT-09 grows too, MT09_GROW a kill, with no end. */
export const GROW_TIER = 2;
export const GROW = 0.5;
export const GROW_CHANCE = 0.4;
export const GROW_CAP = [30, 80, 160];
/** …on the story's levels, lower (foes there are far weaker: a 2⛽ team grown to the top would win them all, easily). */
export const GROW_CAP_STORY = [10, 20, 40];
/** The most harm a ride may have grown (GROW_TIER's: GROW_CAP, on the story's levels GROW_CAP_STORY; else no end). */
export const bonusCap = (b: { lvl: number; star?: number }, story = false) =>
  SHOP_TIER[b.lvl - 1] === GROW_TIER ? (story ? GROW_CAP_STORY : GROW_CAP)[b.star ?? 0] : Infinity;
/** An MT-09 on the field: the ride on the bench's last spot (lit green) adds this share of its harm to the MT-09's, by the MT-09's stars. */
export const MT09_FEED = [0.25, 0.5, 1];
/** …and it shoots this much faster, by the stars of the ride feeding it (on top of a Z1000's boost). */
export const MT09_FEED_RATE = [1.2, 1.4, 1.6];
export const MT09_GROW = 6;
/** For each MT09_EXEC_PER of the MT-09s' grown harm: their shots take MT09_PCT of the foe's full health more (a boss: a
 * fifth of it), and they shoot MT09_RATE faster. */
export const MT09_PCT = 0.0025;
export const MT09_RATE = 0.02;
/** The share of the foe's full health an MT-09's shot takes, for the harm grown (a boss: MT09_BOSS of it). */
export const mt09Pct = (bonus: number) => Math.floor(bonus / MT09_EXEC_PER) * MT09_PCT;
/** An MT-09 on the bench (the feeding spot too) has this share of the store only: the whole of it is the field's. */
export const MT09_BENCH = 0.1;
export const MT09_BOSS = 0.2;
/** …and for each MT09_EXEC_PER harm it has grown, MT09_EXEC more of its shots finish the foe outright (not a boss). */
export const MT09_EXEC = 0.002;
export const MT09_EXEC_PER = 300;
/** The chance an MT-09's shot finishes its foe outright (see MT09_EXEC). */
export const mt09Exec = (b: { lvl: number; bonus?: number; shop?: boolean }) =>
  b.shop && b.lvl === LV.mt09 ? Math.floor((b.bonus ?? 0) / MT09_EXEC_PER) * MT09_EXEC : 0;
/**
 * How far a shop ride shoots, by its stars: ★1 the roads next to it (each 50 px off), ★2 the ones past them too (150 px), ★3 the
 * whole map. The Exciter and the 2 cẳng (and the tractor) reach the whole map at any star.
 */
export const SHOP_RANGE = [70, 170, ALL];
/**
 * The endless road's points: a foe's by its kind (tougher, more), Kim Anh's helpers SHOP_POINTS_MINI; the bombers past
 * wave 100 pay SHOP_POINTS_RIDE a ride's worth (its price × its copies). All 100 waves come to about 820 000, the bombs
 * to 130 000 at most: under a million (the boards' cap).
 */
export const SHOP_POINTS: Record<FoeKind, number> = {
  muoi: 25,
  ga: 50,
  cho: 75,
  suong: 200,
  gio: 250,
  ma: 250,
  trau: 300,
  xeben: 400,
  cat: 10000,
  den: 15000,
  chet: 15000,
  kimanh: 30000,
  cub: 100,
  lead: 250,
  bo: 12000,
  khunglong: 20000,
  noti: 50,
  phone: 50000,
};
export const SHOP_POINTS_MINI = 500;
export const SHOP_POINTS_RIDE = 300;
/** The tent's shield still whole when the bombers come (its tractor never needed): this many points. */
export const SHIELD_BONUS = 100_000;
/** The most points a run can send (the boards' cap). */
export const POINTS_MAX = 10_000_000;
/** A Z1000's neighbours shoot this much faster, by its stars (the shop road's). */
export const Z_BOOST = [1.25, 1.3, 1.35];
/** What a ride does on the shop road, said as the game plays it (the story's 13 work a little differently there). */
/** GROW_TIER's rides' rule, said once (on their tier and their cards), not in each one's own words. */
export const GROW_RULE =
  "Mỗi phát kết liễu có 40% cộng +0,5 sát thương vĩnh viễn, tối đa +30 / +80 / +160 (★1/★2/★3) ở Đèo vô tận, +10 / +20 / +40 ở màn chính tuyến";
const SHOP_INFO: Record<number, string> = {
  1: "Hết mỗi đợt, mỗi Xe lăn trên bãi hồi 1 máu lều (tối đa 3)",
  2: "15% bắn thêm 1 phát",
  3: "Cứ 10 giây có 2 giây bắn nhanh gấp đôi",
  4: "Đánh dấu quái trúng đạn: quái đó mất thêm 35% sát thương từ mọi xe trong 5 giây (phần thêm tính cho MT-15)",
  5: "Luôn nhắm quái nhiều máu nhất; quái trúng đạn còn dưới 10% máu thì bị kết liễu ngay, và mỗi phát có 0,75% kết liễu luôn (trừ trùm)",
  6: "Quái quanh chỗ trúng (55) mất máu và chậm 30% trong 2 giây (+0,5 giây mỗi sao)",
  7: "Ưu tiên nhắm quái to hoặc trùm trong tầm, không có thì nhắm quái chạy nhanh nhất; đạn xuyên giáp: bắn quái to (trâu, xe ben, Lead, bò, khủng long và mọi trùm) đau gấp đôi, bỏ qua giáp",
  8: "Quái quanh chỗ trúng (55) mất máu và chậm 30% trong 1 giây (+0,5 giây mỗi sao)",
  9: "Ô liền kề bắn nhanh hơn 25% / 30% / 35% (★1/★2/★3), xe ★1/★2 ở đó bắn xa thêm 20%; đủ 4 xe quanh nó thì bắn cả bản đồ, +20 / 60 / 150 sát thương và tự bắn nhanh thêm theo xe đắt nhất trong 4 xe đó: 1⛽ 5%, 2⛽ 8%, 3⛽ 11%, 4⛽ 17%, 5⛽ 22%",
  10: "Mỗi viên đạn gây thêm 0,2% máu tối đa của quái (cả trùm); cứ 7 giây làm choáng mọi quái trong tầm 1,5 giây (+30% mỗi sao) và phá giáp xe ben 4 giây",
  11: "Bắn 3 quái một lúc, mỗi viên gây thêm 0,2% máu tối đa của quái (cả trùm), quái trúng đạn chậm 15% trong 1,5 giây; đèn pha: quái trong vùng đèn (220) bị mọi xe bắn đau thêm 20% (phần thêm tính cho GS), soi rõ sương mù",
  12: "Đạn nảy sang 3 quái gần đó; mỗi cú nảy 20% làm choáng 0,8 giây và 3% / 4% / 5% (★1/★2/★3) làm quái mất ngay 70% máu tối đa (trùm: chỉ ★3, mất 10%); ★1 mỗi cú nảy +10 sát thương",
  13: "Bắn cả bản đồ. Cứ 10 giây quét cả con đường một lần: mọi quái nhận gấp đôi sát thương của xe, hoặc mất 5% (★1) / 20% (★2) máu tối đa nếu con số này lớn hơn (trùm chỉ mất 1/5 phần này). Quái trúng quét bị đẩy lùi về phía đầu đèo; quái vừa bị đẩy trong 10 giây trước thì không lùi nữa mà đứng khựng 0,5 giây. Lên ★3 hoá 🚜 Máy cày",
};
const SHOP_TRACTOR =
  "Cứ 0,8 giây phóng 1 tên lửa nhỏ bay lượn vào một quái ngẫu nhiên: quái đó mất 10% máu (trùm 2%), mọi quái mất 3,5% máu (trùm 2%); không nổ xe mình";
/** What a ride does (its card's words): the shop road's own where it differs. */
export const infoOf = (b: { lvl: number; star?: number; shop?: boolean }) =>
  !b.shop ? rideOf(b).info : isTractor(b) ? SHOP_TRACTOR : (SHOP_INFO[b.lvl] ?? rideInfo(b.lvl).info);
/** Its skill's name, likewise (the shop road's Rebel 300: its armour-piercing shots). */
export const skillOf = (b: { lvl: number; star?: number; shop?: boolean }) =>
  b.shop && b.lvl === 7 ? "Xuyên giáp" : b.shop && isTractor(b) ? "☢️ Tên lửa" : rideOf(b).skill;
/** How far a ride shoots (the shop road's: by its stars). */
export const rangeOf = (b: { lvl: number; star?: number; shop?: boolean }) =>
  !b.shop ? RIDES[b.lvl - 1].range : SHOP_TIER[b.lvl - 1] === 5 || b.lvl === LV.mt09 ? ALL : SHOP_RANGE[rangeStar(b)];
/** The stars a ride's range goes by (the shop road's): its own, but a star more for the Harley 48 and the GS (★1 as far as ★2, ★2 the whole map). */
export const rangeStar = (b: { lvl: number; star?: number }) =>
  Math.min(SHOP_RANGE.length - 1, (b.star ?? 0) + (b.lvl === LV.harley || b.lvl === LV.gs || b.lvl === LV.wr155 ? 1 : 0));
/** How many copies a ride is made of (★1 one, ★2 three, ★3 nine). */
export const copiesOf = (star: number) => 3 ** star;
/** Is it a tractor (a 2 cẳng at the top: STAR_MAX stars; on the shop road, ★3)? */
export const isTractor = (b: { lvl: number; star?: number; shop?: boolean }) =>
  b.lvl === TOP && (b.star ?? 0) >= (b.shop ? SHOP_STAR_MAX : STAR_MAX);
/** What a ride is worth to a 2 cẳng that eats it, in Xe lăn (two of a bậc make one of the next): a 2 cẳng with its stars and what it ate. */
export const worthOf = (b: { lvl: number; star?: number; exp?: number }) => 2 ** (b.lvl - 1 + (b.star ?? 0)) + (b.exp ?? 0);
/** What a 2 cẳng of `star` stars must eat for one more: another one like it. */
export const starNeed = (star: number) => 2 ** (TOP - 1 + star);
/** How often a 2 cẳng sweeps the road ("Dắt bộ qua đèo"): every 10 s, whatever its stars. */
export const SWEEP_EVERY = 10;
/** A ride's shots a second: a 2 cẳng +15% for each star. */
export const bikeRate = (b: { lvl: number; star?: number; shop?: boolean }) =>
  rideInfo(b.lvl).rate * (b.shop ? SHOP_STAR.rate[b.star ?? 0] : 1.15 ** (b.star ?? 0));
/** The harm a shot of this ride does: a 2 cẳng ×2 for each star. */
export const bikeDamage = (b: { lvl: number; star?: number; shop?: boolean; bonus?: number }) =>
  b.shop
    ? (b.bonus ?? 0) +
      (b.lvl === LV.exciter && !b.star ? EXCITER_ONE : 0) +
      ((SHOP_DPS[b.lvl - 1] * SHOP_TUNE.power * (b.lvl === LV.exciter ? TOP_PCT.exMul[b.star ?? 0] : 1)) / rideInfo(b.lvl).rate) *
        (SHOP_TIER[b.lvl - 1] === 5
          ? SHOP_TUNE.top[b.star ?? 0]
          : SHOP_STAR.dmg[b.star ?? 0] *
            ((b.star ?? 0) >= SHOP_STAR_MAX ? SHOP_STAR3_TIER[SHOP_TIER[b.lvl - 1] - 1] * (STAR3_EXTRA[b.lvl] ?? 1) : 1))
    : damageOf(b.lvl) * 2 ** (b.star ?? 0);
export const rangeLabel = (r: number) => (r >= ALL ? "cả bản đồ" : r >= FAR ? "xa" : r >= MID ? "vừa" : "ngắn");

// ---------- the foes ----------

export type FoeKind =
  | "ga"
  | "cho"
  | "muoi"
  | "trau"
  | "suong"
  | "xeben"
  | "gio"
  | "ma"
  | "cub"
  | "lead"
  | "cat"
  | "bo"
  | "khunglong"
  | "den"
  | "chet"
  | "kimanh"
  | "noti"
  | "phone";
type FoeSpec = { name: string; icon: string; hp: number; speed: number; reward: number; leak: number; size: number; boss?: boolean };
export const FOES: Record<FoeKind, FoeSpec> = {
  ga: { name: "Gà", icon: "🐔", hp: 4, speed: 42, reward: 1, leak: 1, size: 18 },
  cho: { name: "Chó hoang", icon: "🐕", hp: 3, speed: 76, reward: 2, leak: 1, size: 18 },
  // a swarm: weak, but many at once
  muoi: { name: "Muỗi", icon: "🦟", hp: 1.2, speed: 62, reward: 1, leak: 1, size: 13 },
  trau: { name: "Trâu", icon: "🐃", hp: 18, speed: 28, reward: 9, leak: 2, size: 25 },
  // unseen (can't be shot) till it's close to a ride, or in a GS's beam
  suong: { name: "Sương mù", icon: "🌫️", hp: 7, speed: 40, reward: 5, leak: 1, size: 26 },
  // armour: every hit does ARMOUR less (a Harley breaks it for a while)
  xeben: { name: "Xe ben", icon: "🚛", hp: 20, speed: 32, reward: 12, leak: 2, size: 24 },
  // the ones round it go faster
  gio: { name: "Gió lốc", icon: "🌪️", hp: 11, speed: 52, reward: 4, leak: 1, size: 22 },
  ma: { name: "Hồn ma", icon: "👻", hp: 1, speed: 44, reward: 10, leak: 3, size: 20 },
  cat: { name: "Con Mèo", icon: "🐱", hp: 520, speed: 24, reward: 50, leak: 10, size: 34, boss: true },
  den: { name: "Đèn Đỏ", icon: "🚦", hp: 2500, speed: 20, reward: 50, leak: 10, size: 36, boss: true },
  chet: { name: "Thần Chết", icon: "💀", hp: 520, speed: 21, reward: 50, leak: 10, size: 36, boss: true },
  kimanh: { name: "Kim Anh", icon: "👑", hp: 8400, speed: 20, reward: 100, leak: 20, size: 40, boss: true },
  // the shop road's own: two scooters (quick, in threes; slow and tough), and two bosses
  cub: { name: "Honda Cub", icon: "🏍️", hp: 5, speed: 70, reward: 2, leak: 1, size: 20 },
  lead: { name: "Honda Lead", icon: "🛵", hp: 16, speed: 38, reward: 6, leak: 1, size: 22 },
  // a cow: charges up the road now and then; a dinosaur: its roar slows the rides near it
  bo: { name: "Con Bò", icon: "🐄", hp: 1500, speed: 22, reward: 50, leak: 10, size: 36, boss: true },
  khunglong: { name: "Khủng long", icon: "🦖", hp: 4000, speed: 18, reward: 50, leak: 10, size: 42, boss: true },
  // the endless road's last boss (wave ENDLESS_END only): a phone, and the notifications it sends out
  noti: { name: "Thông báo", icon: "🔔", hp: 2, speed: 84, reward: 1, leak: 1, size: 16 },
  phone: { name: "Điện thoại", icon: "📱", hp: 9000, speed: 16, reward: 100, leak: 20, size: 52, boss: true },
};
/**
 * The phone (the endless road's last boss): every `noti` s it sends out `notis` notifications (fast, frail: `notiHp` of its
 * health each); every `scroll` s it hooks `hooked` rides on the field (they stare at it, not shooting, for `hookS` s); once,
 * under `low` of its health, it plugs in to charge: `chargeS` s it can't be hurt, and it gets `heal` of its health back.
 */
/** The endless road's first dinosaur (wave 30): this much of its health (the later ones, all of it). */
const DINO_30 = 0.9;
export const PHONE = { noti: 6, notis: 4, notiHp: 0.004, scroll: 9, hooked: 2, hookS: 2.5, low: 0.3, chargeS: 3, heal: 0.1 };
/** MT-15's mark: the foe hit takes MARK.mul the harm for MARK.s s (the extra counted as the MT-15's own). */
export const MARK = { mul: 1.35, s: 5 };
/** Rebel 300's armour-piercing shots: the big ones (BIG, and every boss) take PIERCE× the harm, no armour. */
export const PIERCE = 2;
const BIG: FoeKind[] = ["trau", "xeben", "lead"];
/** A big one (Rebel 300's shots go through its hide). */
const isBig = (f: Foe) => BIG.includes(f.kind) || !!FOES[f.kind].boss;
export const ARMOUR = 2.5; // (by the shot: halved with the shots' damage)
/** Bá khí for a boss's first fall (a logged-in player's, once each). */
export const BOSS_REWARD: Partial<Record<FoeKind, number>> = { cat: 1000, den: 2000, chet: 3000, kimanh: 5000 };
// fog is seen this close to a ride (every road passes its spots closer than this: 72.5 px on the A maps, 50 on B),
// and stays seen a moment after (the rides turn, then shoot)
const SEEN_NEAR = 100;
const SEEN_FOR = 1.5;
const WIND_R = 55;
// the red light: green (rides ×2), yellow, red (rides stop, unless the light is run, for fuel)
export const LIGHT = { green: 6, yellow: 1.5, red: 4 };
// Death marks a ride every DOOM_EVERY s; DOOM s later, a ride still marked turns ghost (no shooting) till the wave is over
const DOOM_EVERY = 7;
export const DOOM = 5;
/** On the shop road Death holds a ride (any) this long, then the next. */
export const DEATH_HOLD = 2;
/**
 * 2 cẳng at the top: from SNIPE_STAR stars, one shot every SNIPE_EVERY s that takes any foe down (a boss: 1/SNIPE_BOSS of its health);
 * at STAR_MAX (no more stars), no shots and no sweep: a bomb every TOP_EVERY s, every foe losing BOMB_CUT of its health (a boss: BOMB_BOSS;
 * killed, any of them, at BOMB_CUT or under).
 */
export const SNIPE_STAR = 9;
export const STAR_MAX = 10;
export const TOP_EVERY = 7;
export const BOMB_CUT = 0.35;
export const BOMB_BOSS = 0.2;
export const SNIPE_EVERY = 1.2;
/** The sure shots a boss takes (each a part of its health). */
export const SNIPE_BOSS = 18;
/** How likely a foe a sure shot takes down leaves a 2 cẳng (0 stars) behind. */
export const SNIPE_DROP = 0.05;
/** …and one the tractor's bomb takes down. */
export const BOMB_DROP = 0.05;
/** A 2 cẳng of 1–8 stars: how likely a foe its shot takes down leaves an Exciter behind. */
export const EXCITER_DROP = 0.02;
/** s the tractor's missile flies before its bomb goes off. */
const MISSILE_FLIGHT = 0.6;
/** The shop road's tractor: its small missiles share out the old bomb's harm (a VOLLEY-th each), one every MISSILE_EVERY s. */
const VOLLEY = 10;
const MISSILE_EVERY = 0.8;
/** …a small one's own foe loses this of its health on top (a boss, DIRECT_BOSS). */
const DIRECT = 0.1;
const DIRECT_BOSS = 0.02;
/** The R15's shot finishes a foe it leaves under this share of its health (not a boss). */
const R15_EXEC = 0.1;
const R15_LUCK = 0.0075;
/** The Hayabusa's shot (the shop road's): this share of the foe's health, by its stars. */
/** The Exciter's hop (the shop road's): this likely, by its stars, to take 70% (CRUSH) of a foe's health at once (not a boss's). */
const CRUSH = 0.7;
/** The 5⛽ rides' shares of a foe's health (tuned so a ★2 of any of them carries a team to about wave 80): the Hayabusa's
 * shot, the 2 cẳng's sweep (a boss takes a fifth of it). */
export const TOP_PCT = {
  haya: [0.01, 0.03, 0.07],
  sweep: [0.05, 0.2, 0],
  crush: [0.03, 0.04, 0.05],
  crushBoss: [0, 0, 0.1],
  exMul: [1, 1, 1],
};
/** A foe is pushed back by the 2 cẳng's sweep once in this many s at most (however many sweep). */
const PUSH_EVERY = 7;
/** …on the shop road, 10. */
const PUSH_EVERY_SHOP = 10;
/** …and swept again before that: dazed this long instead. */
const SWEEP_STUN = 0.5;
/** A 2 cẳng's finishing shot: this likely to find this much fuel, and always this much bá khí (an account's). */
export const TOP_LOOT = { chance: 0.65, fuel: 15, bk: 2 };
/** Death marks only the rides up to Rebel 300 (bậc 7): the big ones are too tough for it. */
export const DOOM_MAX = 7;
/** The tractor's bomb blows up the rides up to Harley 48 (bậc 10), on the field and the bench. */
export const BLAST_MAX = 10;
// Kim Anh: past 70% she sulks (hides, punches), past 30% she rides (fast, and drinks milk tea when left alone)
export const KA = {
  perSecond: 1 / 70, // (at least 70 s of the clock to take her down, sulks and milk tea aside)
  perSecondEndless: 1 / 40,
  perSecondStory: 1 / 28, // (the story's level 20, played the shop's way: its road is shorter)
  sulk: 2,
  summonEvery: 7,
  hideEvery: 8,
  hide: 3,
  punchEvery: 5,
  punchR: 130,
  daze: 2,
  teaAfter: 1.2,
  tea: 0.036, // (of her health a second, drinking: 0.03 then 20% more)
  rideSpeed: 2,
};
/** A foe just come down the pass can't be hurt for this many s (nor is it aimed at). */
export const SPAWN_SAFE = 1;
/** The endless road's last wave: past it, the bombers come (every ride blown up, each paying its rank in kills) and the run is over. */
export const ENDLESS_END = 149;
/** The system ("Hệ thống mê đi phượt"): switched on past this wave of the endless road, its wheel's prizes (one in five each). */
export const SYSTEM_WAVE = 60;
/**
 * "Cơ duyên phượt thủ": once a run, the endless road's first boss beaten (past wave LUCK_WAVE), a wheel of these (one in
 * six each): a short name on the wheel, what it does once it's won.
 */
export const LUCK_WAVE = 10;
export const LUCK_PRIZES: [string, string][] = [
  ["🧬 Nhân bản mini ×3", "Nhận 3 máy nhân bản cỡ nhỏ: chạm một xe từ 3⛽ trở xuống, bấm 🧬 để có thêm 1 chiếc ★1."],
  ["🎲 10 Roll free", "10 lần roll tiếp theo không mất xăng."],
  ["🎁 Xe 4⛽", "Nhận ngay 1 xe 4⛽ ngẫu nhiên ★1."],
  ["⛽ +20 xăng", "Cộng ngay 20⛽."],
  ["🌟 Xe 2⛽ ★2", "Nhận ngay 1 xe 2⛽ ★2 ngẫu nhiên."],
  ["🔄 Chợ mới mỗi bấm", "Từ giờ tới hết ván, mỗi lần bấm ⏫ Chợ đều làm mới 5 thẻ, kể cả khi chưa lên đủ cấp."],
];
/** The small cloners' reach: rides of this tier or under. */
export const MINI_CLONE_TIER = 3;
export const SYSTEM_PRIZES = ["⛽ +150 xăng", "🧬 Máy nhân bản", "🎁 Xe 4⛽ ★3", "⚡ Bắn nhanh +10%", "🌟 Xe 5⛽ ★2"];
const SYSTEM_FUEL = 150;
const SYSTEM_BUFF = 1.1;

// ---------- Tộc hệ: rides of a maker or a kind together on the field (the endless road's) ----------
export type ClanId = "yamaha" | "honda" | "kawasaki" | "naked" | "sport" | "offroad" | "touring" | "caocao" | "thoso" | "chiton";
/**
 * Each clan: its rides (bậc), the counts of them on the field (different rides, the bench not counted) its steps take, and
 * what each step does. A step's numbers are its own knobs (CLAN_TUNE).
 */
export type Clan = { id: ClanId; name: string; icon: string; lvls: number[]; steps: number[]; info: string[] };
export const CLAN_TUNE = {
  /** Yamaha: the seconds of shooting that fill the rev bar, by its step; then BOOST_S s of twice the rate, a foe more hit. */
  revFill: [8, 6, 4],
  boostS: 3,
  /** Honda: a wave dealt with pays this share of the fuel kept, at most `cap`, by its step; the 5's roll, the 7's harm. */
  honda: { pct: [0.1, 0.15, 0.2], cap: [10, 20, 40], roll: 1, harm: 1.25 },
  /** Kawasaki: its rides faster as the foes near the tent (past `half` of the road, past `last`); the team's rage. */
  kawa: { half: 0.5, halfK: 1.3, last: 0.8, lastK: 1.8, rage: 1.5, rageS: 5, rageEvery: 15, rageAt: 0.9 },
  /** Sport: a crit's chance by its step, ×`k`; at the top, `splash` of it on the foes near (`r`). */
  sport: { p: [0.08, 0.15, 0.25], k: 3, splash: 0.3, r: 45 },
  /** Địa hình: mud pools a wave by its step (`r` along the road), slower by `slow`; the 5's trip (not a boss). */
  mud: { n: [3, 5], r: 18, slow: 0.3, trip: 0.2, tripS: 1 },
  /** Touring: next to another, harder; the horn on the bosses (every `every` s, its daze by step), bosses harder. */
  tour: { side: 1.2, boss: 1.25, allBoss: 1.1, every: 20, first: 6, stun: [1.5, 2.5], dazed: 1.25 },
  /** Cào cào: faster, its shots hopping on (`k` of the harm, `r` away; a ★3's twice), slowing. */
  cao: { rate: 1.2, k: 0.7, r: 70, slow: 0.2, slowS: 1 },
  /** Thô sơ: harder next to one (each), the tent saved once (all dazed `stun` s). */
  tho: { side: 0.08, stun: 2 },
  /** Chí tôn: all harder (not the tractor's missiles: a tractor alone would carry a team to the end). */
  chi: { harm: 1.1 },
};
export const CLANS: Clan[] = [
  {
    id: "naked",
    name: "Naked",
    icon: "🏍️",
    lvls: [3, 4, 17, 26, 18, 19, 20, 21, 22, 9, 30],
    steps: [3, 5, 7, 11],
    info: [
      "Mỗi quái bị hạ có 25% cho 1 điểm Naked",
      "Mỗi quái bị hạ có 50% cho 1 điểm Naked",
      "Mỗi quái bị hạ cho 1 điểm Naked, 10% thêm 1 điểm",
      "Mỗi quái bị hạ cho 3 điểm Naked",
    ],
  },
  {
    id: "yamaha",
    name: "Yamaha",
    icon: "🔵",
    lvls: [3, 4, 5, 12, 17, 22, 25],
    steps: [3, 5, 7],
    info: [
      "Xe Yamaha bắn liên tục 8 giây thì bốc đầu 3 giây: bắn nhanh gấp đôi, đạn xuyên thêm 1 quái",
      "Bốc đầu sau 6 giây bắn",
      "Bốc đầu sau 4 giây bắn; MT-09 bốc đầu thì mỗi quái nó hạ tích lũy gấp đôi",
    ],
  },
  {
    id: "honda",
    name: "Honda",
    icon: "🔴",
    lvls: [6, 7, 8, 15, 19, 24, 29],
    steps: [3, 5, 7],
    info: [
      "Hết đợt được thêm lãi 10% số xăng đang giữ (tối đa +10⛽)",
      "Lãi 15% (tối đa +20⛽); roll chỉ còn 1⛽",
      "Lãi 20% (tối đa +40⛽); xe Honda +25% sát thương; mỗi chợ mới có 1 thẻ Honda giảm nửa giá",
    ],
  },
  {
    id: "kawasaki",
    name: "Kawasaki",
    icon: "🟢",
    lvls: [9, 26, 28],
    steps: [3],
    info: [
      "Green Rage: quái qua nửa đường thì xe Kawasaki bắn nhanh +30%, vào 20% đường cuối thì +80%; Z1000 buff cả 8 ô quanh nó (tính ô chéo); quái vào 10% đường cuối thì cả đội nổi điên 5 giây, bắn nhanh +50% (hồi 15 giây)",
    ],
  },
  {
    id: "sport",
    name: "Sport",
    icon: "🏁",
    lvls: [15, 16, 5, 27, 28, 12, 23],
    steps: [3, 5, 7],
    info: ["Đạn xe Sport 8% chí mạng ×3", "15% chí mạng ×3", "25% chí mạng ×3, phát chí mạng nổ lan 30% sang quái quanh đó"],
  },
  {
    id: "offroad",
    name: "Địa hình",
    icon: "⛰️",
    lvls: [25, 6, 8, 29, 11],
    steps: [3, 5],
    info: [
      "Đầu mỗi đợt rải 3 vũng bùn trên đường: quái lội bùn chậm 30%",
      "5 vũng bùn; quái lội vào có 20% trượt ngã, đứng yên 1 giây (trừ trùm)",
    ],
  },
  {
    id: "touring",
    name: "Touring",
    icon: "🧳",
    lvls: [24, 7, 10, 29, 11],
    steps: [2, 3, 5],
    info: [
      "Xe Touring đứng kề một xe Touring khác +20% sát thương",
      "Xe Touring +25% sát thương lên trùm; có trùm thì cả đoàn bóp còi, trùm choáng 1,5 giây (20 giây một lần)",
      "Còi làm trùm choáng 2,5 giây, trùm đang choáng mất thêm 25% sát thương; cả đội +10% sát thương lên trùm",
    ],
  },
  {
    id: "caocao",
    name: "Cào cào",
    icon: "🦗",
    lvls: [25, 6],
    steps: [2],
    info: ["Xe cào cào bắn nhanh +20%, đạn nảy sang 1 quái gần đó (70% sát thương, ★3 nảy 2 lần) và làm chậm 20% trong 1 giây"],
  },
  {
    id: "thoso",
    name: "Thô sơ",
    icon: "🛞",
    lvls: [1, 2, 14],
    steps: [1, 3],
    info: ["Mỗi xe thô sơ cho các xe kề bên +8% sát thương", "Cứu lều 1 lần mỗi ván: quái lọt lều bị chặn lại, cả bãi choáng 2 giây"],
  },
  {
    id: "chiton",
    name: "Chí tôn",
    icon: "👣",
    lvls: [13],
    steps: [1],
    info: ["Mọi xe +10% sát thương; mỗi đợt quái đầu tiên chạm lều bị đá về giữa đường (trừ trùm)"],
  },
];
export const CLAN = Object.fromEntries(CLANS.map((c) => [c.id, c])) as Record<ClanId, Clan>;
/** The clans a ride is of. */
export const clansOf = (lvl: number) => CLANS.filter((c) => c.lvls.includes(lvl));
/** Naked: a kill's chance of points, by its step (over 1: that many sure, the rest a chance). */
export const NAKED_RATE = [0.25, 0.5, 1.1, 3];
/** Naked points' goals and what each gives; past the last, each NAKED_MORE more points, NAKED_MORE_SCORE points of the run. */
export const NAKED_GOALS: [number, string][] = [
  [10, "+5⛽"],
  [100, "5 lần roll free"],
  [1000, "1 máy nhân bản mini"],
  [2500, "1 xe 4⛽ ★1 ngẫu nhiên"],
  [10000, "1 xe 5⛽ ★1 ngẫu nhiên"],
  [25000, "Xe Naked +25% sát thương"],
  [60000, "1 máy nhân bản"],
  [100000, "Xe Naked +50% sát thương (thay +25%)"],
];
export const NAKED_MORE = 10000;
export const NAKED_MORE_SCORE = 100000;
/** The bombers past ENDLESS_END (on: the endless road ends there). */
const RAID_ON = true;
/** On the shop road, the first foe to reach the tent lets a tractor out of it: back down the whole road, every foe it meets gone (MOWER px/s). */
const MOWER = 240;
/** The bombers, in game s: across the map in `fly`, the bombs land at `drop`, the run over at `end`. */
const RAID = { fly: 3, drop: 1.6, end: 4.2 };
/** A ride's rank, from Xe lăn (1) up: a 2 cẳng's stars count on (the tractor, the top: TOP + STAR_MAX). */
export const rankOf = (b: { lvl: number; star?: number; shop?: boolean }) =>
  b.shop ? SHOP_TIER[b.lvl - 1] * copiesOf(b.star ?? 0) : b.lvl + (b.lvl === TOP ? (b.star ?? 0) : 0);
/** The endless road's bosses, in turn (one every 10 waves). */
export const ENDLESS_BOSSES: FoeKind[] = ["cat", "bo", "khunglong", "den", "chet", "kimanh"];
/** Who comes as the boss on a wave (the endless road: one every 10 waves, in turn). */
export function bossOn(level: LevelDef, w: number): FoeKind | undefined {
  if (level.endless) {
    // (the last wave: the phone, its own boss)
    if (w === ENDLESS_END) return "phone";
    return w % 10 === 0 ? ENDLESS_BOSSES[(w / 10 - 1) % ENDLESS_BOSSES.length] : undefined;
  }
  return w === wavesOf(level) ? level.boss : undefined;
}
/** How many waves a level has: level n, 9 + n (10 at the first, 29 at the 20th); the endless road, no end. */
export const wavesOf = (level: LevelDef) => (level.endless ? Infinity : 9 + level.n);
const CAT_HOP = 4; // s between hops
const CAT_HOP_D = 70;
const CAT_SLEEP_EVERY = 9;
const CAT_SLEEP = 2;

// ---------- the maps ----------

type Pt = [number, number];
export type Slot = { x: number; y: number; r: number; c: number };
/** `reach`: the shop road's ★1 and ★2 ranges here (the roads lie farther from the spots on some maps; else SHOP_RANGE's). */
export type MapDef = { path: Pt[]; slots: Slot[]; tent: Pt; len: number; cum: number[]; reach?: [number, number] };

function makeMap(path: Pt[], slots: Slot[], tent: Pt, mirror: boolean): MapDef {
  const fx = (x: number) => (mirror ? W - x : x);
  const p = path.map(([x, y]) => [fx(x), y] as Pt);
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return {
    path: p,
    slots: slots.map((s) => ({ ...s, x: fx(s.x) })),
    tent: [fx(tent[0]), tent[1]],
    len: cum[cum.length - 1],
    cum,
  };
}

// A: the road sweeps across the screen four times, three rows of 5 spots between the sweeps
const LANES_A = [40, 185, 330, 475];
const PATH_A: Pt[] = [
  [-20, 40],
  [335, 40],
  [335, 185],
  [25, 185],
  [25, 330],
  [335, 330],
  [335, 475],
  [62, 475],
];
const SLOTS_A: Slot[] = [0, 1, 2].flatMap((r) =>
  [70, 125, 180, 235, 290].map((x, c) => ({ x, y: (LANES_A[r] + LANES_A[r + 1]) / 2, r, c })),
);
// B: up and down, three columns of 5 spots between
const PATH_B: Pt[] = [
  [30, -20],
  [30, 480],
  [130, 480],
  [130, 40],
  [230, 40],
  [230, 480],
  [330, 480],
  [330, 70],
];
const SLOTS_B: Slot[] = [0, 1, 2].flatMap((c) => [100, 180, 260, 340, 420].map((y, r) => ({ x: 80 + c * 100, y, r, c })));
// C (the endless road): B's road and its 15 spots, in a forest (it had 18 once, six rows: see the constructor for a save from then)
const SLOTS_C: Slot[] = [0, 1, 2].flatMap((c) => [100, 180, 260, 340, 420].map((y, r) => ({ x: 80 + c * 100, y, r, c })));

export type MapId = "A" | "A2" | "B" | "B2" | "C";
export const MAPS: Record<MapId, MapDef> = {
  // (A's roads lie a little farther: 85 and 185 reach as much of them as 70 and 170 do on B)
  A: { ...makeMap(PATH_A, SLOTS_A, [36, 475], false), reach: [85, 185] },
  A2: { ...makeMap(PATH_A, SLOTS_A, [36, 475], true), reach: [85, 185] },
  B: makeMap(PATH_B, SLOTS_B, [330, 44], false),
  C: makeMap(PATH_B, SLOTS_C, [330, 44], false),
  B2: makeMap(PATH_B, SLOTS_B, [330, 44], true),
};

/** A map turned half round (180°): its road starting at the other corner, the tent at the opposite one, the spots the same ones. */
function turnMap(m: MapDef): MapDef {
  const t = ([x, y]: Pt): Pt => [W - x, H - y];
  return { ...m, path: m.path.map(t), slots: m.slots.map((s) => ({ ...s, x: W - s.x, y: H - s.y })), tent: t(m.tent), cum: [...m.cum] };
}
/** The endless road's map turned round (a new run takes it half the time: the foes come in from the lower right). */
export const MAP_C_TURNED = turnMap(MAPS.C);

export function posAt(m: MapDef, d: number): Pt {
  const p = m.path;
  if (d <= 0) return p[0];
  for (let i = 1; i < p.length; i++)
    if (d <= m.cum[i]) {
      const k = (d - m.cum[i - 1]) / (m.cum[i] - m.cum[i - 1]);
      return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k];
    }
  return p[p.length - 1];
}

// ---------- the levels ----------

export type Speaker = "vinh" | "hjnhnx" | "bi-an" | "kimanh";
export type Line = [Speaker, string];
/** `hp`: the foes' health, × ; `fuel`: what kills and waves give, × ; `kinds`: who comes (besides chickens and dogs). */
export type LevelDef = {
  n: number;
  chapter: number;
  name: string;
  map: MapId;
  hp: number;
  fuel?: number;
  kinds?: FoeKind[];
  boss?: FoeKind;
  /** The endless road: waves without end, a boss every 10. */
  endless?: boolean;
  /** …the shop road (Chợ xe): rides bought from a shop, three of a kind one star up. */
  shop?: boolean;
  /** The tent's health (20 if not said). */
  tent?: number;
  intro: Line[];
  outro: Line[];
};

export const CHAPTERS = [
  { n: 1, name: "Ra quân", where: "Hà Nội → Hoà Bình" },
  { n: 2, name: "Tây Bắc", where: "Mộc Châu → Tà Xùa" },
  { n: 3, name: "Cực Bắc", where: "Hà Giang → Mã Pí Lèng" },
  { n: 4, name: "Về đích", where: "Đường về xuôi" },
];

export const LEVELS: LevelDef[] = [
  {
    n: 1,
    chapter: 1,
    name: "Rời Hà Nội",
    map: "A",
    hp: 1,
    intro: [
      ["vinh", "Cuối cùng cũng xuất phát! Mỗi tội cả đoàn toàn xe lăn với xe đạp…"],
      ["hjnhnx", "Kệ, đi rồi lên đời dần. Tối nay cắm trại ở đây, giữ lều cho chắc!"],
      ["vinh", "Bấm Triệu hồi để có xe. Kéo 2 xe giống nhau chồng lên nhau là ghép được xe xịn hơn, còn được tặng thêm xe nữa."],
    ],
    outro: [["hjnhnx", "Qua đêm đầu tiên! Đàn gà tan tác hết rồi."]],
  },
  {
    n: 2,
    chapter: 1,
    name: "Đại lộ Thăng Long",
    map: "A2",
    hp: 1.4,
    intro: [
      ["vinh", "Ơ, sao đàn gà hôm nay hung thế nhỉ?"],
      ["hjnhnx", "Có cả chó hoang nữa, con này chạy nhanh lắm. Kéo xe ra chỗ khúc cua mà chặn."],
    ],
    outro: [["vinh", "Hình như có ai đứng trên đồi nhìn xuống trại mình…"]],
  },
  {
    n: 3,
    chapter: 1,
    name: "Dốc Cun",
    map: "B",
    hp: 1.8,
    intro: [
      ["hjnhnx", "Dốc Cun đây rồi. Quái chết hay rơi can xăng 🛢️, chạm vào nhặt nhanh nhé!"],
      ["vinh", "Triệu hồi càng về sau càng đắt, ghép xe thì miễn phí. Tiết kiệm xăng!"],
    ],
    outro: [
      ["bi-an", "…Vui nhỉ. Đi chơi vui nhỉ."],
      ["hjnhnx", "Ai vừa nói gì à?"],
    ],
  },
  {
    n: 4,
    chapter: 1,
    name: "Đèo Thung Khe",
    map: "B2",
    hp: 2.3,
    intro: [
      ["vinh", "Sương bắt đầu xuống rồi. Đêm nay chắc đông quái lắm."],
      ["hjnhnx", "Xe lăn hồi máu lều, xe đạp có lúc bắn 2 phát. Chạm vào xe để xem skill nhé!"],
    ],
    outro: [
      ["vinh", "Lại cái bóng đội mũ bảo hiểm… nó cầm theo gì kìa?"],
      ["hjnhnx", "Trông như… túi hạt cho mèo?"],
    ],
  },
  {
    n: 5,
    chapter: 1,
    name: "Mai Châu",
    map: "A",
    hp: 2.6,
    boss: "cat",
    intro: [
      ["hjnhnx", "Tới Mai Châu rồi, tối nay nướng cá ngủ nhà sàn thôi!"],
      ["vinh", "Khoan… con mèo kia to bất thường. Nó đang nhìn chằm chằm vào cá nướng!"],
      ["bi-an", "Đi đi mèo ơi. Phá đám bọn nó cho chị."],
      ["vinh", "Mèo nhảy cóc được đấy, xe nẹt pô làm nó choáng thì hết nhảy. Lúc nó ngủ thì đạn không xi nhê đâu!"],
    ],
    outro: [
      ["vinh", "Con mèo ngậm cá chạy mất rồi!"],
      ["hjnhnx", "Ai đã thả nó ra nhỉ… Thôi, mai lên Tây Bắc!"],
    ],
  },
  // ---- chapter 2: Tây Bắc
  {
    n: 6,
    chapter: 2,
    name: "Mộc Châu",
    map: "B",
    hp: 3.2,
    fuel: 1.15,
    kinds: ["muoi"],
    intro: [
      ["vinh", "Mộc Châu mát ghê! Mỗi tội… muỗi ở đâu ra mà lắm thế này!"],
      ["hjnhnx", "Muỗi bay cả đàn, bắn từng con không xuể. XR190L với CL500 hất bùn trúng cả đám đấy."],
    ],
    outro: [
      ["vinh", "Có ai thấy bình xịt muỗi của tôi không? Vừa để đây xong."],
      ["bi-an", "…Cho chừa. Đi chơi không rủ."],
    ],
  },
  {
    n: 7,
    chapter: 2,
    name: "Đồi chè trái tim",
    map: "A2",
    hp: 3.4,
    fuel: 1.15,
    kinds: ["muoi", "trau"],
    intro: [
      ["hjnhnx", "Đồi chè đẹp quá, chụp ảnh đã… Ơ trâu đâu ra đứng giữa đường thế kia?"],
      ["vinh", "Trâu máu trâu thật đấy. R15 bắn tỉa con nhiều máu nhất, MT-15 đánh dấu cho cả đoàn bắn đau hơn."],
    ],
    outro: [["vinh", "Mấy con trâu này có người dắt tới. Dây thừng còn buộc nơ hồng nữa…"]],
  },
  {
    n: 8,
    chapter: 2,
    name: "Bắc Yên",
    map: "B2",
    hp: 3.8,
    fuel: 1.2,
    kinds: ["muoi", "suong"],
    intro: [
      ["hjnhnx", "Sương xuống dày đặc, chẳng thấy gì luôn!"],
      ["vinh", "Sương mù phải tới sát xe mới bắn được. Xe GS có đèn pha thì soi lộ sương mù cho cả bãi."],
    ],
    outro: [
      ["hjnhnx", "Sao sương mù hôm nay có mùi nước hoa nhỉ?"],
      ["vinh", "Chắc tại ông xịt nhiều quá."],
    ],
  },
  {
    n: 9,
    chapter: 2,
    name: "Đường lên Tà Xùa",
    map: "A",
    hp: 3.6,
    fuel: 1.2,
    kinds: ["muoi", "trau", "suong"],
    intro: [
      ["vinh", "Dốc lên Tà Xùa đây rồi. Muỗi, trâu, sương mù… đủ cả!"],
      ["hjnhnx", "Xe hất bùn đặt chỗ khúc cua, xe bắn tỉa gần lều. Chạm vào xe để xem tầm bắn nhé."],
    ],
    outro: [["bi-an", "Mai lên sống lưng khủng long hả? Để xem đèn có cho qua không."]],
  },
  {
    n: 10,
    chapter: 2,
    name: "Sống lưng khủng long",
    map: "B",
    hp: 7.2,
    fuel: 1.25,
    kinds: ["muoi", "trau", "suong"],
    boss: "den",
    intro: [
      ["hjnhnx", "Ơ… ai cắm đèn giao thông trên đỉnh núi thế này?"],
      ["vinh", "Nó đi được kìa! Đèn đỏ thì cả bãi xe phải dừng bắn, đèn xanh thì bắn nhanh gấp đôi."],
      ["hjnhnx", "Đèn đỏ thì tranh thủ mua xe, xếp lại bãi. Đèn xanh là xả hết sức!"],
    ],
    outro: [
      ["vinh", "Đèn tắt rồi! Dưới chân cột đèn có tờ giấy…"],
      ["hjnhnx", "“Lịch tour Hà Giang”… chữ ai viết mà quen thế nhỉ?"],
    ],
  },
  // ---- chapter 3: Cực Bắc
  {
    n: 11,
    chapter: 3,
    name: "Dốc Bắc Sum",
    map: "A2",
    hp: 3.8,
    fuel: 1.3,
    kinds: ["trau", "xeben"],
    intro: [
      ["hjnhnx", "Hà Giang rồi! Dốc Bắc Sum toàn xe ben chở đá."],
      ["vinh", "Xe ben có giáp, đạn yếu bắn như gãi ngứa. Ghép xe to lên, Harley nẹt pô còn phá được giáp."],
    ],
    outro: [["vinh", "Có người ngồi trên xe ben vẫy tay chào… đội mũ bảo hiểm màu hồng."]],
  },
  {
    n: 12,
    chapter: 3,
    name: "Cổng trời Quản Bạ",
    map: "B",
    hp: 5.2,
    fuel: 1.3,
    kinds: ["muoi", "gio", "suong"],
    intro: [
      ["hjnhnx", "Gió trên cổng trời mạnh khiếp!"],
      ["vinh", "Gió lốc đi tới đâu, quái quanh nó chạy nhanh tới đó. Hạ gió trước!"],
    ],
    outro: [["hjnhnx", "Gió thổi bay mất cái lều của tôi rồi. May mà còn cái của ông."]],
  },
  {
    n: 13,
    chapter: 3,
    name: "Yên Minh",
    map: "A",
    hp: 4.3,
    fuel: 1.35,
    kinds: ["trau", "xeben", "gio"],
    intro: [
      ["vinh", "Đường Yên Minh đẹp như tranh, mỗi tội xe ben với trâu đi chung một làn."],
      ["hjnhnx", "Z1000 hú ga cho xe bên cạnh bắn nhanh hơn. Xếp nó ở giữa một cụm xe."],
    ],
    outro: [
      ["bi-an", "Ăn thắng cố chưa? Có ai mời chị ăn đâu."],
      ["vinh", "Ai nói đấy?! Lần này tôi nghe rõ luôn!"],
    ],
  },
  {
    n: 14,
    chapter: 3,
    name: "Phố cổ Đồng Văn",
    map: "B2",
    hp: 5.8,
    fuel: 1.4,
    kinds: ["muoi", "suong", "xeben", "gio"],
    intro: [
      ["hjnhnx", "Đêm phố cổ: sương, gió, xe ben… cả thế giới chống lại mình."],
      ["vinh", "Giữ trại tối nay xong thì mai lên Mã Pí Lèng. Cố lên!"],
    ],
    outro: [["vinh", "Trên đèo có cái bóng đen cầm lưỡi hái… chắc tôi buồn ngủ quá."]],
  },
  {
    n: 15,
    chapter: 3,
    name: "Mã Pí Lèng",
    map: "A2",
    hp: 5.7,
    fuel: 1.45,
    kinds: ["trau", "suong", "xeben", "gio"],
    boss: "chet",
    intro: [
      ["hjnhnx", "Mã Pí Lèng, vua của các con đèo!"],
      ["vinh", "Không phải tôi buồn ngủ đâu. Thần Chết thật kìa… mà đội mũ bảo hiểm, cầm lưỡi hái bằng nhựa?"],
      ["bi-an", "Dọa bọn nó một trận cho chị."],
      ["hjnhnx", "Nó khoá 💀 lần lượt từng xe, mỗi xe đứng im 2 giây. Đừng dồn hết sức vào một xe!"],
    ],
    outro: [
      ["vinh", "Thần Chết bỏ chạy, rơi lại cái mũ bảo hiểm màu hồng…"],
      ["hjnhnx", "Mũ này… tôi thấy ở đâu rồi. Thôi về xuôi đã, chuyện này chưa xong đâu."],
    ],
  },
  // ---- chapter 4: Về đích
  {
    n: 16,
    chapter: 4,
    name: "Vị Xuyên",
    map: "B",
    hp: 13,
    fuel: 1.5,
    kinds: ["muoi", "trau", "suong", "gio"],
    intro: [
      ["hjnhnx", "Về xuôi thôi! Mà sao quái còn đông hơn cả lúc đi thế này?"],
      ["vinh", "Như có ai gom hết quái cả hành trình dồn về đây vậy."],
    ],
    outro: [["vinh", "Lại cái mũ hồng! Ai treo nó trên cột mốc kia?"]],
  },
  {
    n: 17,
    chapter: 4,
    name: "Tuyên Quang",
    map: "A",
    hp: 12,
    fuel: 1.5,
    kinds: ["muoi", "suong", "xeben", "gio"],
    intro: [
      ["vinh", "Đêm nay ngủ Tuyên Quang. Ai còn xăng không?"],
      ["hjnhnx", "Ghép lên GS, Exciter đi. Đường về còn khó hơn đường đi."],
    ],
    outro: [
      ["bi-an", "Về Hà Nội rồi nói chuyện."],
      ["hjnhnx", "Giọng này… quen quá."],
    ],
  },
  {
    n: 18,
    chapter: 4,
    name: "Đèo Khế",
    map: "B2",
    hp: 19,
    fuel: 1.55,
    kinds: ["muoi", "trau", "suong", "xeben", "gio"],
    intro: [
      ["hjnhnx", "Đèo Khế, con đèo cuối cùng trước khi về đồng bằng."],
      ["vinh", "Sương, gió, xe ben… lại đủ cả. Cố lên!"],
    ],
    outro: [["vinh", "Trong túi cái mũ hồng có tờ hoá đơn trà sữa, ghi tên… “K.A.”"]],
  },
  {
    n: 19,
    chapter: 4,
    name: "Cầu Nhật Tân",
    map: "A2",
    hp: 16.5,
    fuel: 1.55,
    kinds: ["muoi", "trau", "suong", "xeben", "gio"],
    intro: [
      ["hjnhnx", "Thấy cầu Nhật Tân rồi! Sắp về tới nhà!"],
      ["vinh", "K.A.… Kim Anh?! Mà hồi đi tour mình có rủ Kim Anh không nhỉ?"],
      ["hjnhnx", "…Chết. Quên mất."],
    ],
    outro: [["bi-an", "Hồ Tây. Tối nay. Đừng có trốn."]],
  },
  {
    n: 20,
    chapter: 4,
    name: "Hồ Tây",
    map: "A",
    hp: 18.5,
    fuel: 1.6,
    kinds: ["muoi", "trau", "suong", "xeben", "gio"],
    boss: "kimanh",
    intro: [
      ["kimanh", "Tà Xùa, Mộc Châu, Hà Giang… vui nhỉ? Có ai rủ Kim Anh câu nào không?"],
      ["vinh", "Kim Anh bình tĩnh! Tại… tại nhóm chat bị lỗi!"],
      ["kimanh", "Mèo, đèn đỏ, thần chết: chị thả hết đấy. Giờ tới lượt chị!"],
      ["hjnhnx", "Kim Anh dỗi thì tàng hình, xe GS soi mới thấy. Lúc Kim Anh lên xe thì bắn dồn, đừng để uống trà sữa hồi máu!"],
    ],
    outro: [
      ["kimanh", "…Thôi được rồi. Lần sau đi đâu cũng phải rủ chị đấy!"],
      ["vinh", "Hứa! Tour sau Kim Anh dẫn đoàn luôn!"],
      ["hjnhnx", "Xe hỏng hết rồi… cả đoàn dắt bộ về thôi. 2 cẳng muôn năm!"],
      ["kimanh", "🧋 Mà đứa nào trả tiền trà sữa?"],
    ],
  },
  // ---- after the story: the endless road, its rides bought at a shop
  {
    n: 21,
    chapter: 4,
    name: "Chợ xe",
    map: "C",
    hp: 1,
    kinds: ["muoi", "trau", "suong", "xeben", "gio", "cub", "lead"],
    endless: true,
    shop: true,
    tent: 1,
    intro: [
      ["vinh", "Chợ xe: không gọi xe nữa, ra chợ mà mua! Roll 2 xăng, mua đủ 3 chiếc giống nhau là tự lên sao, tối đa 3 sao."],
      ["hjnhnx", "Nghe đồn gom đủ 9 chiếc 2 cẳng thì thành… máy cày? Lều vẫn chỉ 1 máu nhé!"],
    ],
    outro: [],
  },
];

// the story's levels are played the shop's way too
for (const l of LEVELS) l.shop = true;

type Spawn = { at: number; kind: FoeKind };
/** Wave w (1-10) of a level: who comes, and when (s after the wave starts). The same every time. */
export function waveOf(level: LevelDef, wave: number): Spawn[] {
  let w = wave;
  if (level.chapter === 1) {
    // chickens, with dogs spread through them
    const out: Spawn[] = [];
    const ga = 4 + 2 * w + level.n;
    const cho = level.n >= 2 ? Math.max(0, Math.floor((w - 1) * 0.7)) : w >= 6 ? w - 5 : 0;
    let at = 0;
    for (let i = 0; i < ga + cho; i++) {
      const isCho = cho > 0 && i % Math.max(2, Math.round((ga + cho) / cho)) === 1 && out.filter((s) => s.kind === "cho").length < cho;
      out.push({ at, kind: isCho ? "cho" : "ga" });
      at += isCho ? TUNE.gap * 0.7 : TUNE.gap;
    }
    return withBoss(level, w, out);
  }
  const has = (k: FoeKind) => level.kinds?.includes(k) ?? false;
  w = Math.min(w, 14); // (the endless road: no more foes past this, only tougher ones)
  const count: Partial<Record<FoeKind, number>> = {
    ga: 3 + w,
    cho: Math.floor((w - 1) * 0.7),
    muoi: has("muoi") ? Math.floor((w + 1) / 3) : 0, // swarms of 6
    trau: has("trau") ? Math.floor(w / 3) : 0,
    suong: has("suong") ? Math.floor((w + 2) / 3) : 0,
    xeben: has("xeben") ? Math.floor(w / 3) : 0,
    gio: has("gio") ? Math.floor(w / 4) : 0,
    cub: has("cub") ? Math.floor(w / 5) : 0, // threes
    lead: has("lead") ? Math.floor(w / 4) : 0,
  };
  const kinds = (Object.keys(count) as FoeKind[]).flatMap((k) => Array<FoeKind>(count[k] ?? 0).fill(k));
  // shuffled, the same way every time
  let seed = level.n * 131 + w * 17;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const out: Spawn[] = [];
  let at = 0;
  for (const k of kinds) {
    if (k === "muoi") {
      for (let m = 0; m < 6; m++) out.push({ at: at + m * 0.16, kind: "muoi" });
      at += 1.2;
    } else if (k === "cub") {
      for (let m = 0; m < 3; m++) out.push({ at: at + m * 0.35, kind: "cub" });
      at += 1.3;
    } else {
      out.push({ at, kind: k });
      at += k === "cho" ? TUNE.gap * 0.7 : k === "trau" || k === "xeben" || k === "lead" ? TUNE.gap * 1.6 : TUNE.gap;
    }
  }
  return withBoss(level, wave, out);
}
function withBoss(level: LevelDef, w: number, out: Spawn[]) {
  const boss = bossOn(level, w);
  if (boss) {
    const i = Math.floor(out.length / 3);
    out.splice(i, 0, { at: out[i].at, kind: boss });
  }
  return out;
}

// ---------- the game ----------

/** `doom`: marked by Death (turns ghost then); `ghost`: can't shoot till the wave is over. */
export type Bike = {
  id: number;
  lvl: number;
  /** Bought at the shop (its stars, the shop's: see SHOP_STAR_MAX). */
  shop?: boolean;
  /** Harm it has grown, for good (the shop road's 1⛽ rides and MT-09, by their kills). */
  bonus?: number;
  /** Harm it has done this wave (the damage board). */
  dealt?: number;
  /** Till when it shoots at half speed (a dinosaur's roar). */
  slowed?: number;
  /** Its shots so far (the RC 390's crit comes every RC_EVERY-th). */
  shots?: number;
  /** Stars of a 2 cẳng (two of the same stars make one more): each star doubles its harm. */
  star?: number;
  /** What a 2 cẳng has eaten (in Xe lăn: a ride of bậc L is 2^(L-1)), towards its next star. */
  exp?: number;
  spent: number;
  cd: number;
  lock: number;
  sk: number;
  isNew?: number;
  /** Where it aims (radians, 0: right, y down), and where it faces now (turning to the aim). */
  aim?: number;
  face?: number;
  /** Punched by Kim Anh: no shooting till then. */
  dazed?: number;
  doom?: number;
  ghost?: number;
  /** Yamaha (tộc hệ): its rev bar (s of shooting), and till when it's on its back wheel (faster, a foe more hit). */
  rev?: number;
  boost?: number;
};
export type Foe = {
  id: number;
  kind: FoeKind;
  w: number;
  hp: number;
  max: number;
  d: number;
  x: number;
  y: number;
  stun: number;
  slow: number;
  slowF: number;
  /** Death: it has marked a ride (on the shop road it marks just the once). */
  marked?: boolean;
  /** Till when it can't be hurt (just come down the pass: see SPAWN_SAFE). */
  safe?: number;
  /** When a 2 cẳng's sweep last pushed it back. */
  pushed?: number;
  mark: number;
  /** The MT-15 that marked it (the mark's extra harm is its own). */
  markBy?: Bike;
  hit: number; // when last hit (a flash)
  hop: number;
  nap: number;
  sleep: number;
  armourOff: number;
  /** Speed Triple's sickness: till when, and the ride whose it is (see SICK). */
  sick?: number;
  sickBy?: Bike;
  /** The phone: charging till then (can't be hurt: see PHONE). */
  charge?: number;
  /** A small boss (Kim Anh's helpers): a fraction of the health, and of the harm. */
  mini?: boolean;
  /** Kim Anh: her phase (1-3), hidden till, her timers. */
  phase?: number;
  hide?: number;
  kaT?: number;
  punchT?: number;
  /** Fog: seen (and shot at) till then. */
  seenTill?: number;
  /** Kim Anh: the harm she can still take (refills by the second). */
  budget?: number;
  split?: boolean;
  dead?: boolean;
  /** The mud pool it is in or was in last (Địa hình: a trip once a pool). */
  pool?: number;
};
export type Can = { id: number; x: number; y: number; until: number };
export type Fx =
  | {
      k: "bolt";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      to?: Foe;
      c: string;
      from: number;
      until: number;
      r: number;
      icon?: string;
    }
  | { k: "ring"; x: number; y: number; r: number; c: string; until: number; from: number }
  | { k: "text"; x: number; y: number; text: string; c: string; until: number; from: number }
  /** The tractor's missile, flying in an arc to where its bomb goes off. */
  | {
      k: "missile";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      until: number;
      from: number;
      bend?: number;
      wob?: number;
      big?: boolean;
    }
  /** The tractor's bomb: a flash, then a mushroom of smoke rising where it fell. */
  | { k: "nuke"; x: number; y: number; until: number; from: number }
  /** The bombers past the endless road's last wave: five planes in a V, top to bottom. */
  | { k: "raid"; until: number; from: number };
export type GameEvent =
  | { type: "toast"; text: string }
  | { type: "sound"; s: "shot" | "merge" | "up" | "coin" | "leak" | "wave" | "boss" | "sell" | "stun" | "doom" | "light" | "boom" }
  | { type: "wave"; w: number }
  | { type: "end"; win: boolean }
  /** A tractor made on the shop road ("Thành tựu nông dân"). */
  | { type: "farmer" }
  /** The system switched on (the endless road past SYSTEM_WAVE): its wheel to spin. */
  | { type: "system" }
  | { type: "luck" };

/** What's kept at the start of a wave, to go on after the page is closed. */
export type Snapshot = {
  level: number;
  wave: number;
  fuel: number;
  hp: number;
  calls: number;
  bikes: (
    [number, number] | [number, number, number] | [number, number, number, number] | [number, number, number, number, number] | null
  )[];
  /** The endless road's points so far. */
  score?: number;
  /** The shop road's shop: its level, its cards (bậc; null: bought), locked or not, and whether a tractor was made. */
  shop?: {
    lv: number;
    cards: (number | null)[];
    locked: boolean;
    farmer?: boolean;
    /** (a number: an old save's 2 cẳng given) */
    gifts?: number | [number, number][];
    dear?: number | null;
    mower?: boolean;
    /** The endless road's map turned round (see MAP_C_TURNED). */
    turned?: boolean;
    /** The MT-09s' grown harm (see mtBonus). */
    mt?: number;
    /** Presses paid toward the next level (see SHOP_UP_STEPS). */
    upStep?: number;
    /** Off the next press's price (see UP_DRIFT). */
    upOff?: number;
    /** The system: its wheel spun (`done`) or waiting (`due`), the cloners left, the rides' rate buff. */
    sys?: { due: boolean; done: boolean; cloners: number; buff: number };
    /** "Cơ duyên phượt thủ": its wheel waiting or spun, and what it gave that's still in hand. */
    luck?: { due: boolean; done: boolean; mini: number; free: number; upNew: boolean };
    /** Tộc hệ: the Naked points, the goals reached, the tent saved (Thô sơ). */
    clan?: { naked: number; got: number; saved: boolean };
  };
};

export const starsFor = (hp: number) => (hp >= 18 ? 3 : hp >= 10 ? 2 : 1);
export const levelScore = (hp: number) => starsFor(hp) * 1000 + hp * 20;

export class Game {
  level: LevelDef;
  map: MapDef;
  rng: () => number;
  t = 0;
  fuel = START_FUEL;
  hp = TENT_HP;
  /** The tent's health at the start (and the most it can be healed to). */
  maxHp = TENT_HP;
  /** Bá khí the 2 cẳng picked up this run (only when `lootBk`: a logged-in player's). */
  bk = 0;
  lootBk = false;
  /** The endless road's points (see SHOP_POINTS). */
  score = 0;
  calls = 0;
  wave = 0; // started
  bikes: (Bike | null)[];
  /** The bench (see BENCH): rides waiting, not fighting. */
  bench: (Bike | null)[];
  /** The shop road: the shop's level, its cards (bậc; null: bought), whether it's kept as it is, the copies left of each ride. */
  shopLv = 1;
  /** Presses paid toward the next level (see SHOP_UP_STEPS). */
  upStep = 0;
  /** Off the next press's price, the waves have worn (see UP_DRIFT). */
  upOff = 0;
  /**
   * The MT-09s' grown harm, one store for them all (each kill by one, MT09_GROW): their shots' harm, the share of the foe's
   * health, their speed and their sure kills go by it; kept when every MT-09 is sold, for the next one bought.
   */
  mtBonus = 0;
  /** Every MT-09 on the field shown the store's harm as its own; one on the bench, MT09_BENCH of it (fed, that's all it adds). */
  private mtSync() {
    for (const b of this.bikes) if (b?.shop && b.lvl === LV.mt09) b.bonus = this.mtBonus;
    for (const b of this.bench) if (b?.shop && b.lvl === LV.mt09) b.bonus = Math.round(this.mtBonus * MT09_BENCH * 10) / 10;
  }
  cards: (number | null)[] = [];
  /** The card that costs double this time (half the shops have one), or null. */
  dear: number | null = null;
  shopLocked = false;
  pool: number[] = [];
  /** A tractor made this run (the shop road's "Thành tựu nông dân"). */
  farmer = false;
  /** The shop road's tent tractor: used (once a run), and where it is on the road while it's out (null: not out). */
  mowerUsed = false;
  mower: number | null = null;
  foes: Foe[] = [];
  /** When the bombers came (past the endless road's last wave; null: not yet), and the kills the rides they blew up paid. */
  raid: number | null = null;
  raidBonus = 0;
  /** The points for the tent's shield still whole at the bombers (see SHIELD_BONUS). */
  shieldBonus = 0;
  /** The foe the most rides aim at now (null: none). */
  focus: Foe | null = null;
  cans: Can[] = [];
  fx: Fx[] = [];
  events: GameEvent[] = [];
  queue: (Spawn & { w: number })[] = [];
  left: number[] = []; // per wave: foes still to deal with
  /** Per wave: all the foes it has had (those added on the way too: Death's ghosts, Kim Anh's helpers). */
  total: number[] = [];
  leaked: boolean[] = [];
  nextAt: number | null = 2;
  status: "play" | "win" | "lose" = "play";
  kills = 0;
  /** The red light's colour while it's on the road (null: not), and whether it's being run. */
  light: "green" | "yellow" | "red" | null = null;
  lightT = 0;
  /** The fog that can be seen (and shot) now. */
  seenFog = new Set<Foe>();
  private doomT = 0;
  /** The spot Death held last (the shop road's: it goes on to another). */
  private held = -1;
  /** Shots in flight: their harm, when they land. */
  private pending: { at: number; run: () => void }[] = [];
  private seq = 0;
  /** The endless road's map turned round this run (see MAP_C_TURNED). */
  turned = false;

  constructor(level: LevelDef, rng: () => number = Math.random, snap?: Snapshot) {
    this.level = level;
    this.map = MAPS[level.map];
    // the endless road: a new run, its map turned round half the time (a run kept, as it was)
    if (level.endless) {
      this.turned = snap ? !!snap.shop?.turned : rng() < 0.5;
      if (this.turned) this.map = MAP_C_TURNED;
    }
    this.hp = this.maxHp = level.tent ?? TENT_HP;
    this.rng = rng;
    this.bikes = Array(this.map.slots.length).fill(null);
    this.bench = Array(level.shop ? SHOP.bench : BENCH).fill(null);
    if (level.shop && !snap) this.fuel = SHOP.start;
    if (snap) {
      this.wave = snap.wave - 1;
      this.fuel = snap.fuel;
      this.hp = snap.hp;
      this.score = snap.score ?? 0;
      this.calls = snap.calls;
      const make = (b: Snapshot["bikes"][number]) => (b ? this.newBike(b[0], b[1], b[2] ?? 0, b[3] ?? 0, b[4] ?? 0) : null);
      if (snap.bikes.length <= this.size) snap.bikes.forEach((b, i) => this.put(i, make(b)));
      else {
        // a save from a bigger field (the endless road had 18 spots): its field's first spots, its bench as it was; the rides
        // past the field now to the bench's free spots (not the MT-09's feeding one), or sold when there's none
        const field = this.bikes.length;
        const was = snap.bikes.length - this.bench.length;
        const over: Bike[] = [];
        snap.bikes.forEach((b, i) => {
          const nb = make(b);
          if (i >= was) this.put(field + i - was, nb);
          else if (i < field) this.put(i, nb);
          else if (nb) over.push(nb);
        });
        for (const b of over) {
          const k = this.bench.findIndex((x, j) => !x && j < this.bench.length - 1);
          if (k >= 0) this.put(field + k, b);
          else this.fuel += b.spent;
        }
      }
    }
    if (level.shop) {
      // the copies left: all, less the ones owned and the ones on show
      // (a gift from outside the pool may make the copies owned more than there are: none left then)
      this.pool = SHOP_TIER.map((_, i) => poolOf(i + 1));
      for (const b of [...this.bikes, ...this.bench])
        if (b) this.pool[b.lvl - 1] = Math.max(0, this.pool[b.lvl - 1] - copiesOf(b.star ?? 0));
      if (snap?.shop) {
        this.shopLv = snap.shop.lv;
        this.upStep = snap.shop.upStep ?? 0;
        this.upOff = snap.shop.upOff ?? 0;
        this.shopLocked = snap.shop.locked;
        this.farmer = !!snap.shop.farmer;
        const gifts = snap.shop.gifts ?? [];
        this.gifts = typeof gifts === "number" ? Array.from({ length: gifts }, () => [TOP, 0] as [number, number]) : gifts;
        if (snap.shop.sys) {
          this.sysDue = snap.shop.sys.due;
          this.sysDone = snap.shop.sys.done;
          this.cloners = snap.shop.sys.cloners;
          this.rateBuff = snap.shop.sys.buff;
        }
        if (snap.shop.luck) {
          this.luckDue = snap.shop.luck.due;
          this.luckDone = snap.shop.luck.done;
          this.miniCloners = snap.shop.luck.mini;
          this.freeRolls = snap.shop.luck.free;
          this.upNew = snap.shop.luck.upNew;
        }
        if (snap.shop.clan) {
          this.naked = snap.shop.clan.naked;
          this.nakedGot = snap.shop.clan.got;
          this.saved = snap.shop.clan.saved;
        }
        this.dear = snap.shop.dear ?? null;
        this.mowerUsed = !!snap.shop.mower;
        // (an older save: the store from the MT-09s' own)
        this.mtBonus =
          snap.shop.mt ?? Math.max(0, ...[...this.bikes, ...this.bench].map((b) => (b?.shop && b.lvl === LV.mt09 ? (b.bonus ?? 0) : 0)));
        this.cards = snap.shop.cards.map((c) => (c && this.pool[c - 1] > 0 ? (this.pool[c - 1]--, c) : null));
      } else {
        // a Xe lăn to start with, and a shop on the house
        if (!snap) {
          const free = this.freeSlots();
          this.put(free[Math.floor(this.rng() * free.length)], this.newBike(1, SHOP_TIER[0]));
          this.pool[0]--;
        }
        this.refill();
      }
    }
  }

  // ---- tộc hệ (the endless road's: see CLANS)
  /** Each clan's rides on the field now (different ones), and the step that makes. */
  clanN = {} as Record<ClanId, number>;
  clanStep = {} as Record<ClanId, number>;
  /** Naked points, and its goals reached (past the last: each NAKED_MORE more). */
  naked = 0;
  nakedGot = 0;
  /** The tent saved once (Thô sơ); the wave whose foe was kicked back (Chí tôn). */
  saved = false;
  private kickW = -1;
  /** Touring's horn: its clock; Kawasaki's rage: till when, and when it may come again; the foe nearest the tent (0 → 1). */
  private hornT = 0;
  rageT = -99;
  private rageReady = 0;
  nearP = 0;
  /** Địa hình's mud pools this wave (where on the road, and on the map). */
  pools: { d: number; x: number; y: number }[] = [];
  /** The card at half price (Honda's top step), or null. */
  cheap: number | null = null;
  /** Count the clans on the field (the endless road's only). */
  clans() {
    const on = new Set(this.level.endless ? this.bikes.flatMap((b) => (b?.shop ? [b.lvl] : [])) : []);
    for (const c of CLANS) {
      const n = c.lvls.filter((l) => on.has(l)).length;
      this.clanN[c.id] = n;
      this.clanStep[c.id] = c.steps.filter((k) => n >= k).length;
    }
  }
  /** The step clan `id` has reached (0: none). */
  cl(id: ClanId) {
    return this.clanStep[id] ?? 0;
  }
  private of(id: ClanId, b: Bike | null) {
    return !!b?.shop && CLAN[id].lvls.includes(b.lvl);
  }
  /** The rides on the four sides of field spot i. */
  private side(i: number) {
    const s = this.map.slots[i];
    return this.map.slots.flatMap((o, j) => (Math.abs(o.r - s.r) + Math.abs(o.c - s.c) === 1 && this.bikes[j] ? [this.bikes[j]!] : []));
  }
  /** Naked's harm, × (its goals). */
  nakedHarm() {
    return this.nakedGot >= 8 ? 1.5 : this.nakedGot >= 6 ? 1.25 : 1;
  }
  /** The harm of the ride on field spot i, × (its clans'). */
  harmAt(i: number) {
    const b = this.bikes[i];
    if (!b?.shop || !this.level.endless) return 1;
    const side = this.side(i);
    let k = 1;
    if (this.cl("honda") >= 3 && this.of("honda", b)) k *= CLAN_TUNE.honda.harm;
    if (this.cl("touring") && this.of("touring", b) && side.some((o) => this.of("touring", o))) k *= CLAN_TUNE.tour.side;
    k *= 1 + side.filter((o) => this.of("thoso", o)).length * CLAN_TUNE.tho.side;
    if (this.cl("chiton")) k *= CLAN_TUNE.chi.harm;
    if (this.of("naked", b)) k *= this.nakedHarm();
    return k;
  }
  /** The next Naked goal (its points), the goals reached so far being `got`. */
  nakedNeed(got = this.nakedGot) {
    const last = NAKED_GOALS[NAKED_GOALS.length - 1][0];
    return got < NAKED_GOALS.length ? NAKED_GOALS[got][0] : last + (got - NAKED_GOALS.length + 1) * NAKED_MORE;
  }
  /** Naked points for a kill, and the goals they reach. */
  private nakedKill() {
    const st = this.cl("naked");
    if (!st) return;
    const r = NAKED_RATE[st - 1];
    this.naked += Math.floor(r) + (this.rng() < r % 1 ? 1 : 0);
    while (this.naked >= this.nakedNeed()) {
      const k = this.nakedGot++;
      let what = k < NAKED_GOALS.length ? NAKED_GOALS[k][1] : `+${NAKED_MORE_SCORE.toLocaleString("vi-VN")} điểm`;
      if (k === 0) this.fuel += 5;
      else if (k === 1) this.freeRolls += 5;
      else if (k === 2) this.miniCloners++;
      else if (k === 3 || k === 4) {
        const ls = SHOP_TIER.flatMap((t, j) => (t === k + 1 && this.pool[j] > 0 ? [j + 1] : []));
        if (ls.length) {
          const lvl = ls[Math.floor(this.rng() * ls.length)];
          this.pool[lvl - 1]--;
          this.gifts.push([lvl, 0]);
          this.giveGifts();
          what = `1 ${rideInfo(lvl).name} ★1`;
        } else {
          this.fuel += 20;
          what = "+20⛽";
        }
      } else if (k === 6) this.cloners++;
      else if (k >= NAKED_GOALS.length) this.score += NAKED_MORE_SCORE;
      this.say(`🏍️ Naked ${this.nakedNeed(k).toLocaleString("vi-VN")} điểm: ${what}`);
      this.sound("up");
    }
  }
  /** What a roll costs (Honda's middle step: less). */
  rollCost() {
    return this.cl("honda") >= 2 ? CLAN_TUNE.honda.roll : SHOP.roll;
  }

  // ---- the shop (the shop road)
  /** How far a ride shoots on this map (see MapDef's `reach`). */
  reach(b: Bike) {
    const r = rangeOf(b);
    return b.shop && r < ALL && this.map.reach ? this.map.reach[rangeStar(b)] : r;
  }
  /** Is the ride on field spot i (★1/★2, the shop road's) next to a Z1000: it shoots Z_REACH farther. */
  byZ(i: number) {
    const b = this.at(i);
    if (!b?.shop || this.onBench(i) || (b.star ?? 0) >= SHOP_STAR_MAX) return false;
    const s = this.map.slots[i];
    return this.bikes.some(
      (o, j) => o?.shop && o.lvl === LV.z1000 && j !== i && Math.abs(this.map.slots[j].r - s.r) + Math.abs(this.map.slots[j].c - s.c) === 1,
    );
  }
  /** How far the ride on spot i shoots now (a Z1000 next door: Z_REACH farther, if it's not the whole map already). */
  reachAt(i: number) {
    const b = this.at(i)!;
    const r = this.reach(b);
    return r < ALL && this.byZ(i) ? r * Z_REACH : r;
  }
  /** Is the ride on field spot i a shop road Z1000 with a ride on all four sides (the whole map, and harder)? */
  zFull(i: number) {
    const b = this.bikes[i];
    const s = this.map.slots[i];
    return (
      !!b &&
      !!b.shop &&
      b.lvl === LV.z1000 &&
      this.map.slots.filter((o, j) => Math.abs(o.r - s.r) + Math.abs(o.c - s.c) === 1 && this.bikes[j]).length === 4
    );
  }
  /** How much faster the Z1000 on field spot i shoots: with a ride on all four sides, by the dearest of them (see Z_FULL_RATE). */
  zRate(i: number) {
    if (!this.zFull(i)) return 1;
    const s = this.map.slots[i];
    const top = Math.max(
      ...this.map.slots.flatMap((o, j) => {
        const n = this.bikes[j];
        return Math.abs(o.r - s.r) + Math.abs(o.c - s.c) === 1 && n ? [n.shop ? SHOP_TIER[n.lvl - 1] : 1] : [];
      }),
    );
    return 1 + Z_FULL_RATE[top - 1];
  }
  /** How far the wave now is dealt with (0 → 1: the foes gone of all it has had), or null between waves. */
  waveDone() {
    const all = this.total[this.wave];
    return all ? Math.min(1, Math.max(0, (all - (this.left[this.wave] ?? 0)) / all)) : null;
  }
  /** The bench's last spot feeds the MT-09s (shop road) while one is on the field: is it lit? */
  feedOn() {
    return this.bikes.some((b) => b?.shop && b.lvl === LV.mt09);
  }
  /** The harm the ride on the feeding spot adds to an MT-09's shots (see MT09_FEED). */
  feedOf(b: Bike) {
    const f = this.bench[this.bench.length - 1];
    return b.shop && b.lvl === LV.mt09 && f ? MT09_FEED[b.star ?? 0] * bikeDamage(f) : 0;
  }
  /** How much faster an MT-09 shoots for the ride feeding it (see MT09_FEED_RATE). */
  feedRate(b: Bike) {
    const f = this.bench[this.bench.length - 1];
    return b.shop && b.lvl === LV.mt09 && f ? MT09_FEED_RATE[f.star ?? 0] : 1;
  }
  /**
   * The shots a second of the ride on field spot i, piece by piece: its own, then each thing making it faster or slower now
   * (a label, a factor), and all of it together. On the bench: its own only (it doesn't fight).
   */
  rateParts(i: number) {
    const b = this.at(i);
    const base = b ? bikeRate(b) : 0;
    const parts: [string, number][] = [];
    if (!b || this.onBench(i)) return { base, parts, total: base };
    const t = this.t;
    const slots = this.map.slots;
    const s = slots[i];
    if (b.lvl === 3 && b.sk % 10 >= 8) parts.push(["Lên ga", 2]);
    // (a Z1000 next door: 25% faster; on the shop road by its stars, the best of them if more than one)
    let zBoost = 1;
    // (Kawasaki: the 8 spots round it, the corners too)
    const kawa = this.cl("kawasaki") > 0;
    this.bikes.forEach((o, j) => {
      const dr = Math.abs(slots[j].r - s.r);
      const dc = Math.abs(slots[j].c - s.c);
      if (o?.lvl === 9 && j !== i && (kawa && o.shop ? Math.max(dr, dc) === 1 : dr + dc === 1))
        zBoost = Math.max(zBoost, o.shop ? Z_BOOST[o.star ?? 0] : 1.25);
    });
    if (zBoost > 1) parts.push(["cạnh Z1000", zBoost]);
    if (this.zFull(i)) parts.push(["Z1000 đủ 4 xe", this.zRate(i)]);
    if (this.feedRate(b) > 1) parts.push(["ô nạp MT-09", this.feedRate(b)]);
    if (b.shop && b.lvl === LV.mt09 && this.mtBonus >= MT09_EXEC_PER)
      parts.push(["tích lũy", 1 + Math.floor(this.mtBonus / MT09_EXEC_PER) * MT09_RATE]);
    if (this.rateBuff > 1) parts.push(["hệ thống", this.rateBuff]);
    if (b.shop && this.level.endless) {
      const k = CLAN_TUNE.kawa;
      if ((b.boost ?? 0) > t) parts.push(["Yamaha bốc đầu", 2]);
      if (kawa && this.of("kawasaki", b) && this.nearP >= k.half) parts.push(["Green Rage", this.nearP >= k.last ? k.lastK : k.halfK]);
      if (this.rageT > t) parts.push(["Kawasaki nổi điên", k.rage]);
      if (this.cl("caocao") && this.of("caocao", b)) parts.push(["Cào cào", CLAN_TUNE.cao.rate]);
    }
    if (this.light === "green") parts.push(["đèn xanh", 2]);
    if ((b.slowed ?? 0) > t) parts.push(["khủng long gầm", 0.5]);
    return { base, parts, total: parts.reduce((v, [, k]) => v * k, base) };
  }
  /** Rides on the field now, and how many may be. */
  fieldCount() {
    return this.bikes.filter(Boolean).length;
  }
  cap() {
    return Math.min((this.level.endless ? SHOP_CAP_ENDLESS : SHOP_CAP)[this.shopLv - 1], this.map.slots.length);
  }
  /**
   * A card from what's left: its tier by the shop's odds (none left of it: the next one down, then up), a ride of it by its
   * copies left (one already ★3: half as likely).
   */
  private draw(): number | null {
    const odds = SHOP_ODDS[this.shopLv - 1];
    let x = this.rng() * 100;
    let tier = 0;
    while (tier < 4 && x >= odds[tier]) x -= odds[tier++];
    const order = [...Array(5).keys()].sort((a, b) => (a <= tier ? tier - a : 10 + a) - (b <= tier ? tier - b : 10 + b));
    // (a ride already ★3: half as likely)
    const maxed = new Set([...this.bikes, ...this.bench].flatMap((b) => (b && (b.star ?? 0) >= SHOP_STAR_MAX ? [b.lvl] : [])));
    const weight = (l: number) => this.pool[l - 1] * (maxed.has(l) ? 0.5 : 1);
    for (const tr of order) {
      const lvls = SHOP_TIER.flatMap((t, i) => (t === tr + 1 && this.pool[i] > 0 ? [i + 1] : []));
      const all = lvls.reduce((n, l) => n + weight(l), 0);
      if (!all) continue;
      let y = this.rng() * all;
      for (const l of lvls) {
        y -= weight(l);
        if (y < 0) {
          this.pool[l - 1]--;
          return l;
        }
      }
    }
    return null;
  }
  /** A new shop: the cards not bought back in the pool, five new ones. */
  private refill() {
    for (const c of this.cards) if (c) this.pool[c - 1]++;
    this.cards = Array.from({ length: SHOP.cards }, () => this.draw());
    this.dear = this.rng() < SHOP.dearChance ? Math.floor(this.rng() * SHOP.cards) : null;
    // (Honda's top step: a Honda card at half price, not the dear one)
    const hondas = this.cards.flatMap((c, k) => (c && k !== this.dear && CLAN.honda.lvls.includes(c) ? [k] : []));
    this.cheap = this.cl("honda") >= 3 && hondas.length ? hondas[Math.floor(this.rng() * hondas.length)] : null;
  }
  private get shopOpen() {
    return !!this.level.shop && this.status === "play" && this.raid === null;
  }
  /** A new shop, for SHOP.roll fuel. */
  roll() {
    if (!this.shopOpen || (this.fuel < this.rollCost() && !this.freeRolls)) return false;
    if (this.freeRolls > 0) this.freeRolls--;
    else this.fuel -= this.rollCost();
    this.refill();
    this.sound("coin");
    return true;
  }
  /** Presses the shop's next level takes (null: at the top). */
  upSteps() {
    return SHOP_UP[this.shopLv - 1] === undefined ? null : (SHOP_UP_STEPS[this.shopLv - 1] ?? 1);
  }
  /** What the next press toward the shop's next level costs (null: at the top): its price split among its presses. */
  upCost() {
    const total = SHOP_UP[this.shopLv - 1];
    const n = this.upSteps();
    if (total === undefined || n === null) return null;
    return Math.max(0, Math.round((total * (this.upStep + 1)) / n) - Math.round((total * this.upStep) / n) - this.upOff);
  }
  /** A press toward the shop's next level (better odds, more rides on the field); the last of its presses levels it up. */
  shopUp() {
    const c = this.upCost();
    if (!this.shopOpen || c === null || this.fuel < c) return false;
    this.fuel -= c;
    const lv = this.shopLv;
    this.upNext();
    // (the luck's prize: every press a new shop, not just a level's)
    if (this.upNew && lv === this.shopLv && !this.shopLocked) this.refill();
    return true;
  }
  /** The press now done (paid, or worn down to nothing): on to the next, or the next level. */
  private upNext() {
    const n = this.upSteps() ?? 1;
    this.upOff = 0;
    this.upStep++;
    if (this.upStep < n) {
      this.say(`⏫ Nâng chợ lên cấp ${this.shopLv + 1}: ${this.upStep}/${n}`);
      this.sound("coin");
      return;
    }
    this.upStep = 0;
    this.shopLv++;
    // (a new level: the shop's cards new at once, by its odds, free; not when it's locked)
    if (!this.shopLocked) this.refill();
    this.say(`⏫ Chợ lên cấp ${this.shopLv}: ${this.cap()} xe trên bãi`);
    this.sound("up");
  }
  /** A wave dealt with: the shop's next press costs UP_DRIFT less (worn to nothing: done, the rest off the next). */
  private upDrift() {
    let left = UP_DRIFT;
    while (left > 0) {
      const c = this.upCost();
      if (c === null) return;
      if (left >= c) {
        left -= c;
        this.upNext();
      } else {
        this.upOff += left;
        left = 0;
      }
    }
  }
  toggleLock() {
    this.shopLocked = !this.shopLocked;
    return this.shopLocked;
  }
  /** The rides like `lvl` with `star` stars, field first. */
  private copies(lvl: number, star: number) {
    return [...Array(this.size).keys()].filter((i) => {
      const b = this.at(i);
      return b && b.lvl === lvl && (b.star ?? 0) === star && !isTractor(b);
    });
  }
  /** Where a ride bought goes: three of a kind as it comes ("merge"), or a free spot (the field's while it may have more, then the bench's). */
  private whereTo(lvl: number): number | "merge" | null {
    if (this.copies(lvl, 0).length >= 2) return "merge";
    if (this.fieldCount() < this.cap() && this.freeSlots().length) {
      const free = this.freeSlots();
      return free[Math.floor(this.rng() * free.length)];
    }
    return this.freeBench()[0] ?? null;
  }
  /** What card k costs (its tier; double, the dear one). */
  price(k: number) {
    const c = this.cards[k];
    return c ? (k === this.cheap ? Math.ceil(SHOP_TIER[c - 1] / 2) : SHOP_TIER[c - 1] * (k === this.dear ? 2 : 1)) : 0;
  }
  /** Can card k be bought (the fuel, and a spot for it or a merge)? */
  canBuy(k: number) {
    const c = this.cards[k];
    return this.shopOpen && !!c && this.fuel >= this.price(k) && this.whereTo(c) !== null;
  }
  /** Card k bought: on a spot, or (the third of a kind) merged at once, the ones on the field too. */
  buy(k: number) {
    const c = this.cards[k];
    if (!c || !this.shopOpen) return false;
    const price = this.price(k);
    const to = this.whereTo(c);
    if (this.fuel < price || to === null) return false;
    this.fuel -= price;
    this.cards[k] = null;
    const nb = this.newBike(c, price);
    if (to === "merge") this.combine(nb);
    else {
      this.put(to, nb);
      this.combine();
    }
    this.sound("coin");
    return true;
  }
  /**
   * Card k held down: every card like it bought, as far as the fuel goes and each has somewhere to go (a free spot, or a
   * merge). With no spot, two cards still make a star with a ★1 copy owned: bought together, merged at once. Returns how many were bought.
   */
  buyAll(k: number) {
    const c = this.cards[k];
    if (!c || !this.shopOpen) return 0;
    const left = [k, ...this.cards.flatMap((o, j) => (o === c && j !== k ? [j] : []))];
    let bought = 0;
    while (left.length) {
      const j = left[0];
      if (this.fuel < this.price(j)) break;
      if (this.whereTo(c) !== null) {
        if (!this.buy(j)) break;
        left.shift();
        bought++;
        continue;
      }
      // no spot: buy the cards a star needs, all at once (merged, they take no spot)
      // (one ★1 owned at least: the merged one stays on its spot)
      const need = 3 - this.copies(c, 0).length;
      const take = left.slice(0, need);
      if (need > 2 || take.length < need || take.reduce((n, i) => n + this.price(i), 0) > this.fuel) break;
      const bikes = take.map((i) => {
        const price = this.price(i);
        this.fuel -= price;
        this.cards[i] = null;
        return this.newBike(c, price);
      });
      // (the ones beyond the last, on spots for the moment, added to the bench and gone again once merged)
      const extra = bikes.length - 1;
      for (let e = 0; e < extra; e++) {
        this.bench.push(null);
        this.put(this.size - 1, bikes[e]);
      }
      this.combine(bikes[extra]);
      for (let e = 0; e < extra; e++) {
        const last = this.size - 1;
        const b = this.at(last);
        if (b) {
          // (not merged away after all: into a spot freed by the merge)
          const to = this.freeSlots().find(() => this.fieldCount() < this.cap()) ?? this.freeBench().find((i) => i !== last);
          if (to === undefined) break;
          this.put(last, null);
          this.put(to, b);
        }
        this.bench.pop();
      }
      left.splice(0, need);
      bought += need;
      this.sound("coin");
    }
    return bought;
  }
  /**
   * Three of a kind (and stars) make one, a star up, again and again: kept where the one on the field was (the first),
   * the others gone. `extra`: one just bought, not on a spot (it goes into the first three).
   */
  private combine(extra?: Bike) {
    for (let guard = 0; guard < 20; guard++) {
      let done = true;
      for (let star = 0; star < SHOP_STAR_MAX && done; star++)
        for (let lvl = 1; lvl <= ALL_LVLS && done; lvl++) {
          const at = this.copies(lvl, star);
          const xtra = extra && extra.lvl === lvl && (extra.star ?? 0) === star ? 1 : 0;
          if (at.length + xtra < 3) continue;
          done = false;
          const keep = at[0];
          const k = this.at(keep)!;
          // the others: the one bought first, then the ones on the bench, then the field's (from the last)
          const gone = [...at.slice(1)].sort((a, b) => Number(this.onBench(b)) - Number(this.onBench(a)) || b - a).slice(0, 2 - xtra);
          let spent = k.spent + (xtra ? extra!.spent : 0);
          // (the harm the copies grew, kept: added up)
          let bonus = (k.bonus ?? 0) + (xtra ? (extra!.bonus ?? 0) : 0);
          for (const i of gone) {
            spent += this.at(i)!.spent;
            bonus += this.at(i)!.bonus ?? 0;
            this.put(i, null);
          }
          if (bonus) k.bonus = Math.min(bonusCap({ lvl, star: star + 1 }, !this.level.endless), bonus);
          if (xtra) extra = undefined;
          k.star = star + 1;
          k.spent = spent;
          k.lock = 0;
          k.isNew = this.t;
          k.doom = k.ghost = undefined; // (merged: Death's mark gone, as by hand)
          if (isTractor(k)) {
            this.farmer = true;
            this.events.push({ type: "farmer" });
            this.sound("boss");
          } else {
            this.say(`⭐ ${rideInfo(lvl).name} ★${star + 2}!`);
            this.sound("up");
          }
        }
      if (done) break;
    }
    this.giveGifts();
  }
  /** Rides given ([bậc, stars]: the system's prizes, a cloner's copy), not yet placed: in as soon as there's a spot (or a merge). */
  gifts: [number, number][] = [];
  private giveGifts() {
    while (this.gifts.length && this.level.shop) {
      const [lvl, star] = this.gifts[0];
      // (two like it already: it makes a star with them, no spot needed)
      if (star < SHOP_STAR_MAX && this.copies(lvl, star).length >= 2) {
        this.gifts.shift();
        this.combine(this.newBike(lvl, 0, star));
        continue;
      }
      const to = this.fieldCount() < this.cap() && this.freeSlots().length ? this.freeSlots()[0] : this.freeBench()[0];
      if (to === undefined) return;
      this.gifts.shift();
      this.put(to, this.newBike(lvl, 0, star));
      this.combine();
    }
  }

  // ---- the system ("Hệ thống mê đi phượt"): past SYSTEM_WAVE on the endless road, a wheel of prizes, once a run
  /** The system: switched on (its wheel waiting to be spun), done; the cloners in hand; the rides' rate, × (its buff). */
  sysDue = false;
  sysDone = false;
  cloners = 0;
  rateBuff = 1;
  /** Spin the system's wheel: one of SYSTEM_PRIZES (its index), given at once. */
  spinSystem(): number {
    if (!this.sysDue) return -1;
    this.sysDue = false;
    this.sysDone = true;
    let k = Math.floor(this.rng() * SYSTEM_PRIZES.length);
    // a 5⛽ ★2 takes three copies from the pool: none with three left, the fuel instead
    const tops = SHOP_TIER.flatMap((t, i) => (t === 5 && this.pool[i] >= 3 ? [i + 1] : []));
    if (k === 4 && !tops.length) k = 0;
    if (k === 0) this.fuel += SYSTEM_FUEL;
    else if (k === 1) this.cloners++;
    else if (k === 2) {
      const fours = SHOP_TIER.flatMap((t, i) => (t === 4 ? [i + 1] : []));
      this.gifts.push([fours[Math.floor(this.rng() * fours.length)], 2]);
    } else if (k === 3) this.rateBuff *= SYSTEM_BUFF;
    else {
      const lvl = tops[Math.floor(this.rng() * tops.length)];
      this.pool[lvl - 1] -= 3;
      this.gifts.push([lvl, 1]);
    }
    this.giveGifts();
    this.sound("up");
    return k;
  }
  // ---- "Cơ duyên phượt thủ" (see LUCK_PRIZES)
  luckDue = false;
  luckDone = false;
  /** Small cloners (rides of MINI_CLONE_TIER or under), free rolls left, and every shop press a new shop. */
  miniCloners = 0;
  freeRolls = 0;
  upNew = false;
  /** Spin the luck's wheel: one of LUCK_PRIZES (its index), given at once. */
  spinLuck(): number {
    if (!this.luckDue) return -1;
    this.luckDue = false;
    this.luckDone = true;
    let k = Math.floor(this.rng() * LUCK_PRIZES.length);
    const fours = SHOP_TIER.flatMap((t, i) => (t === 4 && this.pool[i] > 0 ? [i + 1] : []));
    const twos = SHOP_TIER.flatMap((t, i) => (t === 2 && this.pool[i] >= 3 ? [i + 1] : []));
    // (a ride the pool has none of: the fuel instead)
    if ((k === 2 && !fours.length) || (k === 4 && !twos.length)) k = 3;
    if (k === 0) this.miniCloners += 3;
    else if (k === 1) this.freeRolls += 10;
    else if (k === 2) {
      const lvl = fours[Math.floor(this.rng() * fours.length)];
      this.pool[lvl - 1]--;
      this.gifts.push([lvl, 0]);
    } else if (k === 3) this.fuel += 20;
    else if (k === 4) {
      const lvl = twos[Math.floor(this.rng() * twos.length)];
      this.pool[lvl - 1] -= 3;
      this.gifts.push([lvl, 1]);
    } else this.upNew = true;
    this.giveGifts();
    this.sound("up");
    return k;
  }
  /** Can the ride on spot i be cloned (a cloner, or a small one for a ride of MINI_CLONE_TIER or under)? */
  canClone(i: number) {
    const b = this.at(i);
    return !!b && (this.cloners > 0 || (this.miniCloners > 0 && SHOP_TIER[b.lvl - 1] <= MINI_CLONE_TIER));
  }
  /** A cloner used on spot i: one more of that ride, ★1 (from outside the pool); a small one first, where it may. */
  clone(i: number) {
    const b = this.at(i);
    if (!b || !this.canClone(i) || !this.shopOpen) return false;
    if (this.miniCloners > 0 && SHOP_TIER[b.lvl - 1] <= MINI_CLONE_TIER) this.miniCloners--;
    else this.cloners--;
    this.gifts.push([b.lvl, 0]);
    this.giveGifts();
    this.say(`🧬 Nhân bản 1 ${rideInfo(b.lvl).name} ★1!`);
    this.sound("up");
    return true;
  }

  private newBike(lvl: number, spent: number, star = 0, exp = 0, bonus = 0): Bike {
    return {
      id: ++this.seq,
      lvl,
      star,
      exp,
      spent,
      cd: 0,
      lock: 0,
      sk: 0,
      isNew: this.t,
      ...(this.level.shop ? { shop: true } : {}),
      ...(bonus ? { bonus } : {}),
    };
  }
  /** Merging all at once: no toast or sound for each merge. */
  private quiet = false;
  private say(text: string) {
    if (this.quiet) return;
    this.events.push({ type: "toast", text });
  }
  private sound(s: Extract<GameEvent, { type: "sound" }>["s"]) {
    if (this.quiet) return;
    this.events.push({ type: "sound", s });
  }

  /** At the start of a wave: what to keep. */
  snapshot(): Snapshot {
    return {
      level: this.level.n,
      wave: Math.max(1, this.wave),
      fuel: this.fuel,
      hp: this.hp,
      calls: this.calls,
      score: this.score,
      ...(this.level.shop
        ? {
            shop: {
              lv: this.shopLv,
              cards: [...this.cards],
              locked: this.shopLocked,
              farmer: this.farmer,
              gifts: this.gifts.map(([l, st]) => [l, st] as [number, number]),
              sys: { due: this.sysDue, done: this.sysDone, cloners: this.cloners, buff: this.rateBuff },
              luck: { due: this.luckDue, done: this.luckDone, mini: this.miniCloners, free: this.freeRolls, upNew: this.upNew },
              clan: { naked: this.naked, got: this.nakedGot, saved: this.saved },
              dear: this.dear,
              mower: this.mowerUsed,
              mt: this.mtBonus,
              turned: this.turned,
              upStep: this.upStep,
              upOff: this.upOff,
            },
          }
        : {}),
      bikes: [...this.bikes, ...this.bench].map((b) =>
        b
          ? b.bonus
            ? [b.lvl, b.spent, b.star ?? 0, b.exp ?? 0, Math.round(b.bonus * 10) / 10]
            : b.star || b.exp
              ? [b.lvl, b.spent, b.star ?? 0, b.exp ?? 0]
              : [b.lvl, b.spent]
          : null,
      ),
    };
  }

  get busy() {
    return this.foes.length > 0;
  }
  cost() {
    return Math.min(30, 10 + this.calls);
  }
  /**
   * The spots: 0… the field's, then the bench's (from `bikes.length`). `at`/`put` read and write either.
   */
  get size() {
    return this.bikes.length + this.bench.length;
  }
  onBench(i: number) {
    return i >= this.bikes.length;
  }
  at(i: number): Bike | null {
    return (this.onBench(i) ? this.bench[i - this.bikes.length] : this.bikes[i]) ?? null;
  }
  private put(i: number, b: Bike | null) {
    if (this.onBench(i)) this.bench[i - this.bikes.length] = b;
    else this.bikes[i] = b;
  }
  /** The field's free spots. */
  freeSlots() {
    return this.bikes.flatMap((b, i) => (b ? [] : [i]));
  }
  /** The bench's free spots (as spots: from `bikes.length`). */
  freeBench() {
    return this.bench.flatMap((b, k) => (b ? [] : [this.bikes.length + k]));
  }
  canSummon() {
    return (
      this.status === "play" &&
      !this.level.shop &&
      this.raid === null &&
      this.fuel >= this.cost() &&
      (this.freeBench().length > 0 || this.freeSlots().length > 0)
    );
  }

  /** A ride at random (75% Xe lăn, 18% Xe đạp, 6% TFX, 1% MT-15): on a free spot of the field at random (the bench's first, if the field is full). */
  summon(): number {
    if (!this.canSummon()) return -1;
    const free = this.freeSlots();
    const i = free.length ? free[Math.floor(this.rng() * free.length)] : this.freeBench()[0];
    const c = this.cost();
    const x = this.rng();
    const lvl = x < 0.75 ? 1 : x < 0.93 ? 2 : x < 0.99 ? 3 : 4;
    this.fuel -= c;
    this.calls++;
    this.put(i, this.newBike(lvl, c));
    if (lvl >= 3) this.say(`✨ Triệu hồi được ${RIDES[lvl - 1].name}!`);
    this.sound("coin");
    return i;
  }

  /** A ride dragged from spot `from` and let go on spot `to`: moved, swapped or merged. */
  /** Would letting `from` go on `to` feed it to a 2 cẳng (not a plain merge)? Then the player is asked: eat or swap. */
  wouldEat(from: number, to: number) {
    const a = this.at(from);
    const b = this.at(to);
    if (!a || !b || from === to || this.level.shop || b.lvl !== TOP || (b.star ?? 0) >= STAR_MAX) return false;
    return !(a.lvl === TOP && (a.star ?? 0) === (b.star ?? 0));
  }

  /** `eat`: a ride let go on a 2 cẳng is eaten (or, false, the two swap). */
  drop(from: number, to: number, eat = true): "move" | "swap" | "merge" | null {
    const a = this.at(from);
    if (!a || from === to || this.status !== "play" || this.raid !== null || to < 0 || to >= this.size) return null;
    const b = this.at(to);
    const lock = this.busy ? MOVE_LOCK : 0;
    // (the shop road: only so many on the field; no merging by hand there, the shop does it)
    if (this.level.shop && !b && this.onBench(from) && !this.onBench(to) && this.fieldCount() >= this.cap()) {
      this.say(`Bãi chỉ chứa ${this.cap()} xe: nâng chợ để thêm chỗ`);
      return null;
    }
    if (this.level.shop && b) {
      this.put(to, { ...a, lock: this.onBench(to) ? 0 : lock });
      this.put(from, { ...b, lock: this.onBench(from) ? 0 : lock });
      return "swap";
    }
    if (!b) {
      this.put(to, { ...a, lock });
      this.put(from, null);
      return "move";
    }
    if (b.lvl === a.lvl && a.lvl < TOP) {
      const lvl = a.lvl + 1;
      this.put(to, { ...this.newBike(lvl, a.spent + b.spent) });
      // a gift two steps below, where the dragged one was
      this.put(from, lvl >= 3 ? this.newBike(lvl - 2, 0) : null);
      const gift = lvl >= 3 ? `\n🎁 Tặng thêm ${RIDES[lvl - 3].name}` : "";
      this.say(`🏍️ Lên đời ${RIDES[lvl - 1].name}!${gift}`);
      this.sound(lvl >= 5 ? "up" : "merge");
      return "merge";
    }
    if (b.lvl === TOP && a.lvl === TOP && (a.star ?? 0) === (b.star ?? 0) && (a.star ?? 0) < STAR_MAX) {
      // two 2 cẳng of the same stars: one more star (twice the harm), and a gift two steps below
      const nb = this.newBike(TOP, a.spent + b.spent, (a.star ?? 0) + 1, (a.exp ?? 0) + (b.exp ?? 0));
      this.starUp(nb);
      this.maybeTractor(nb, a.star ?? 0);
      this.put(to, nb);
      this.put(from, this.newBike(TOP - 2, 0));
      this.say(`⭐ ${RIDES[TOP - 1].name} ${nb.star} sao!\n🎁 Tặng thêm ${RIDES[TOP - 3].name}`);
      this.sound("up");
      return "merge";
    }
    if (b.lvl === TOP && eat && (b.star ?? 0) < STAR_MAX) {
      // any other ride let go on a 2 cẳng: eaten (its spot freed), its worth towards the next star
      const before = b.star ?? 0;
      b.exp = (b.exp ?? 0) + worthOf(a);
      b.spent += a.spent;
      this.put(from, null);
      this.starUp(b);
      this.maybeTractor(b, before);
      const s = this.map.slots[to];
      const pct = Math.floor(((b.exp ?? 0) / starNeed(b.star ?? 0)) * 100);
      if (s)
        this.fx.push({
          k: "text",
          x: s.x,
          y: s.y - 24,
          text: `🍽️ tiến độ nâng cấp ${pct}%`,
          c: "#fde68a",
          until: this.t + 0.9,
          from: this.t,
        });
      if ((b.star ?? 0) > before) this.say(`⭐ ${RIDES[TOP - 1].name} ăn no, lên ${b.star} sao!`);
      this.sound((b.star ?? 0) > before ? "up" : "merge");
      return "merge";
    }
    this.put(to, { ...a, lock });
    this.put(from, { ...b, lock });
    return "swap";
  }

  /** A 2 cẳng that has eaten enough: a star (or more), up to STAR_MAX (then it eats no more). */
  private starUp(b: Bike) {
    while ((b.star ?? 0) < STAR_MAX && (b.exp ?? 0) >= starNeed(b.star ?? 0)) {
      b.exp = (b.exp ?? 0) - starNeed(b.star ?? 0);
      b.star = (b.star ?? 0) + 1;
    }
    if ((b.star ?? 0) >= STAR_MAX) b.exp = 0;
  }
  /** A 2 cẳng that just got to STAR_MAX: said, loud. */
  private maybeTractor(b: Bike, before: number) {
    if (before < STAR_MAX && (b.star ?? 0) >= STAR_MAX) {
      this.say("🚜 2 cẳng hoá MÁY CÀY!\n☢️ Bom nguyên tử mỗi 5 giây");
      this.sound("boss");
    }
  }

  /**
   * Maybe (`chance`) a foe taken down leaves a ride behind (a 2 cẳng of 0 stars, or `lvl`): on a free spot (the field's, else the bench's);
   * all full, in place of a Xe lăn at random (none: no 2 cẳng).
   */
  private dropTop(f: Foe, chance: number, lvl = TOP) {
    if (this.level.shop || this.rng() >= chance) return false;
    const free = this.freeSlots();
    const pick = (xs: number[]) => xs[Math.floor(this.rng() * xs.length)];
    const chairs = [...Array(this.size).keys()].filter((i) => this.at(i)?.lvl === 1);
    const at = free.length ? pick(free) : (this.freeBench()[0] ?? (chairs.length ? pick(chairs) : undefined));
    if (at === undefined) return false;
    this.put(at, this.newBike(lvl, 0));
    this.fx.push({ k: "text", x: f.x, y: f.y - 26, text: `🎁 ${RIDES[lvl - 1].name}!`, c: "#fde047", until: this.t + 1.2, from: this.t });
    return true;
  }

  /** A foe a 2 cẳng took down: half the time fuel on it, and bá khí every time (an account's). */
  private loot(f: Foe) {
    const t = this.t;
    const fuel = !this.level.shop && this.rng() < TOP_LOOT.chance;
    if (fuel) this.fuel += TOP_LOOT.fuel;
    if (this.lootBk) this.bk += TOP_LOOT.bk;
    const text = [fuel && `+${TOP_LOOT.fuel}⛽`, this.lootBk && `+${TOP_LOOT.bk} bá khí`].filter(Boolean).join(" ");
    if (text) this.fx.push({ k: "text", x: f.x, y: f.y - 14, text, c: "#facc15", until: t + 0.9, from: t });
  }

  /** How near each spot is to the road (the nearest point of it), worked out once. */
  private roadNear?: number[];
  private nearRoad(i: number) {
    if (this.onBench(i)) return Infinity; // (a merge on the field over one on the bench)
    if (!this.roadNear) {
      const pts: Pt[] = [];
      for (let d = 0; d <= this.map.len; d += 6) pts.push(posAt(this.map, d));
      this.roadNear = this.map.slots.map((s) => Math.min(...pts.map((p) => Math.hypot(p[0] - s.x, p[1] - s.y))));
    }
    return this.roadNear[i];
  }
  /** Two rides that can merge, the lowest first (a 2 cẳng: by its stars), the one nearer the road to keep: [from, to]. */
  private pair(): [number, number] | null {
    const key = (b: Bike) => (b.lvl === TOP ? TOP + (b.star ?? 0) : b.lvl);
    // (at STAR_MAX, a 2 cẳng merges no more)
    const by = new Map<number, number[]>();
    for (let i = 0; i < this.size; i++) {
      const b = this.at(i);
      if (b && !(b.lvl === TOP && (b.star ?? 0) >= STAR_MAX)) by.set(key(b), [...(by.get(key(b)) ?? []), i]);
    }
    const k = [...by.keys()].filter((k) => by.get(k)!.length >= 2).sort((a, b) => a - b)[0];
    if (k === undefined) return null;
    const [a, b] = by
      .get(k)!
      .sort((x, y) => this.nearRoad(x) - this.nearRoad(y))
      .slice(0, 2);
    return [b, a];
  }
  /** Is there a pair? (the button lights up only then) */
  hasPair() {
    return this.status === "play" && !this.level.shop && this.raid === null && this.pair() !== null;
  }
  /** Every pair merged, again and again (the gifts too), till none is left: one toast for it all. */
  mergeAll(): number {
    if (!this.hasPair()) return 0;
    let n = 0;
    this.quiet = true;
    for (let p = this.pair(); p && n < 200; p = this.pair()) {
      this.drop(p[0], p[1]);
      n++;
    }
    this.quiet = false;
    if (!n) return 0;
    const top = [...this.bikes, ...this.bench].reduce<Bike | null>(
      (m, b) => (b && (!m || b.lvl > m.lvl || (b.lvl === m.lvl && (b.star ?? 0) > (m.star ?? 0))) ? b : m),
      null,
    )!;
    const name = `${RIDES[top.lvl - 1].name}${top.star ? ` ★${top.star}` : ""}`;
    this.say(`⏫ Ghép ${n} lượt · xe mạnh nhất: ${name}`);
    this.sound(top.lvl >= 5 ? "up" : "merge");
    return n;
  }

  /** Back half of what the ride cost. */
  sellPrice(i: number) {
    const b = this.at(i);
    return b ? (b.shop ? b.spent : Math.floor(b.spent / 2)) : 0;
  }
  sell(i: number) {
    const b = this.at(i);
    if (!b || this.status !== "play" || this.raid !== null) return 0;
    const p = this.sellPrice(i);
    if (this.level.shop) this.pool[b.lvl - 1] = Math.min(poolOf(b.lvl), this.pool[b.lvl - 1] + copiesOf(b.star ?? 0));
    this.fuel += p;
    this.put(i, null);
    this.sound("sell");
    return p;
  }

  /** A tap on the road: a fuel can there is picked up (sooner than by itself). */
  tapCan(x: number, y: number): boolean {
    const c = this.cans.find((c) => Math.hypot(c.x - x, c.y - y) < 30);
    if (!c) return false;
    this.pickUp(c);
    return true;
  }
  private pickUp(c: Can) {
    this.cans = this.cans.filter((o) => o !== c);
    const n = this.level.shop ? SHOP.can : 15;
    this.fuel += n;
    this.fx.push({ k: "text", x: c.x, y: c.y - 10, text: `+${n} ⛽`, c: "#facc15", until: this.t + 0.9, from: this.t });
    this.sound("coin");
  }

  /** Past the endless road's last wave: the bombers. Every ride, field and bench, blown up (each its rank in kills), and the run over. */
  private bomb() {
    const t = this.t;
    this.raid = t;
    this.nextAt = null;
    this.fx.push({ k: "raid", from: t, until: t + RAID.fly });
    this.say("✈️ Phi đội máy bay ném bom kéo tới!");
    this.sound("boss");
    this.pending.push({
      at: t + RAID.drop,
      run: () => {
        const now = this.t;
        let bonus = 0;
        for (let i = 0; i < this.size; i++) {
          const b = this.at(i);
          if (!b) continue;
          bonus += rankOf(b) * (b.shop ? SHOP_POINTS_RIDE : 1);
          this.put(i, null);
          const sl = this.map.slots[i];
          if (sl) this.fx.push({ k: "text", x: sl.x, y: sl.y, text: "💥", c: "#f97316", until: now + 1.2, from: now });
        }
        this.raidBonus = bonus;
        this.score += bonus;
        // (the tent never let a foe in: its shield still whole, a prize)
        if (this.level.endless && !this.mowerUsed) {
          this.shieldBonus = SHIELD_BONUS;
          this.score += SHIELD_BONUS;
          this.say(`🛡️ Khiên lều còn nguyên: +${SHIELD_BONUS.toLocaleString("vi-VN")} điểm!`);
        }
        this.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 520, c: "#f97316", until: now + 0.8, from: now });
        this.sound("boss");
      },
    });
    this.pending.push({
      at: t + RAID.end,
      run: () => {
        this.status = "win";
        this.events.push({ type: "end", win: true });
      },
    });
  }

  /** The run ended by the player (the endless road: to keep what it has made). */
  stop() {
    if (this.status === "play") this.status = "lose";
  }

  /** Cut the rest short: the next wave now. */
  callNow() {
    if (this.nextAt !== null && !this.foes.length && !this.queue.length) this.nextAt = this.t;
  }

  /** Run the red light (or stop running it). */
  /** What the level's kills and waves give. */
  private gain(n: number) {
    return Math.round(n * (this.level.fuel ?? 1));
  }

  /** How many waves (the endless road: no end). */
  get waves() {
    return this.level.endless ? (RAID_ON ? ENDLESS_END : Infinity) : wavesOf(this.level);
  }

  private startWave() {
    this.wave++;
    for (const b of [...this.bikes, ...this.bench]) if (b) b.dealt = 0;
    const w = this.wave;
    for (const s of waveOf(this.level, w)) this.queue.push({ ...s, at: this.t + s.at, w });
    this.queue.sort((a, b) => a.at - b.at);
    this.left[w] = this.total[w] = this.queue.filter((q) => q.w === w).length;
    this.leaked[w] = false;
    this.nextAt = null;
    // Địa hình: the wave's mud pools, somewhere along the road
    const os = this.cl("offroad");
    this.pools = Array.from({ length: os ? CLAN_TUNE.mud.n[os - 1] : 0 }, () => {
      const d = this.map.len * (0.15 + 0.7 * this.rng());
      const [x, y] = posAt(this.map, d);
      return { d, x, y };
    });
    this.events.push({ type: "wave", w });
    const boss = bossOn(this.level, w);
    this.sound(boss ? "boss" : "wave");
    if (boss) this.say(`⚠️ Trùm xuất hiện: ${FOES[boss].icon} ${FOES[boss].name}!`);
  }

  private spawn(kind: FoeKind, w: number, d = 0, hpGiven?: number, mini = false) {
    const f = FOES[kind];
    // tougher every level, and every wave
    // (a level's toughness grows over its waves: every level's first waves are as easy, for everyone starts with nothing)
    const tough = 1 + (this.level.hp - 1) * ((w - 1) / (WAVES - 1));
    const hp =
      hpGiven ??
      (this.level.endless
        ? f.hp *
          (f.boss
            ? (TUNE.boss * 1.5 * (kind === "kimanh" ? SHOP_TUNE.ka : 1) * (kind === "khunglong" && w === 30 ? DINO_30 : 1) * growTo(w)) /
              growTo(10)
            : growTo(w))
        : this.level.shop
          ? // the story's levels, the shop's way: tougher a wave (STORY.grow), and a level (STORY.per) growing in over its waves
            // (every level's first wave as easy: each starts with nothing); the boss, at the end
            f.hp *
            STORY.base *
            STORY.hp[this.level.n - 1] ** ((w - 1) / Math.max(1, wavesOf(this.level) - 1)) *
            (f.boss && !mini
              ? STORY.boss * (kind === "kimanh" ? STORY.ka : 1) * (STORY_BOSS_HP[kind] ?? 1) * STORY.grow ** (w - 10)
              : STORY.grow ** (w - 1))
          : f.hp * (f.boss ? this.level.hp * TUNE.boss : tough * TUNE.grow ** (w - 1)));
    const [x, y] = posAt(this.map, d);
    if (kind === "den") {
      this.light = "green";
      this.lightT = 0;
    }
    this.foes.push({
      id: ++this.seq,
      kind,
      w,
      hp,
      max: hp,
      d,
      x,
      y,
      stun: 0,
      slow: 0,
      slowF: 0,
      mark: 0,
      hit: -1,
      hop: 0,
      nap: 0,
      sleep: 0,
      armourOff: 0,
      mini,
      phase: kind === "kimanh" ? 1 : undefined,
      kaT: 0,
      punchT: 0,
    });
  }

  private done(f: Foe) {
    f.dead = true;
    const w = f.w;
    if (f.kind === "den" && !this.foes.some((o) => o !== f && !o.dead && o.kind === "den")) {
      this.light = null;
    }
    this.left[w]--;
    if (this.left[w] === 0) {
      // the wave dealt with: its bonus, the wheelchairs' care, and Death's ghosts back to life
      // (the shop road: and interest, on the fuel kept)
      const interest = this.level.shop ? Math.min(SHOP.interestMax, Math.floor(this.fuel / SHOP.interestPer)) : 0;
      // (the shop road's Goldwings on the field: GOLD_FUEL each, GOLD_MAX at most)
      const gold = this.level.shop ? Math.min(GOLD_MAX, this.bikes.filter((b) => b?.shop && b.lvl === LV.goldwing).length * GOLD_FUEL) : 0;
      // (Honda: a share of the fuel kept more)
      const hs = this.cl("honda");
      const honda = hs ? Math.min(CLAN_TUNE.honda.cap[hs - 1], Math.floor(this.fuel * CLAN_TUNE.honda.pct[hs - 1])) : 0;
      const bonus = (this.level.shop ? shopIncome(w) : this.gain(20 + 2 * w) + (this.leaked[w] ? 0 : 10)) + interest + gold + honda;
      // (the shop road: its next level a little nearer by itself, and a new shop on the house, unless it's kept)
      if (this.level.shop && this.raid === null) this.upDrift();
      if (this.level.shop && !this.shopLocked && this.raid === null) this.refill();
      // the endless road past SYSTEM_WAVE: the system switches on (its wheel, once a run)
      // the endless road's first boss beaten: "Cơ duyên phượt thủ" (its wheel, once a run)
      if (this.level.endless && w >= LUCK_WAVE && !this.luckDone && !this.luckDue) {
        this.luckDue = true;
        this.events.push({ type: "luck" });
        this.sound("boss");
      }
      if (this.level.endless && w >= SYSTEM_WAVE && !this.sysDone && !this.sysDue) {
        this.sysDue = true;
        this.events.push({ type: "system" });
        this.sound("boss");
      }
      for (const b of [...this.bikes, ...this.bench]) if (b) b.ghost = b.doom = undefined;
      this.fuel += bonus;
      const heal = Math.min(3, this.bikes.filter((b) => b?.lvl === 1).length, this.maxHp - this.hp);
      if (heal > 0) this.hp += heal;
      const [tx, ty] = this.map.tent;
      this.fx.push({
        k: "text",
        x: tx + 10,
        y: ty - 26,
        text: `+${bonus} ⛽${interest ? ` (lãi ${interest})` : ""}${honda ? ` (Honda ${honda})` : ""}${heal > 0 ? ` +${heal}❤️` : ""}`,
        c: "#facc15",
        until: this.t + 1.4,
        from: this.t,
      });
    }
  }

  private kill(f: Foe, mud: boolean) {
    if (f.dead) return;
    this.kills++;
    // the shop road: a GROW_TIER ride now and then grows GROW harm for its kill, the MT-09 MT09_GROW
    const by = this.by;
    if (by?.shop && by.lvl === LV.mt09) {
      // (the MT-09s' harm grows in one store, all of theirs: see mtBonus)
      // (Yamaha's top step: on its back wheel, twice)
      this.mtBonus += MT09_GROW * ((by.boost ?? 0) > this.t && this.cl("yamaha") >= 3 ? 2 : 1);
      this.mtSync();
    } else if (by?.shop) {
      const grow = SHOP_TIER[by.lvl - 1] === GROW_TIER ? (this.rng() < GROW_CHANCE ? GROW : 0) : 0;
      if (grow) by.bonus = Math.min(bonusCap(by, !this.level.endless), (by.bonus ?? 0) + grow);
    }
    this.score += this.level.shop ? (f.mini ? SHOP_POINTS_MINI : SHOP_POINTS[f.kind]) : FOES[f.kind].boss && !f.mini ? 10 : 1;
    if (this.level.endless) this.nakedKill();
    if (this.level.shop) {
      if (FOES[f.kind].boss && !f.mini) this.fuel += SHOP.boss;
    } else this.fuel += this.gain(FOES[f.kind].reward);
    if (FOES[f.kind].boss && !f.mini) this.say(`🎉 Hạ gục ${FOES[f.kind].name}!`);
    else if (this.rng() < (mud ? 0.08 : 0.04)) this.cans.push({ id: ++this.seq, x: f.x, y: f.y, until: this.t + 4 });
    this.done(f);
  }

  /** A Sport crit's splash landing (no crits of its own). */
  private splashing = false;
  /** The ride whose shot is landing now (its harm counted, its kills its own), or null. */
  private by: Bike | null = null;
  /** The shop road's GSs' lamps on the field now (see LAMP). */
  private lamps: { s: Slot; b: Bike }[] = [];
  /** `raw`: the 2 cẳng's top powers (a sniper's shot, the bomb): no sleep, armour, mark or Kim Anh's limit. */
  private hurt(f: Foe, dmg: number, mud = false, raw = false) {
    if (f.dead || (f.safe ?? 0) > this.t) return;
    if (raw) {
      if (this.by) this.by.dealt = (this.by.dealt ?? 0) + Math.max(0, Math.min(f.hp, dmg));
      f.hp -= dmg;
      f.hit = this.t;
      if (f.hp <= 1e-9) this.kill(f, mud);
      else if (f.kind === "chet" && !f.mini && !f.split && f.hp <= f.max / 2) {
        f.split = true;
        for (let k = 0; k < 3; k++) this.spawn("ma", f.w, Math.max(0, f.d - 20 - k * 22), f.max * 0.12);
        this.left[f.w] += 3;
        this.total[f.w] = (this.total[f.w] ?? 0) + 3;
        this.say("👻 Thần Chết tách ra 3 hồn ma!");
      }
      return;
    }
    if (f.sleep > this.t) {
      if (this.rng() < 0.15) this.fx.push({ k: "text", x: f.x, y: f.y - 24, text: "Zzz", c: "#e0e7ff", until: this.t + 0.6, from: this.t });
      return;
    }
    // Rebel 300: through the armour, twice as hard on the big ones
    const pierce = this.by?.lvl === 7 && this.by.shop && isBig(f);
    const marked = f.mark > this.t;
    // (in a GS's lamp: the nearest one's; several don't add up)
    const lamp = this.lamps.reduce<{ s: Slot; b: Bike } | null>((a, l) => {
      const dd = Math.hypot(f.x - l.s.x, f.y - l.s.y);
      return dd <= FAR && (!a || dd < Math.hypot(f.x - a.s.x, f.y - a.s.y)) ? l : a;
    }, null);
    let d = dmg * (pierce ? PIERCE : 1) * (marked ? MARK.mul : 1) * (lamp ? LAMP : 1);
    if (f.kind === "xeben" && f.armourOff <= this.t && !pierce) d = Math.max(0, d - ARMOUR);
    // tộc hệ: Touring on the bosses, Sport's crits
    const by = this.by;
    let crit = false;
    if (this.level.endless && by?.shop) {
      const tr = this.cl("touring");
      if (FOES[f.kind].boss && !f.mini && tr >= 2) {
        const k = CLAN_TUNE.tour;
        if (this.of("touring", by)) d *= k.boss;
        if (tr >= 3) d *= k.allBoss * (f.stun > this.t ? k.dazed : 1);
      }
      const sp = this.cl("sport");
      if (sp && !this.splashing && this.of("sport", by) && this.rng() < CLAN_TUNE.sport.p[sp - 1]) {
        d *= CLAN_TUNE.sport.k;
        crit = sp >= 3;
        if (this.rng() < 0.25)
          this.fx.push({ k: "text", x: f.x, y: f.y - 20, text: "⚡", c: "#fde047", until: this.t + 0.5, from: this.t });
      }
    }
    // Kim Anh can't be taken down in a blink: at most a little of her health a second
    if (f.kind === "kimanh" && !f.mini) {
      d = Math.min(d, f.budget ?? 0);
      f.budget = (f.budget ?? 0) - d;
    }
    // (the harm counted to the shooter; a mark's extra to the MT-15 that made it)
    let real = Math.max(0, Math.min(f.hp, d));
    const gs = lamp && lamp.b !== this.by ? lamp.b : null;
    if (gs) {
      gs.dealt = (gs.dealt ?? 0) + real * (1 - 1 / LAMP);
      real /= LAMP;
    }
    const mk = marked && f.markBy && f.markBy !== this.by ? f.markBy : null;
    if (mk) mk.dealt = (mk.dealt ?? 0) + real * (1 - 1 / MARK.mul);
    if (this.by) this.by.dealt = (this.by.dealt ?? 0) + (mk ? real / MARK.mul : real);
    f.hp -= d;
    f.hit = this.t;
    // (Sport's top step: a crit splashes on the foes near)
    if (crit) {
      this.splashing = true;
      for (const o of this.foes)
        if (o !== f && !o.dead && Math.hypot(o.x - f.x, o.y - f.y) <= CLAN_TUNE.sport.r) this.hurt(o, d * CLAN_TUNE.sport.splash);
      this.splashing = false;
    }
    if (f.hp <= 0) this.kill(f, mud);
    // Death, at half health: three ghosts out of the cloak
    else if (f.kind === "chet" && !f.mini && !f.split && f.hp <= f.max / 2) {
      f.split = true;
      for (let k = 0; k < 3; k++) this.spawn("ma", f.w, Math.max(0, f.d - 20 - k * 22), f.max * 0.12);
      this.left[f.w] += 3;
      this.total[f.w] = (this.total[f.w] ?? 0) + 3;
      this.say("👻 Thần Chết tách ra 3 hồn ma!");
    }
  }

  step(dt: number) {
    if (this.status !== "play") return;
    this.t += dt;
    // (an MT-09 just bought or merged: the store's harm, as the others')
    if (this.mtBonus) this.mtSync();
    // the shots that land now
    if (this.pending.length) {
      const due = this.pending.filter((p) => p.at <= this.t);
      if (due.length) {
        this.pending = this.pending.filter((p) => p.at > this.t);
        for (const p of due) p.run();
        this.foes = this.foes.filter((f) => !f.dead);
      }
    }
    const t = this.t;

    // an Exciter ★3's 2 cẳng waiting for a spot
    if (this.gifts.length) this.giveGifts();
    // the waves
    if (this.nextAt !== null && t >= this.nextAt && this.wave < this.waves) this.startWave();
    while (this.queue.length && this.queue[0].at <= t) {
      const q = this.queue.shift()!;
      this.spawn(q.kind, q.w);
      this.foes[this.foes.length - 1].safe = t + SPAWN_SAFE;
    }

    // the red light turns
    if (this.light) {
      this.lightT += dt;
      const { green, yellow, red } = LIGHT;
      const at = this.lightT % (green + yellow + red);
      const was = this.light;
      this.light = at < green ? "green" : at < green + yellow ? "yellow" : "red";
      if (was !== this.light) {
        this.sound("light");
        if (this.light === "red") this.say("🔴 Đèn đỏ! Xe dừng bắn");
        if (this.light === "green") this.say("🟢 Đèn xanh: bắn gấp đôi!");
      }
    }
    // Death marks a ride; one still marked when the time's up turns ghost
    const death = this.foes.find((f) => f.kind === "chet" && !f.dead);
    if (death && this.level.shop) {
      // the shop road: it holds one ride at a time, any, DEATH_HOLD s, then the next (not the same one)
      this.doomT += dt;
      if (this.doomT >= DEATH_HOLD) {
        const ok = this.bikes.flatMap((b, i) => (b && !b.doom && i !== this.held ? [i] : []));
        if (ok.length) {
          this.doomT = 0;
          this.held = ok[Math.floor(this.rng() * ok.length)];
          const b = this.bikes[this.held]!;
          b.doom = b.dazed = t + DEATH_HOLD;
          if (!death.marked) this.say("💀 Thần Chết khoá xe: mỗi xe đứng im 2 giây!");
          death.marked = true;
          this.sound("doom");
        }
      }
    } else if (death) {
      this.doomT += dt;
      if (this.doomT >= DOOM_EVERY) {
        const ok = this.bikes.flatMap((b, i) => (b && b.lvl <= DOOM_MAX && !b.doom && !b.ghost ? [i] : []));
        if (ok.length) {
          this.doomT = 0;
          const b = this.bikes[ok[Math.floor(this.rng() * ok.length)]]!;
          b.doom = t + DOOM;
          death.marked = true;
          this.say(`💀 ${RIDES[b.lvl - 1].name} bị đánh dấu: ghép hoặc bán trong ${DOOM} giây!`);
          this.sound("doom");
        }
      }
    }
    for (const b of [...this.bikes, ...this.bench])
      // (one marked turns ghost on the bench too)
      if (b?.doom && b.doom <= t && !b.ghost) {
        if (this.level.shop) {
          b.doom = undefined; // (the shop road: let go, no ghost)
          continue;
        }
        b.ghost = t;
        this.say(`👻 ${RIDES[b.lvl - 1].name} hoá ma, đứng im tới hết đợt`);
      }

    // tộc hệ: the clans on the field; Kawasaki's rage, Touring's horn
    this.clans();
    if (this.level.endless) {
      this.nearP = this.foes.reduce((m, f) => (f.dead ? m : Math.max(m, f.d / this.map.len)), 0);
      const k = CLAN_TUNE.kawa;
      if (this.cl("kawasaki") && this.nearP >= k.rageAt && t >= this.rageReady) {
        this.rageT = t + k.rageS;
        this.rageReady = t + k.rageEvery;
        this.say("🟢 Kawasaki nổi điên: cả đội bắn nhanh hơn!");
      }
      const ts = this.cl("touring");
      const bosses = ts >= 2 ? this.foes.filter((f) => !f.dead && FOES[f.kind].boss && !f.mini) : [];
      if (!bosses.length) this.hornT = CLAN_TUNE.tour.every - CLAN_TUNE.tour.first;
      else if ((this.hornT += dt) >= CLAN_TUNE.tour.every) {
        this.hornT = 0;
        for (const f of bosses) {
          f.stun = Math.max(f.stun, t + CLAN_TUNE.tour.stun[ts - 2]);
          this.fx.push({ k: "text", x: f.x, y: f.y - 40, text: "📯 Bíp bíp!", c: "#fde68a", until: t + 0.9, from: t });
        }
        this.sound("stun");
      }
    }

    // Kim Anh: helpers, then sulking (hiding, punching), then riding (fast, and milk tea)
    for (const f of this.foes) {
      if (f.kind !== "kimanh" || f.mini) continue;
      const share = f.hp / f.max;
      const phase = share > 0.7 ? 1 : share > 0.3 ? 2 : 3;
      if (phase !== f.phase) {
        f.phase = phase;
        f.kaT = f.punchT = 0;
        f.sleep = t + KA.sulk; // (a moment of sulking: she stands still, and takes nothing)
        this.say(phase === 2 ? "😤 Kim Anh dỗi rồi: seen không rep!" : "🛵 Kim Anh lên xe!");
        this.sound("boss");
      }
      // (the endless road's road is longer, and she rides it: at least 40 s of the clock there, or she'd never fall)
      const per = this.level.endless ? KA.perSecondEndless : this.level.shop ? KA.perSecondStory : KA.perSecond;
      f.budget = Math.min(f.max * per, (f.budget ?? 0) + f.max * per * dt);
      if (f.stun > t) continue;
      f.kaT = (f.kaT ?? 0) + dt;
      if (phase === 1 && f.kaT >= KA.summonEvery) {
        f.kaT = 0;
        const kind = (["cat", "den", "chet"] as FoeKind[])[Math.floor(this.rng() * 3)];
        this.spawn(kind, f.w, Math.max(0, f.d - 30), f.max * (this.level.shop ? 0.02 : 0.06), true); // (the shop's way: she's huge there)
        this.left[f.w]++;
        this.total[f.w] = (this.total[f.w] ?? 0) + 1;
        this.say(`${FOES[kind].icon} Kim Anh gọi ${FOES[kind].name} tới!`);
      }
      if (phase === 2) {
        if (f.kaT >= KA.hideEvery) {
          f.kaT = 0;
          f.hide = t + KA.hide;
        }
        f.punchT = (f.punchT ?? 0) + dt;
        if (f.punchT >= KA.punchEvery) {
          // a punch: the nearest ride, if close
          const slots = this.map.slots;
          const i = this.bikes
            .map((b, i) => (b ? i : -1))
            .filter((i) => i >= 0)
            .sort((a, b) => Math.hypot(slots[a].x - f.x, slots[a].y - f.y) - Math.hypot(slots[b].x - f.x, slots[b].y - f.y))[0];
          if (i !== undefined && Math.hypot(slots[i].x - f.x, slots[i].y - f.y) <= KA.punchR) {
            f.punchT = 0;
            this.bikes[i]!.dazed = t + KA.daze;
            this.fx.push({ k: "text", x: slots[i].x, y: slots[i].y - 20, text: "👊 Bốp!", c: "#fca5a5", until: t + 0.8, from: t });
            this.sound("stun");
          }
        }
      }
      // riding: milk tea when nobody's shooting her
      if (phase === 3 && t - f.hit > KA.teaAfter && f.hp < f.max * 0.3) {
        f.hp = Math.min(f.max * 0.3, f.hp + f.max * KA.tea * dt);
        if (f.kaT > 1.5) {
          f.kaT = 0;
          this.fx.push({ k: "text", x: f.x + 14, y: f.y - 40, text: "🧋 +máu", c: "#fde68a", until: t + 0.9, from: t });
        }
      }
    }

    // the foes walk
    const len = this.map.len;
    const napping = this.foes.filter((f) => f.sleep > t);
    const winds = this.foes.filter((f) => f.kind === "gio");
    for (const f of this.foes) {
      const spec = FOES[f.kind];
      // the cow: a charge up the road every 6 s
      if (f.kind === "bo" && !f.mini && f.stun <= t) {
        f.hop += dt;
        if (f.hop >= 6) {
          f.hop = 0;
          f.d += 60;
          this.fx.push({ k: "text", x: f.x, y: f.y - 30, text: "Ùm bò!", c: "#fde68a", until: t + 0.8, from: t });
        }
      }
      // Speed Triple's sickness: a share of its full health a second, the harm its ride's
      if ((f.sick ?? 0) > t && !f.dead) {
        const was = this.by;
        this.by = f.sickBy ?? null;
        this.hurt(f, f.max * (spec.boss && !f.mini ? SICK.boss : SICK.pct) * dt);
        this.by = was;
      }
      // the phone: notifications sent out, rides hooked on it, and once, low, it charges
      if (f.kind === "phone" && !f.mini && f.stun <= t) {
        f.hop += dt;
        f.nap += dt;
        if (f.hop >= PHONE.noti) {
          f.hop = 0;
          for (let k = 0; k < PHONE.notis; k++) this.spawn("noti", f.w, Math.max(0, f.d - 12 - k * 16), f.max * PHONE.notiHp);
          this.left[f.w] += PHONE.notis;
          this.total[f.w] = (this.total[f.w] ?? 0) + PHONE.notis;
          this.fx.push({ k: "text", x: f.x, y: f.y - 36, text: "🔔 Ting ting!", c: "#fde68a", until: t + 0.9, from: t });
        }
        if (f.nap >= PHONE.scroll) {
          f.nap = 0;
          const on = this.bikes.flatMap((b, j) => (b && !b.ghost ? [j] : []));
          for (let k = 0; k < PHONE.hooked && on.length; k++) {
            const j = on.splice(Math.floor(this.rng() * on.length), 1)[0];
            this.bikes[j]!.dazed = Math.max(this.bikes[j]!.dazed ?? 0, t + PHONE.hookS);
            const sl = this.map.slots[j];
            this.fx.push({ k: "text", x: sl.x, y: sl.y - 24, text: "📱 lướt mạng…", c: "#93c5fd", until: t + PHONE.hookS, from: t });
          }
          this.say("📱 Điện thoại rung: 2 xe mải lướt mạng, quên bắn!");
          this.sound("doom");
        }
        if (!f.split && f.hp <= f.max * PHONE.low) {
          f.split = true;
          f.safe = t + PHONE.chargeS;
          f.charge = t + PHONE.chargeS;
          f.hp = Math.min(f.max, f.hp + f.max * PHONE.heal);
          this.say("🔋 Điện thoại cắm sạc: không bắn được 3 giây, hồi 10% pin!");
          this.sound("boss");
        }
      }
      // the dinosaur: a roar every 8 s, the rides near it (150) shooting at half speed for 3 s
      if (f.kind === "khunglong" && !f.mini && f.stun <= t) {
        f.nap += dt;
        if (f.nap >= 8) {
          f.nap = 0;
          this.bikes.forEach((b, j) => {
            const sl = this.map.slots[j];
            if (b && Math.hypot(sl.x - f.x, sl.y - f.y) < 150) b.slowed = t + 3;
          });
          this.fx.push({ k: "ring", x: f.x, y: f.y, r: 150, c: "#84cc16", until: t + 0.6, from: t });
          this.fx.push({ k: "text", x: f.x, y: f.y - 34, text: "GRÀOOO!", c: "#bef264", until: t + 0.9, from: t });
          this.sound("boss");
        }
      }
      if (f.kind === "cat" && f.stun <= t) {
        if (f.sleep <= t) {
          f.hop += dt;
          f.nap += dt;
          if (f.hop >= CAT_HOP) {
            f.hop = 0;
            f.d += CAT_HOP_D;
            this.fx.push({ k: "text", x: f.x, y: f.y - 30, text: "Meo!", c: "#fde68a", until: t + 0.7, from: t });
          }
          if (f.nap >= CAT_SLEEP_EVERY) {
            f.nap = 0;
            f.sleep = t + CAT_SLEEP;
          }
        }
      }
      const windy = f.kind !== "gio" && !spec.boss && winds.some((g) => Math.hypot(g.x - f.x, g.y - f.y) < WIND_R);
      const fast = f.kind === "kimanh" && f.phase === 3 ? KA.rideSpeed : 1;
      // Địa hình's mud: slower in it; its top step, a trip now and then as it wades in (not a boss)
      const pool = this.pools.length ? this.pools.findIndex((p) => Math.abs(p.d - f.d) < CLAN_TUNE.mud.r) : -1;
      if (pool >= 0 && f.pool !== pool) {
        f.pool = pool;
        if (this.cl("offroad") >= 2 && !spec.boss && this.rng() < CLAN_TUNE.mud.trip) {
          f.stun = Math.max(f.stun, t + CLAN_TUNE.mud.tripS);
          this.fx.push({ k: "text", x: f.x, y: f.y - 22, text: "🤸", c: "#fde68a", until: t + 0.7, from: t });
        }
      }
      const muddy = pool >= 0 ? 1 - CLAN_TUNE.mud.slow : 1;
      if (f.stun <= t && f.sleep <= t) f.d += spec.speed * (f.slow > t ? 1 - f.slowF : 1) * (windy ? 1.4 : 1) * fast * muddy * dt;
      // a sleeping cat blocks the road: the ones behind pile up
      for (const n of napping) if (n !== f && f.d < n.d && f.d > n.d - 40) f.d = Math.min(f.d, n.d - 16);
      [f.x, f.y] = posAt(this.map, f.d);
      if (f.d >= len && this.level.endless && !this.mowerUsed) {
        // the shop road's first foe at the tent: a tractor out of it, down the whole road (and this foe the first it gets)
        this.mowerUsed = true;
        this.mower = len;
        this.kill(f, false);
        this.say("🚜 Máy cày lao ra cứu lều!");
        this.sound("boom");
        continue;
      }
      // Chí tôn: the wave's first foe at the tent kicked back to the middle of the road (not a boss)
      if (f.d >= len && this.level.endless && this.cl("chiton") && this.kickW !== this.wave && !(spec.boss && !f.mini)) {
        this.kickW = this.wave;
        f.d = len / 2;
        [f.x, f.y] = posAt(this.map, f.d);
        this.fx.push({ k: "text", x: f.x, y: f.y - 26, text: "🦶 Đá!", c: "#fde047", until: t + 0.9, from: t });
        this.say("👣 2 cẳng đá quái về giữa đèo!");
        this.sound("boom");
        continue;
      }
      // Thô sơ: once a run, the tent saved, the foe back and every foe dazed
      if (f.d >= len && this.level.endless && this.cl("thoso") >= 2 && !this.saved) {
        this.saved = true;
        f.d = len * 0.4;
        [f.x, f.y] = posAt(this.map, f.d);
        for (const o of this.foes) o.stun = Math.max(o.stun, t + CLAN_TUNE.tho.stun);
        this.say("🛞 Xe thô sơ chặn cửa lều: cả bãi choáng!");
        this.sound("stun");
        continue;
      }
      if (f.d >= len) {
        this.hp -= f.mini ? 3 : spec.leak;
        this.leaked[f.w] = true;
        this.sound("leak");
        this.done(f);
        if (this.hp <= 0) {
          this.hp = 0;
          this.status = "lose";
          this.events.push({ type: "end", win: false });
          return;
        }
      }
    }
    this.foes = this.foes.filter((f) => !f.dead);
    // the tractor out of the tent, back down the road: every foe it reaches (or has passed) gone
    if (this.mower !== null) {
      this.mower -= MOWER * dt;
      for (const f of this.foes) if (!f.dead && f.d >= this.mower - 10) this.kill(f, false);
      this.foes = this.foes.filter((f) => !f.dead);
      if (this.mower <= 0) this.mower = null;
    }

    // the rides shoot
    const slots = this.map.slots;
    // fog is seen close to a ride, or in a GS's beam
    const lamps = this.bikes.flatMap((b, i) => (b?.lvl === 11 && !b.ghost ? [slots[i]] : []));
    this.lamps = this.bikes.flatMap((b, i) => (b?.lvl === 11 && b.shop && !b.ghost ? [{ s: slots[i], b }] : []));
    const near = (f: Foe, s: Slot, r: number) => (f.x - s.x) ** 2 + (f.y - s.y) ** 2 <= r * r;
    for (const f of this.foes)
      if (f.kind === "suong" && (lamps.some((s) => near(f, s, FAR)) || slots.some((s, i) => this.bikes[i] && near(f, s, SEEN_NEAR))))
        f.seenTill = t + SEEN_FOR;
    this.seenFog = new Set(this.foes.filter((f) => f.kind === "suong" && (f.seenTill ?? 0) > t));
    for (const f of this.foes) if ((f.hide ?? 0) > t && lamps.some((s) => near(f, s, FAR))) this.seenFog.add(f);
    const seen = (f: Foe) => (f.kind !== "suong" && (f.hide ?? 0) <= t) || this.seenFog.has(f);
    const inRange = (s: Slot, r: number) => this.foes.filter((f) => !f.dead && (f.safe ?? 0) <= t && seen(f) && near(f, s, r));
    const red = this.light === "red";
    // the foe the most rides aim at (its health shown above its bar)
    const aimed = new Map<Foe, number>();
    this.bikes.forEach((b, i) => {
      if (!b) return;
      const ride = rideInfo(b.lvl);
      const s = slots[i];
      // (its shots' harm and kills are its own: the damage board, the harm a kill grows)
      const hit = (f: Foe, d: number, mud = false, raw = false) => {
        const was = this.by;
        this.by = b;
        this.hurt(f, d, mud, raw);
        this.by = was;
      };
      // the shop road's Z1000 with a ride on all four sides: the whole map, and harder
      const zFull = this.zFull(i);
      const range = zFull ? ALL : this.reachAt(i);
      b.lock = Math.max(0, b.lock - dt);
      b.sk += dt;
      // the foe it would shoot (R15: the toughest; the rest: the nearest the tent)
      // (the shop's Rebel 300: a big one, the nearest the tent; none: the fastest)
      const pace = (f: Foe) => FOES[f.kind].speed * (f.slow > t ? 1 - f.slowF : 1) * (f.stun > t ? 0 : 1);
      const pick = (fs: Foe[]) =>
        b.lvl === 5 || (b.lvl === LV.triple && b.shop)
          ? fs.reduce((a, f) => (f.hp > a.hp ? f : a))
          : b.lvl === LV.z300 && b.shop
            ? fs.reduce((a, f) => (pace(f) > pace(a) || (pace(f) === pace(a) && f.d > a.d) ? f : a))
            : b.lvl === 7 && b.shop
              ? fs.some(isBig)
                ? fs.filter(isBig).reduce((a, f) => (f.d > a.d ? f : a))
                : fs.reduce((a, f) => (pace(f) > pace(a) || (pace(f) === pace(a) && f.d > a.d) ? f : a))
              : fs.reduce((a, f) => (f.d > a.d ? f : a));
      // it turns to aim at that foe (and keeps its heading when there's none; a ghost doesn't move)
      if (!b.ghost) {
        const seen = inRange(s, range);
        // the tractor faces the foe its missile will go for (the nearest the tent; none: the middle of the map)
        if (isTractor(b)) {
          const tg = inRange(s, ALL).reduce<Foe | null>((a, f) => (!a || f.d > a.d ? f : a), null);
          b.aim = tg ? Math.atan2(tg.y - s.y, tg.x - s.x) : Math.atan2(H / 2 - s.y, W / 2 - s.x);
        } else if (seen.length) {
          const tg = pick(seen);
          b.aim = Math.atan2(tg.y - s.y, tg.x - s.x);
          aimed.set(tg, (aimed.get(tg) ?? 0) + 1);
        }
        // Yamaha: its rev bar fills as it shoots (and drains when there's nothing to shoot), then its back wheel
        const ys = this.cl("yamaha");
        if (ys && this.of("yamaha", b) && (b.boost ?? 0) <= t) {
          if (seen.length && (b.dazed ?? 0) <= t) {
            b.rev = (b.rev ?? 0) + dt;
            if (b.rev >= CLAN_TUNE.revFill[ys - 1]) {
              b.rev = 0;
              b.boost = t + CLAN_TUNE.boostS;
              this.fx.push({ k: "text", x: s.x, y: s.y - 22, text: "🔥 Bốc đầu!", c: "#60a5fa", until: t + 0.9, from: t });
            }
          } else b.rev = Math.max(0, (b.rev ?? 0) - dt / 2);
        }
        const face = b.face ?? UP;
        const d = turnTo(face, b.aim ?? UP);
        b.face = face + Math.sign(d) * Math.min(Math.abs(d), TURN * dt);
      }
      // (the MT-09 runs the red light: it shoots on)
      if (b.lock > 0 || b.ghost || (b.dazed ?? 0) > t || (red && !(b.shop && b.lvl === LV.mt09))) return;
      // the skills on a timer
      // (the shop road: Rebel 300 dazes no more, Harley 48 waits 7 s)
      if ((b.lvl === 7 && !b.shop && b.sk >= 6) || (b.lvl === 10 && b.sk >= (b.shop ? 7 : 5))) {
        const near = inRange(s, range);
        if (near.length) {
          b.sk = 0;
          for (const f of near) {
            f.stun = Math.max(f.stun, t + (b.lvl === 10 ? 1.5 : 1) * (1 + 0.3 * (b.shop ? (b.star ?? 0) : 0)));
            if (b.lvl === 10) f.armourOff = t + 4;
          }
          this.fx.push({ k: "ring", x: s.x, y: s.y, r: range, c: "#f472b6", until: t + 0.45, from: t });
          this.sound("stun");
        }
      }
      // the Monster 821's roar: every 8 s, all in range hurt twice as hard
      if (b.lvl === LV.monster && b.sk >= 8) {
        const near = inRange(s, range);
        if (near.length) {
          b.sk = 0;
          for (const f of near) hit(f, bikeDamage(b) * 2);
          this.fx.push({ k: "ring", x: s.x, y: s.y, r: Math.min(range, 300), c: "#ef4444", until: t + 0.45, from: t });
        }
      }
      const star = b.lvl === TOP ? (b.star ?? 0) : 0;
      if (b.lvl === TOP && !isTractor(b) && b.sk >= SWEEP_EVERY && this.foes.length) {
        b.sk = 0;
        for (const f of this.foes) {
          // pushed back once in PUSH_EVERY s at most: many 2 cẳng don't hold a foe back for good
          if (t - (f.pushed ?? -99) >= (b.shop ? PUSH_EVERY_SHOP : PUSH_EVERY)) {
            f.d = Math.max(0, f.d - 55 * (b.shop ? 1 + 0.3 * star : 1));
            f.pushed = t;
          } else f.stun = Math.max(f.stun, t + SWEEP_STUN); // (pushed lately: a short daze instead)
          // (on a timer, not by the shot: as strong as before; the shop road's, a share of the foe's health too)
          const sw = b.shop ? TOP_PCT.sweep[star] * (FOES[f.kind].boss && !f.mini ? 0.2 : 1) : 0;
          hit(f, Math.max(bikeDamage(b) * 2, f.max * sw));
        }
        this.fx.push({ k: "ring", x: s.x, y: s.y, r: 520, c: "#fafafa", until: t + 0.6, from: t });
      }
      // the top 2 cẳng: a bomb every TOP_EVERY s (or a sure shot every SNIPE_EVERY s), nothing else
      if (isTractor(b) || (!b.shop && star >= SNIPE_STAR)) {
        b.cd -= dt;
        if (b.cd > 0) return;
        if (isTractor(b) && b.shop) {
          // the shop road's tractor: a swarm of small missiles (VOLLEY in TOP_EVERY s, the old bomb's harm shared out), each at a
          // foe at random: all lose a share, the one it hits a tenth of its health (no big one clearing the field any more)
          if (!this.foes.length) return void (b.cd = 0);
          b.cd = MISSILE_EVERY;
          const all = inRange(s, ALL);
          const goal = all.length ? all[Math.floor(this.rng() * all.length)] : null;
          const [mx, my] = goal ? [goal.x, goal.y] : [W / 2, H / 2];
          const flight = MISSILE_FLIGHT * (0.8 + this.rng() * 0.6);
          this.fx.push({
            k: "missile",
            x1: s.x,
            y1: s.y,
            x2: mx,
            y2: my,
            until: t + flight,
            from: t,
            bend: this.rng() * 2 - 1,
            wob: this.rng() * 6,
            big: false,
          });
          this.pending.push({
            at: t + flight,
            run: () => {
              const now = this.t;
              const [ex, ey] = goal && !goal.dead ? [goal.x, goal.y] : [mx, my];
              // the one it hits: a tenth of its health (ten hits, sure dead; a boss, DIRECT_BOSS)
              if (goal && !goal.dead) hit(goal, goal.max * (FOES[goal.kind].boss && !goal.mini ? DIRECT_BOSS : DIRECT), false, true);
              for (const f of [...this.foes]) {
                if (f.dead) continue;
                const boss = FOES[f.kind].boss && !f.mini;
                // every one: its share of the old bomb
                hit(f, (f.max * (boss ? BOMB_BOSS : BOMB_CUT)) / VOLLEY, false, true);
                if (f.dead) this.loot(f);
              }
              this.fx.push({ k: "ring", x: ex, y: ey, r: 26, c: "#fb923c", until: now + 0.3, from: now });
              this.sound("shot");
            },
          });
          return;
        }
        if (isTractor(b)) {
          if (!this.foes.length) return void (b.cd = 0);
          b.cd = TOP_EVERY;
          // a missile at the foe nearest the tent (none: the middle of the map): the bomb goes off as it lands
          const goal = inRange(s, ALL).reduce<Foe | null>((a, f) => (!a || f.d > a.d ? f : a), null);
          const [mx, my] = goal ? [goal.x, goal.y] : [W / 2, H / 2];
          this.fx.push({ k: "missile", x1: s.x, y1: s.y, x2: mx, y2: my, until: t + MISSILE_FLIGHT, from: t });
          this.pending.push({
            at: t + MISSILE_FLIGHT,
            run: () => {
              const now = this.t;
              // the one it was aimed at: gone at once, unless a boss
              if (goal && !goal.dead && !(FOES[goal.kind].boss && !goal.mini)) hit(goal, goal.hp, false, true);
              let drops = 0;
              for (const f of [...this.foes]) {
                if (f.dead) continue;
                // BOMB_CUT of its health (a boss: BOMB_BOSS), or the rest of it when that's all that's left
                const cut = f.max * (FOES[f.kind].boss && !f.mini ? BOMB_BOSS : BOMB_CUT);
                hit(f, f.hp <= f.max * BOMB_CUT ? f.hp : cut, false, true);
                if (f.dead) {
                  this.loot(f);
                  if (this.dropTop(f, BOMB_DROP)) drops++;
                }
              }
              if (drops) {
                this.say(`🎁 Rơi ra ${drops} xe 2 cẳng!`);
                this.sound("up");
              }
              this.fx.push({ k: "ring", x: mx, y: my, r: 420, c: "#f97316", until: now + 0.7, from: now });
              this.fx.push({ k: "nuke", x: mx, y: my, until: now + 2.2, from: now });
              // …and it blows up every ride up to BLAST_MAX, on the field and the bench alike
              let blown = 0;
              for (let i = 0; i < this.size; i++) {
                const o = this.at(i);
                if (!o || o.lvl > BLAST_MAX || this.level.shop) continue;
                this.put(i, null);
                blown++;
                const sl = this.map.slots[i];
                if (sl) this.fx.push({ k: "text", x: sl.x, y: sl.y, text: "💥", c: "#f97316", until: now + 0.9, from: now });
              }
              if (blown) this.say("💥 Bom nổ tung các xe cấp thấp!");
              this.sound("boom");
            },
          });
          return;
        }
        const near = inRange(s, range);
        if (!near.length) return void (b.cd = 0);
        const target = pick(near);
        if (Math.abs(turnTo(b.face ?? UP, Math.atan2(target.y - s.y, target.x - s.x))) > FACING) return void (b.cd = 0);
        b.cd = SNIPE_EVERY;
        const x1 = s.x + Math.cos(b.face ?? UP) * 13;
        const y1 = s.y - 3 + Math.sin(b.face ?? UP) * 13;
        const land = Math.min(BOLT_MAX, Math.hypot(target.x - x1, target.y - y1) / BOLT_SPEED);
        this.fx.push({ k: "bolt", x1, y1, x2: target.x, y2: target.y, to: target, c: "#fde047", from: t, until: t + land, r: 5 });
        this.pending.push({
          at: t + land,
          run: () => {
            if (target.dead) return;
            // any foe at once; a boss, 1/SNIPE_BOSS of its health a shot
            const boss = FOES[target.kind].boss && !target.mini;
            hit(target, boss ? Math.min(target.hp, target.max / SNIPE_BOSS + 1e-6) : target.hp, false, true);
            if (target.dead) {
              this.loot(target);
              if (this.dropTop(target, SNIPE_DROP)) {
                this.say("🎁 Rơi ra 1 xe 2 cẳng!");
                this.sound("up");
              }
            }
          },
        });
        this.sound("shot");
        return;
      }
      // how fast: the TFX's bursts, a Z1000 next door
      b.cd -= dt * this.rateParts(i).total;
      if (b.cd > 0) return;
      const near = inRange(s, range);
      if (!near.length) {
        b.cd = 0;
        return;
      }
      const target = pick(near);
      // (it shoots once it's turned to face it)
      if (Math.abs(turnTo(b.face ?? UP, Math.atan2(target.y - s.y, target.x - s.x))) > FACING) {
        b.cd = 0;
        return;
      }
      b.cd += 1;
      const harm = this.harmAt(i);
      const dmg = (bikeDamage(b) + (zFull ? Z_FULL[b.star ?? 0] : 0) + this.feedOf(b)) * harm;
      const face = b.face ?? UP;
      const ox = s.x + Math.cos(face) * 13;
      const oy = s.y - 3 + Math.sin(face) * 13;
      /**
       * A shot: it flies (homing) from (x1, y1) to the foe, leaving `after` s from now, and does its harm as it lands.
       * Answers when it lands (s from now).
       */
      const shot = (f: Foe, onHit: () => void, x1 = ox, y1 = oy, after = 0) => {
        const land = after + Math.min(BOLT_MAX, Math.hypot(f.x - x1, f.y - y1) / BOLT_SPEED);
        this.fx.push({
          k: "bolt",
          x1,
          y1,
          x2: f.x,
          y2: f.y,
          to: f,
          c: ride.bg,
          from: t + after,
          until: t + land,
          // (an MT-09's shots 1 px wider (half a px more radius) for each 300 harm it has grown)
          r: b.shop
            ? 1.6 + SHOP_TIER[b.lvl - 1] * 0.55 + (b.lvl === LV.mt09 ? Math.floor((b.bonus ?? 0) / 300) * 0.5 : 0)
            : 1.8 + b.lvl * 0.22,
          // (the MT-09 shoots skulls)
          icon: b.lvl === LV.mt09 && b.shop ? "💀" : undefined,
        }); // (bigger shots, dearer rides
        // tộc hệ: Yamaha on its back wheel, a foe more (the nearest); Cào cào's shots hop on
        const boosted = (b.boost ?? 0) > t && this.cl("yamaha") > 0;
        const hops = this.cl("caocao") && this.of("caocao", b) ? ((b.star ?? 0) >= SHOP_STAR_MAX ? 2 : 1) : 0;
        const nearest = (from: Foe, r: number, not: Set<Foe>) =>
          this.foes
            .filter((o) => !not.has(o) && !o.dead && Math.hypot(o.x - from.x, o.y - from.y) < r)
            .sort((a, c) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(c.x - from.x, c.y - from.y))[0];
        const run =
          boosted || hops
            ? () => {
                onHit();
                if (boosted) {
                  const o = nearest(f, 45, new Set([f]));
                  if (o) hit(o, dmg);
                }
                const done = new Set([f]);
                let from = f;
                for (let k = 0; k < hops; k++) {
                  const o = nearest(from, CLAN_TUNE.cao.r, done);
                  if (!o) break;
                  hit(o, dmg * CLAN_TUNE.cao.k);
                  o.slowF = Math.max(o.slow > this.t ? o.slowF : 0, CLAN_TUNE.cao.slow);
                  o.slow = Math.max(o.slow, this.t + CLAN_TUNE.cao.slowS);
                  this.fx.push({
                    k: "bolt",
                    x1: from.x,
                    y1: from.y,
                    x2: o.x,
                    y2: o.y,
                    c: ride.bg,
                    from: this.t,
                    until: this.t + 0.12,
                    r: 2,
                  });
                  done.add(o);
                  from = o;
                }
              }
            : onHit;
        this.pending.push({ at: t + land, run });
        return land;
      };
      switch (b.lvl) {
        case 2:
          shot(target, () => {
            hit(target, dmg);
            if (this.rng() < 0.15) hit(target, dmg);
          });
          break;
        case 4:
          shot(target, () => {
            target.mark = this.t + MARK.s;
            target.markBy = b;
            hit(target, dmg);
          });
          break;
        case 6:
        case 8:
          shot(target, () => {
            // the mud lands where the foe is now: all round it slowed and hurt
            const now = this.t;
            // (the CL500's mud thicker: 40% slower; the shop's way, 30% like the XR190L's, and shorter)
            const slowF = b.lvl === 8 && !b.shop ? 0.4 : 0.3;
            for (const f of this.foes)
              if (!f.dead && Math.hypot(f.x - target.x, f.y - target.y) <= 55) {
                f.slowF = Math.max(f.slow > now ? f.slowF : 0, slowF);
                f.slow = now + (b.shop && b.lvl === 8 ? 1 : 2) + (b.shop ? (b.star ?? 0) * 0.5 : 0);
                hit(f, dmg, b.lvl === 8);
              }
            this.fx.push({ k: "ring", x: target.x, y: target.y, r: 55, c: "#92400e", until: now + 0.25, from: now });
          });
          break;
        case 11:
          // (the shop road: the GS slows what it hits, 15%)
          for (const f of near.sort((a, c) => c.d - a.d).slice(0, 3))
            shot(f, () => {
              hit(f, dmg + (b.shop ? f.max * BITE : 0));
              if (b.shop && !f.dead) {
                f.slowF = Math.max(f.slow > this.t ? f.slowF : 0, 0.15);
                f.slow = Math.max(f.slow, this.t + 1.5);
              }
            });
          break;
        case 5:
          // the R15 (the shop's way): a foe left under R15_EXEC of its health by its shot, finished (not a boss)
          shot(target, () => {
            hit(target, dmg);
            // (and R15_LUCK of its shots finish the foe outright: not a boss)
            if (
              b.shop &&
              !target.dead &&
              !(FOES[target.kind].boss && !target.mini) &&
              (target.hp < target.max * R15_EXEC || this.rng() < R15_LUCK)
            )
              hit(target, target.hp, false, true);
          });
          break;
        case LV.trident:
          for (const f of near.sort((a, c) => c.d - a.d).slice(0, 3)) shot(f, () => hit(f, dmg));
          break;
        case LV.xsr:
          // it goes through: one more, the nearest the target
          shot(target, () => {
            const by = this.foes
              .filter((f) => f !== target && !f.dead && Math.hypot(f.x - target.x, f.y - target.y) < 45)
              .sort((a, c) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(c.x - target.x, c.y - target.y))[0];
            hit(target, dmg);
            if (by) hit(by, dmg);
          });
          break;
        case LV.cb650r:
          shot(target, () => hit(target, target.hp < target.max * 0.3 ? dmg * 2 : dmg));
          break;
        case LV.wr155:
          // (fog it hits stays seen a moment, for every ride)
          shot(target, () => {
            hit(target, dmg);
            if (target.kind === "suong") target.seenTill = Math.max(target.seenTill ?? 0, this.t + 2);
          });
          break;
        case LV.z300:
          shot(target, () => hit(target, FAST.includes(target.kind) ? dmg * 2 : dmg));
          break;
        case LV.rc390: {
          b.shots = (b.shots ?? 0) + 1;
          const crit = b.shots % RC_EVERY === 0;
          shot(target, () => {
            hit(target, crit ? dmg * RC_CRIT : dmg);
            if (crit)
              this.fx.push({ k: "text", x: target.x, y: target.y - 22, text: "💥×3", c: "#fb923c", until: this.t + 0.6, from: this.t });
          });
          break;
        }
        case LV.ninja: {
          // the star out to the foe and back, each foe near its line hit both ways
          const [sx, sy] = [s.x, s.y];
          const along = (f: Foe, x2: number, y2: number) => {
            const L2 = (x2 - sx) ** 2 + (y2 - sy) ** 2 || 1;
            const k = Math.max(0, Math.min(1, ((f.x - sx) * (x2 - sx) + (f.y - sy) * (y2 - sy)) / L2));
            return Math.hypot(f.x - (sx + k * (x2 - sx)), f.y - (sy + k * (y2 - sy))) <= NINJA_WIDTH;
          };
          const sweep = (x2: number, y2: number) => {
            for (const f of this.foes)
              if (!f.dead && (f.safe ?? 0) <= this.t && seen(f) && (f === target || along(f, x2, y2)))
                hit(f, this.rng() < NINJA_CRIT.p ? dmg * NINJA_CRIT.k : dmg);
          };
          const land = shot(target, () => sweep(target.x, target.y));
          const [tx, ty] = [target.x, target.y];
          this.fx.push({ k: "bolt", x1: tx, y1: ty, x2: sx, y2: sy, c: ride.bg, from: t + land, until: t + land * 2, r: 3, icon: "✦" });
          this.pending.push({ at: t + land * 2, run: () => sweep(target.dead ? tx : target.x, target.dead ? ty : target.y) });
          break;
        }
        case LV.cb500x:
          // (harder the nearer the tent: ×1, up to ×2 over the road's last stretch)
          shot(target, () => {
            const p = target.d / this.map.len;
            hit(target, dmg * (1 + Math.max(0, Math.min(1, (p - CB500X_FROM) / (1 - CB500X_FROM)))));
          });
          break;
        case LV.triple:
          shot(target, () => {
            hit(target, dmg);
            if (!b.shop || target.dead) return;
            // the sickness: on the foe hit, and on the two nearest it (they pass it on no more)
            const t2 = this.t;
            target.sick = t2 + SICK.s;
            target.sickBy = b;
            const near2 = this.foes
              .filter((f) => f !== target && !f.dead && (f.sick ?? 0) <= t2)
              .sort((a, c) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(c.x - target.x, c.y - target.y))
              .slice(0, SICK.spread);
            for (const f of near2) {
              f.sick = t2 + SICK.s;
              f.sickBy = b;
            }
            this.fx.push({ k: "text", x: target.x, y: target.y - 24, text: "☣️", c: "#a3e635", until: t2 + 0.8, from: t2 });
          });
          break;
        case LV.duke:
          // every 6 s a burst of five
          if (b.sk >= 6) {
            b.sk = 0;
            for (let k = 0; k < 5; k++) shot(target, () => hit(target, dmg), ox, oy, k * 0.08);
          } else shot(target, () => hit(target, dmg));
          break;
        case LV.hayabusa:
          // what's left over when the foe falls goes on to the nearest
          shot(target, () => {
            const had = target.hp;
            // (the shop road: a share of the foe's health a shot instead)
            const pct = b.shop ? TOP_PCT.haya[b.star ?? 0] : 0;
            const d = pct ? target.max * pct * harm : dmg;
            hit(target, d);
            if (!target.dead || d <= had) return;
            const next = this.foes
              .filter((f) => !f.dead && Math.hypot(f.x - target.x, f.y - target.y) < 70)
              .sort((a, c) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(c.x - target.x, c.y - target.y))[0];
            if (next) hit(next, pct ? next.max * pct * harm : d - had);
          });
          break;
        case 12: {
          // it bounces on: each hop leaves as the last one lands
          let from = target;
          const hops = new Set<Foe>([target]);
          // (the shop road: a hop may daze the foe, `exStun.p` of the time, for `exStun.s` s)
          const zap = (f: Foe) => {
            hit(f, dmg);
            // now and then a crushing hop: 70% of its health (a boss: none, but a ★3's, `crushBoss` of its health)
            const boss = FOES[f.kind].boss && !f.mini;
            const cut = boss ? TOP_PCT.crushBoss[b.star ?? 0] : CRUSH;
            if (b.shop && !f.dead && cut > 0 && this.rng() < TOP_PCT.crush[b.star ?? 0]) {
              hit(f, f.max * cut, false, true);
              this.fx.push({
                k: "text",
                x: f.x,
                y: f.y - 22,
                text: `💥 -${Math.round(cut * 100)}%`,
                c: "#facc15",
                until: this.t + 0.8,
                from: this.t,
              });
            }
          };
          let after = shot(target, () => zap(target));
          for (let k = 0; k < 3; k++) {
            const next = this.foes
              .filter((f) => !hops.has(f) && !f.dead && Math.hypot(f.x - from.x, f.y - from.y) < 90)
              .sort((a, c) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(c.x - from.x, c.y - from.y))[0];
            if (!next) break;
            after = shot(next, () => zap(next), from.x, from.y, after);
            hops.add(next);
            from = next;
          }
          break;
        }
        default:
          shot(target, () => {
            const alive = !target.dead;
            // (the shop road's Harley 48: BITE of the foe's full health too, a boss's as well; the MT-09: its share, by the store)
            const boss = FOES[target.kind].boss && !target.mini;
            hit(
              target,
              dmg +
                (b.shop && b.lvl === LV.harley ? target.max * BITE : 0) +
                (b.shop && b.lvl === LV.mt09 ? target.max * mt09Pct(this.mtBonus) * (boss ? MT09_BOSS : 1) : 0),
            );
            // (the shop road's MT-09: a share of its shots, growing with its grown harm, finish the foe outright: not a boss)
            const exec = mt09Exec(b);
            if (exec && !target.dead && !(FOES[target.kind].boss && !target.mini) && this.rng() < exec) {
              hit(target, target.hp, false, true);
              this.fx.push({ k: "text", x: target.x, y: target.y - 18, text: "💀", c: "#67e8f9", until: this.t + 0.6, from: this.t });
            }
            // (the shop road's MT-09: each foe it finishes, 10–99 points more, at random)
            if (b.shop && this.level.endless && b.lvl === LV.mt09 && alive && target.dead) {
              const pts = 10 + Math.floor(this.rng() * 90);
              this.score += pts;
              this.fx.push({ k: "text", x: target.x, y: target.y - 30, text: `+${pts}`, c: "#67e8f9", until: this.t + 0.7, from: this.t });
            }
            if (b.lvl === TOP && alive && target.dead) {
              this.loot(target);
              // a 2 cẳng of 1–8 stars: now and then an Exciter left behind
              if ((b.star ?? 0) >= 1 && this.dropTop(target, EXCITER_DROP, TOP - 1)) {
                this.say("🎁 Rơi ra 1 xe Exciter!");
                this.sound("up");
              }
            }
          });
      }
    });
    this.foes = this.foes.filter((f) => !f.dead);
    let most = 0;
    this.focus = null;
    for (const [f, n] of aimed) if (n > most && !f.dead) [most, this.focus] = [n, f];

    // the litter
    // a can not picked up in time goes in the tank by itself
    for (const c of this.cans) if (c.until <= t) this.pickUp(c);
    this.fx = this.fx.filter((f) => f.until > t);

    // the next wave: once the road is clear, after a rest
    if (this.wave > 0 && this.wave < this.waves && !this.queue.length && !this.foes.length && this.nextAt === null) this.nextAt = t + BREAK;
    if (this.wave === this.waves && !this.queue.length && !this.foes.length) {
      if (this.level.endless) return void (this.raid === null && this.bomb());
      this.status = "win";
      this.events.push({ type: "end", win: true });
    }
  }
}
