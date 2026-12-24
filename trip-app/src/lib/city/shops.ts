// What the town's eating places sell (bá khí), and what each does for you: a meal fills your breath for running back
// up; a coffee keeps you from tiring when you run, for a minute. Pure: shared by the panel and the server's check.

import type { BuildingId } from "./world";

export type Effect = "refill" | "tireless";
/** (`note`: what to call one that does nothing in the game) */
export type ShopItem = { id: string; name: string; icon: string; price: number; effect?: Effect; note?: string; line: string };

/** How long a coffee keeps you from tiring (ms). */
export const TIRELESS_MS = 60_000;

export const SHOPS: Partial<Record<BuildingId, ShopItem[]>> = {
  pho: [
    { id: "pho-bo", name: "Phở bò", icon: "🍜", price: 3, effect: "refill", line: "Nóng hổi, no căng. Sức chạy hồi đầy!" },
    { id: "pho-ga", name: "Phở gà", icon: "🍲", price: 3, effect: "refill", line: "Thơm lừng. Sức chạy hồi đầy!" },
    { id: "quay", name: "Quẩy", icon: "🥖", price: 1, effect: "refill", line: "Giòn rụm. Sức chạy hồi đầy!" },
    { id: "tra-da", name: "Trà đá", icon: "🧊", price: 1, note: "Giải khát", line: "Mát lạnh cả người." },
  ],
  cafe: [
    { id: "den-da", name: "Cà phê đen đá", icon: "☕", price: 2, effect: "tireless", line: "Tỉnh như sáo: chạy không mệt trong 1 phút!" },
    { id: "bac-xiu", name: "Bạc xỉu", icon: "🥛", price: 3, effect: "tireless", line: "Ngọt ngào: chạy không mệt trong 1 phút!" },
    { id: "sinh-to", name: "Sinh tố bơ", icon: "🥑", price: 3, effect: "refill", line: "Béo ngậy. Sức chạy hồi đầy!" },
    { id: "banh-ngot", name: "Bánh ngọt", icon: "🍰", price: 2, effect: "refill", line: "Ngon tuyệt. Sức chạy hồi đầy!" },
  ],
  grocery: [
    { id: "nuoc-suoi", name: "Nước suối", icon: "💧", price: 1, effect: "refill", line: "Đã khát. Sức chạy hồi đầy!" },
    { id: "banh-mi", name: "Bánh mì", icon: "🥪", price: 2, effect: "refill", line: "Đầy đặn. Sức chạy hồi đầy!" },
    { id: "nuoc-tang-luc", name: "Nước tăng lực", icon: "🥤", price: 3, effect: "tireless", line: "Bùng nổ: chạy không mệt trong 1 phút!" },
    { id: "ao-mua", name: "Áo mưa", icon: "🧥", price: 5, note: "Đồ dùng", line: "Đã cất vào cốp xe, mưa không lo!" },
  ],
};

export function findItem(shop: string, item: string) {
  return SHOPS[shop as BuildingId]?.find((i) => i.id === item) ?? null;
}
