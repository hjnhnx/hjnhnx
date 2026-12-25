// What the town's eating places, grocery and clinic sell (bá khí), and what each does for you: food fills the hunger bar
// (the dearer, the more: FOOD_PER_COIN a bá khí), a meal fills your breath for running back up, a coffee keeps you from
// tiring when you run, for a minute. At the phở and the café you eat it there; the grocery's and the vitamins go in the
// backpack, to use later. Pure: shared by the panels and the server's check.

import type { BuildingId } from "./world";

export type Effect = "refill" | "tireless";
/**
 * (`food`: how much it fills the hunger bar, 0–1 (0: not food); `keep`: into the backpack when bought, not eaten there;
 * `note`: what to call one that does nothing more)
 */
export type ShopItem = {
  id: string;
  name: string;
  icon: string;
  price: number;
  effect?: Effect;
  note?: string;
  food: number;
  keep?: true;
  line: string;
};

/** How long a coffee keeps you from tiring (ms). */
export const TIRELESS_MS = 60_000;
/** How much of the hunger bar a bá khí of food fills. */
export const FOOD_PER_COIN = 0.12;
/** The most of one thing the backpack holds. */
export const BAG_MAX = 20;

const fed = (price: number) => Math.round(price * FOOD_PER_COIN * 100) / 100;

/** The funfair's four stalls (bought there only, never ordered by phone; all into the backpack): who they are. */
export const STALLS = [
  { id: "stall-kem", icon: "🍦", name: "Quầy kem", npc: "Cô bán kem", greet: "Kem mát lạnh đây, ăn cho đã!" },
  { id: "stall-bong", icon: "🍿", name: "Quầy bỏng ngô", npc: "Anh bán bỏng ngô", greet: "Bỏng ngô nóng giòn, vừa ra lò!" },
  { id: "stall-keo", icon: "🍡", name: "Quầy kẹo bông", npc: "Bác bán kẹo bông", greet: "Kẹo bông to như mây, ngọt lịm!" },
  { id: "stall-mia", icon: "🥤", name: "Quầy nước mía", npc: "Chị bán nước mía", greet: "Nước mía ép tươi, giải khát liền!" },
] as const;
export type StallId = (typeof STALLS)[number]["id"];
/** A stall's snack: a bá khí, a quarter of the hunger bar, into the backpack. */
const snack = (id: string, name: string, icon: string, line: string): ShopItem => ({
  id,
  name,
  icon,
  price: 1,
  food: 0.25,
  keep: true,
  line,
});
/** Each stall's counter (for the system quests: the snacks bought there). */
export const STALL_COUNTER: Record<string, string> = { "stall-kem": "kem", "stall-bong": "bong", "stall-keo": "keo", "stall-mia": "mia" };
/** Ordered by phone: the delivery on top of the shop's price (bá khí). */
export const SHIP_FEE = 1;
/** Which shops deliver (ordered by phone): the phở, the café, the grocery. */
export const DELIVERS = ["pho", "cafe", "grocery"] as const;
/** A shop's or stall's name and icon (for the panel's head, the wallet's history). */
export function placeOf(id: string): { name: string; icon: string } | null {
  const st = STALLS.find((x) => x.id === id);
  return st ? { name: st.name, icon: st.icon } : null;
}

