// "Bá khí", the currency of Bốc Đầu: picked up on the road, spent in the shop.
// Shared by the game (client), the wallet's checks (server) and the guide.

export const COIN = 15; // one bá khí orb
export const DOG_SMALL = 7; // a small roadside dog caught on the Exciter…
export const DOG_BIG = 17; // … a big one (30% of them): ~150 bá khí a minute
// back on the road after a crash, 3 s untouchable: 150 bá khí the first time in a run, each next one 20% more
export const REVIVE_BASE = 150;
export const REVIVE_STEP = 1.2;
/** What the revive after `n` earlier ones (in the same run) costs: 150, 180, 216, 259, 311… */
/** The revive after `n` in the run (30% dearer under the devil's pact). */
export const reviveCost = (n: number, pact = false) => Math.round(REVIVE_BASE * REVIVE_STEP ** Math.max(0, n) * (pact ? PACT_REVIVE : 1));
// the devil's pact: no items on the road, but points x2 and bá khí x1.5; revives 30% dearer
export const PACT_POINTS = 2;
export const PACT_BK = 1.5;
export const PACT_REVIVE = 1.3;
export const REVIVE_SAFE = 3;
export const EXCITER_COST = 8386; // the Exciter, logged in only, for EXCITER_DAYS…
export const EXCITER_DAYS = 15; // … then it locks again (bought again for as long)
export const DIBO_COST = 1111; // 2 cẳng, once
export const GS_COST = 3836; // the R 1250 GS, once
/** The rides bought with bá khí: their price, whether it takes an account, and for how many days (none: for good). */
export const LOCKED: Record<"exciter" | "dibo" | "gs1250", { cost: number; login: boolean; days?: number }> = {
  exciter: { cost: EXCITER_COST, login: true, days: EXCITER_DAYS },
  dibo: { cost: DIBO_COST, login: false },
  gs1250: { cost: GS_COST, login: false },
};
export type LockedRide = keyof typeof LOCKED;
export const isLockedRide = (b: string): b is LockedRide => b in LOCKED;
// fuel: a full tank lasts FUEL_TANK points of road; a can fills it up, one every FUEL_GAP of a tank (enough to reach
// the next one, not two: miss one and it runs dry), and running dry ends the run unless the tank is bought full
export const FUEL_TANK = 560;
export const FUEL_GAP = 0.75;
export const FUEL_COST = 200;
export const DAILY_GIFT = 500; // điểm danh: once a day (Vietnam's calendar day)
export const FLIP_BK = 5; // each flip…
export const MICHELIN_FLIP_BK = 15;
export const MICHELIN_FLIP_POINTS = 20; // … on Michelin tyres
export const HELD_JUMP_BK = 1; // each jump held for height (not a tap)…
export const HELD_JUMP = 0.2; // … held at least this long (s) on the way up
export const PICKUP_TIME = 15; // s a magnet, a magnifier or a bamboo propeller lasts (another one starts it afresh)
export const SHORT_PICKUP_TIME = 8; // … a shield, the rain of bá khí and the x2
export const RAIN_BK = 5; // each bá khí an obstacle turns into, in the rain (5 of them)

// How often the road offers them, per obstacle: rare enough that the shop's prices mean something
// (bá khí above about every other obstacle, 2 side by side; each of the items about once a minute).
export const ORB_CHANCE = 0.528;
export const ORBS = 2; // bá khí comes in pairs
export const ITEM_CHANCE = 0.0198 * 1.1; // each item, good or bad
export const MAGNET_CHANCE = ITEM_CHANCE;
export const LENS_CHANCE = ITEM_CHANCE;
export const SHIELD_CHANCE = ITEM_CHANCE;
export const FLY_CHANCE = ITEM_CHANCE;
export const RAIN_CHANCE = ITEM_CHANCE;
export const DOUBLE_CHANCE = ITEM_CHANCE;
// the bad ones, among the good ones (from 700 points on, and never from Kim Anh): each lasts BAD_TIME s
export const BAD_TIME = 5;
export const BAD_FROM = 700; // points
export const DRUNK_LAG = 0.15; // 🍺 drunk: s each jump comes late (none on a Red Bull)
export const IC_MOTUL_TIME = 2; // 🔧 the IC broken: no skill, its cooldown stands still (2 s with Motul)
export const SOFT_JUMP = 0.8; // 🎈 a soft tyre: jumps this high, no flips (none on Michelin)
// 🚓 a speeding fine: no bá khí for its time (the insurance pays it, using up a claim)

/** The most an honest run can bank: per second since the last bank (or purchase), and a little slack. */
export const EARN_PER_SECOND = 90; // (room for flips on Michelin tyres, or a rain of bá khí, under an x2)
export const EARN_SLACK = 200;

export type ShopItem = "motul" | "insure" | "michelin" | "redbull" | "monster" | "lamp" | "sling" | "pact";
export type ShopSpec = { name: string; icon: string; price: number; desc: string };

