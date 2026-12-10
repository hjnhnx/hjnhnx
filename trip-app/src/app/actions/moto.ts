"use server";

import { requireUser } from "@/lib/auth";
import { todayVN } from "@/lib/format";
import { changeMotoWallet } from "@/lib/db/moto";
import {
  DAILY_GIFT,
  EARN_PER_SECOND,
  EARN_SLACK,
  EXCITER_COST,
  REVIVE_COST,
  SHOP,
  SHOP_ITEMS,
  type MotoWallet,
  type ShopItem,
} from "@/lib/moto-shop";

// Bốc Đầu's wallet, for a logged-in player (a guest's stays on the phone). Each call answers
// with the wallet as now stored, or an error.

export type WalletResult = MotoWallet | { error: string };

/** Bá khí picked up since the last bank, over `ms` of riding: capped by the time since. */
export async function motoBank(earned: number, ms: number): Promise<WalletResult> {
  const user = await requireUser();
  if (!Number.isInteger(earned) || earned < 0 || !Number.isFinite(ms) || ms < 0) return { error: "Số bá khí không hợp lệ" };
  return changeMotoWallet(user.id, (w, now) => {
    const since = w.t ? Math.min(ms, now - w.t) : ms;
    const allowed = Math.floor((Math.max(0, since) / 1000) * EARN_PER_SECOND + EARN_SLACK);
    return { ...w, coins: w.coins + Math.min(earned, allowed), t: now };
  });
}

/** Điểm danh: the daily gift, once per day. */
export async function motoCheckIn(): Promise<WalletResult> {
  const user = await requireUser();
  const today = todayVN();
  return changeMotoWallet(user.id, (w) =>
    w.day === today ? "Hôm nay đã điểm danh rồi" : { ...w, coins: w.coins + DAILY_GIFT, day: today },
  );
}

export async function motoBuy(item: ShopItem): Promise<WalletResult> {
  const user = await requireUser();
  if (!SHOP_ITEMS.includes(item)) return { error: "Không có món này" };
  const price = SHOP[item].price;
  return changeMotoWallet(user.id, (w) =>
    w.coins < price ? `Chưa đủ bá khí (cần ${price})` : { ...w, coins: w.coins - price, items: { ...w.items, [item]: w.items[item] + 1 } },
  );
}

/** One of each item chosen for a run (those I have). */
export async function motoUseItems(items: ShopItem[]): Promise<WalletResult> {
  const user = await requireUser();
  const use = SHOP_ITEMS.filter((it) => items.includes(it));
  return changeMotoWallet(user.id, (w) => ({
    ...w,
    items: Object.fromEntries(
      SHOP_ITEMS.map((it) => [it, use.includes(it) ? Math.max(0, w.items[it] - 1) : w.items[it]]),
    ) as MotoWallet["items"],
  }));
}

export async function motoRevive(): Promise<WalletResult> {
  const user = await requireUser();
  return changeMotoWallet(user.id, (w) =>
    w.coins < REVIVE_COST ? `Chưa đủ ${REVIVE_COST} bá khí` : { ...w, coins: w.coins - REVIVE_COST },
  );
}

export async function motoUnlockExciter(): Promise<WalletResult> {
  const user = await requireUser();
  return changeMotoWallet(user.id, (w) =>
    w.exciter ? w : w.coins < EXCITER_COST ? `Chưa đủ ${EXCITER_COST} bá khí` : { ...w, coins: w.coins - EXCITER_COST, exciter: true },
  );
}