export const SHOPS: Partial<Record<BuildingId | StallId, ShopItem[]>> = {
  "stall-kem": [snack("kem-que", "Kem que", "🍦", "Mát lạnh tê răng!"), snack("kem-oc-que", "Kem ốc quế", "🍨", "Giòn giòn mát mát!")],
  "stall-bong": [
    snack("bong-bo", "Bỏng ngô bơ", "🍿", "Thơm phức mùi bơ!"),
    snack("bong-caramel", "Bỏng ngô caramel", "🍯", "Ngọt ngào giòn tan!"),
  ],
  "stall-keo": [
    snack("keo-hong", "Kẹo bông hồng", "🍭", "Tan ngay trong miệng!"),
    snack("keo-xanh", "Kẹo bông xanh", "🍬", "Ngọt như mây trời!"),
  ],
  "stall-mia": [snack("mia", "Nước mía", "🥤", "Mát rượi cả người!"), snack("mia-tac", "Nước mía tắc", "🍹", "Chua chua ngọt ngọt!")],
  pho: [
    { id: "pho-bo", name: "Phở bò", icon: "🍜", price: 4, effect: "refill", food: fed(4), line: "Nóng hổi, no căng. Sức chạy hồi đầy!" },
    { id: "pho-ga", name: "Phở gà", icon: "🍲", price: 3, effect: "refill", food: fed(3), line: "Thơm lừng. Sức chạy hồi đầy!" },
    { id: "quay", name: "Quẩy", icon: "🥖", price: 1, effect: "refill", food: fed(1), line: "Giòn rụm. Sức chạy hồi đầy!" },
    { id: "tra-da", name: "Trà đá", icon: "🧊", price: 1, note: "Giải khát", food: fed(1), line: "Mát lạnh cả người." },
  ],
  cafe: [
    {
      id: "den-da",
      name: "Cà phê đen đá",
      icon: "☕",
      price: 2,
      effect: "tireless",
      food: fed(2),
      line: "Tỉnh như sáo: chạy không mệt trong 1 phút!",
    },
    {
      id: "bac-xiu",
      name: "Bạc xỉu",
      icon: "🥛",
      price: 3,
      effect: "tireless",
      food: fed(3),
      line: "Ngọt ngào: chạy không mệt trong 1 phút!",
    },
    { id: "sinh-to", name: "Sinh tố bơ", icon: "🥑", price: 3, effect: "refill", food: fed(3), line: "Béo ngậy. Sức chạy hồi đầy!" },
    { id: "banh-ngot", name: "Bánh ngọt", icon: "🍰", price: 2, effect: "refill", food: fed(2), line: "Ngon tuyệt. Sức chạy hồi đầy!" },
  ],
  grocery: [
    {
      id: "nuoc-suoi",
      name: "Nước suối",
      icon: "💧",
      price: 1,
      effect: "refill",
      food: fed(1),
      keep: true,
      line: "Đã khát. Sức chạy hồi đầy!",
    },
    {
      id: "banh-mi",
      name: "Bánh mì",
      icon: "🥪",
      price: 2,
      effect: "refill",
      food: fed(2),
      keep: true,
      line: "Đầy đặn. Sức chạy hồi đầy!",
    },
    {
      id: "nuoc-tang-luc",
      name: "Nước tăng lực",
      icon: "🥤",
      price: 3,
      effect: "tireless",
      food: fed(3),
      keep: true,
      line: "Bùng nổ: chạy không mệt trong 1 phút!",
    },
    { id: "ao-mua", name: "Áo mưa", icon: "🧥", price: 5, note: "Đồ dùng", food: 0, keep: true, line: "Mưa không lo!" },
  ],
  clinic: [
    {
      id: "truyen-nuoc",
      name: "Truyền nước",
      icon: "💉",
      price: 4,
      effect: "refill",
      food: fed(4),
      line: "Khoẻ hẳn ra: đỡ đói, sức chạy hồi đầy!",
    },
    {
      id: "vitamin",
      name: "Vitamin C",
      icon: "💊",
      price: 2,
      effect: "tireless",
      food: 0,
      keep: true,
      line: "Sung sức: chạy không mệt trong 1 phút!",
    },
  ],
};

export function findItem(shop: string, item: string) {
  return SHOPS[shop as BuildingId | StallId]?.find((i) => i.id === item) ?? null;
}

/** Things not sold anywhere, only found: the pine forest's apples. */
export const APPLE: ShopItem = { id: "apple", name: "Táo", icon: "🍎", price: 0, food: 0.05, keep: true, line: "Giòn ngọt, mọng nước!" };

/** A thing by its id, from whichever shop sells it, or found (the backpack keeps ids only). */
export function itemById(id: string): ShopItem | null {
  if (id === APPLE.id) return APPLE;
  for (const list of Object.values(SHOPS)) for (const it of list ?? []) if (it.id === id) return it;
  return null;
}

/** Can it be used (from the backpack)? Not yet for things that do nothing (a raincoat). */
export const usable = (it: ShopItem) => it.food > 0 || !!it.effect;