/** One of each item chosen is used up per run (a revive keeps the same run). */
export const SHOP: Record<ShopItem, ShopSpec> = {
  motul: { name: "Motul 300V", icon: "🛢️", price: 100, desc: "Máy mượt hơn: điểm +10%." },
  insure: {
    name: "Bảo hiểm xe máy",
    icon: "📄",
    price: 210,
    desc: "Đâm vào vật cản thì bảo hiểm đền: không sao, chỉ rung màn hình. Hồi chiêu 25 giây.",
  },
  michelin: {
    name: "Lốp Michelin",
    icon: "🛞",
    price: 200,
    desc: "Bám đường: mỗi cú nhào lộn +20 điểm thay vì +10, và +15 bá khí thay vì +5.",
  },
  redbull: {
    name: "Bò húc",
    icon: "🐂",
    price: 120,
    desc: "Tỉnh táo 6 tiếng: không gặp đinh trên đường. Câu đố của Kim Anh dễ hơn: 10 giây để trả lời, câu đố màu chỉ 3 lựa chọn, cốc trộn chậm hơn 30%.",
  },
  monster: {
    name: "Monster",
    icon: "🧃",
    price: 140,
    desc: "Tỉnh táo 10 tiếng: nhìn xa hơn (cộng dồn với kính lúp), sương mù mờ đi một nửa.",
  },
  lamp: {
    name: "Đèn trợ sáng giá rẻ",
    icon: "🔦",
    price: 85,
    desc: "Tự bật khi sương mù xuống (5 giây, xua sạch sương) và khi trời tối (10 giây, bớt tối nhiều). Kém đèn của R 1250 GS một chút. Đi R 1250 GS thì không bật và không bị trừ.",
  },
  sling: {
    name: "Nỏ cao su",
    icon: "🏹",
    price: 668,
    desc: "Xuất phát: xe được gắn vào nỏ kéo căng rồi phóng thẳng về trước 300–600 điểm (chỉ theo đường ngang), phá tan mọi vật cản trên đường, mỗi cái +5 bá khí, và hút hết bá khí lơ lửng trên màn hình vào người. Không dùng được khi đi bộ.",
  },
  pact: {
    name: "Khế ước quỷ dữ",
    icon: "📜",
    price: 888,
    desc: "Không còn vật phẩm tốt nào xuất hiện (cả quà của Kim Anh; vật phẩm xấu vẫn có), nhưng điểm x2, bá khí x1,5. Hồi sinh đắt hơn 30%.",
  },
};
export const SHOP_ITEMS = Object.keys(SHOP) as ShopItem[];
export const INSURE_COOLDOWN = 25;
// the slingshot: points of road it flings the ride (at random between), and the bá khí for each obstacle smashed on the way
export const SLING_MIN = 300;
export const SLING_MAX = 600;
export const SLING_BK = 5;

export type MotoWallet = {
  coins: number;
  items: Record<ShopItem, number>;
  /** The Exciter is mine now… */
  exciter: boolean;
  /** … until then (ms; 0: never bought) */
  exciterUntil: number;
  dibo: boolean;
  gs1250: boolean;
  /** The last day (YYYY-MM-DD, Vietnam) the daily gift was taken. */
  day: string;
};

export const emptyWallet = (): MotoWallet => ({
  coins: 0,
  items: { motul: 0, insure: 0, michelin: 0, redbull: 0, monster: 0, lamp: 0, sling: 0, pact: 0 },
  exciter: false,
  exciterUntil: 0,
  dibo: false,
  gs1250: false,
  day: "",
});

const count = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);

/** A stored wallet (JSON), never failing: anything broken counts as nothing. */
export function parseWallet(raw: string | null | undefined): MotoWallet {
  const w = emptyWallet();
  try {
    const v = JSON.parse(raw || "{}");
    w.coins = count(v.coins);
    for (const it of SHOP_ITEMS) w.items[it] = count(v.items?.[it]);
    w.exciterUntil = count(v.exciterUntil);
    w.exciter = w.exciterUntil > Date.now(); // (for EXCITER_DAYS: then locked again)
    w.dibo = v.dibo === true;
    w.gs1250 = v.gs1250 === true;
    w.day = typeof v.day === "string" ? v.day : "";
  } catch {
    /* nothing yet */
  }
  return w;
}

/** A ride unlocked in the wallet: for good, or (the Exciter) for its days from now. */
export function unlockRide(w: MotoWallet, ride: LockedRide, now = Date.now()): MotoWallet {
  const days = LOCKED[ride].days;
  return {
    ...w,
    coins: w.coins - LOCKED[ride].cost,
    [ride]: true,
    ...(ride === "exciter" && days ? { exciterUntil: now + days * 86_400_000 } : {}),
  };
}

/** The bá khí sign, in text. */
export const BK = "💠";
