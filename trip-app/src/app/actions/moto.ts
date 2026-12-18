"use server";

import { requireUser } from "@/lib/auth";
import { todayVN } from "@/lib/format";
import { soloBests } from "@/lib/db/games";
import { changeMotoWallet } from "@/lib/db/moto";
import {
  DAILY_GIFT,
  EARN_PER_SECOND,
  EARN_SLACK,
  FUEL_COST,
  isLockedRide,
  LOCKED,
  unlockRide,
  reviveCost,
  SHOP,
  SHOP_ITEMS,
  type MotoWallet,
  type ShopItem,
} from "@/lib/moto-shop";
import { BOSS_REWARD, type FoeKind, LEVELS } from "@/lib/thu-deo";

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

/** A new run: one of each item chosen (those I have) is used up, and revives are back to their first price. */
export async function motoStartRun(items: ShopItem[]): Promise<WalletResult> {
  const user = await requireUser();
  const use = SHOP_ITEMS.filter((it) => items.includes(it));
  return changeMotoWallet(user.id, (w) => ({
    ...w,
    rv: 0,
    pk: use.includes("pact") && w.items.pact > 0,
    items: Object.fromEntries(
      SHOP_ITEMS.map((it) => [it, use.includes(it) ? Math.max(0, w.items[it] - 1) : w.items[it]]),
    ) as MotoWallet["items"],
  }));
}

export async function motoRevive(): Promise<WalletResult> {
  const user = await requireUser();
  // the price follows the revives already bought in this run
  return changeMotoWallet(user.id, (w) => {
    const cost = reviveCost(w.rv ?? 0, w.pk);
    return w.coins < cost ? `Chưa đủ ${cost} bá khí` : { ...w, coins: w.coins - cost, rv: (w.rv ?? 0) + 1 };
  });
}

/** Out of fuel: the tank bought full, the same run goes on. */
export async function motoRefuel(): Promise<WalletResult> {
  const user = await requireUser();
  return changeMotoWallet(user.id, (w) => (w.coins < FUEL_COST ? `Chưa đủ ${FUEL_COST} bá khí` : { ...w, coins: w.coins - FUEL_COST }));
}

/** A ride bought with bá khí: 2 cẳng and the GS for good, the Exciter for EXCITER_DAYS (then bought again). */
export async function motoUnlock(ride: string): Promise<WalletResult> {
  const user = await requireUser();
  if (!isLockedRide(ride)) return { error: "Xe này không cần mở khoá" };
  const { cost } = LOCKED[ride];
  return changeMotoWallet(user.id, (w) => (w[ride] ? w : w.coins < cost ? `Chưa đủ ${cost} bá khí` : { ...w, ...unlockRide(w, ride) }));
}

/**
 * Thủ Đèo: a boss's first fall pays bá khí, once. Only to someone whose story score on the board (checked
 * there against the time played) could hold that level won: every level won scores at least 1,000.
 */
export async function thudeoBossReward(boss: string): Promise<{ coins: number; gained: number } | { error: string }> {
  const user = await requireUser();
  const level = LEVELS.find((l) => !l.endless && l.boss === boss);
  const gain = BOSS_REWARD[boss as FoeKind];
  if (!level || !gain) return { error: "Không có trùm này" };
  const best = (await soloBests("thudeo", undefined, "man")).find((r) => r.userId === user.id)?.best ?? 0;
  if (best < level.n * 1000) return { error: "Chưa có điểm qua màn này trên bảng xếp hạng" };
  const out = await changeMotoWallet(user.id, (w) =>
    w.td?.includes(boss) ? "Đã nhận thưởng trùm này rồi" : { ...w, coins: w.coins + gain, td: [...(w.td ?? []), boss] },
  );
  return "error" in out ? out : { coins: out.coins, gained: gain };
}
