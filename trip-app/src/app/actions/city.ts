"use server";

import { requireUser } from "@/lib/auth";
import { parseLook } from "@/lib/city/look";
import { buildCityHome, claimCityPlot, cityHomeOf, cityLookOf, cityPlotOf, saveCityLook } from "@/lib/db/city";
import { costOf, parseHome } from "@/lib/city/home";
import { changeMotoWallet, motoWalletOf } from "@/lib/db/moto";
import { findUserById } from "@/lib/db/users";
import { LOOK_COST } from "@/lib/city/look";

// Ride or Die City: what a logged-in player wears (a guest's is never saved).

/** What they wear: the first pick is free, each change after costs LOOK_COST bá khí (from Bốc Đầu's wallet). */
export async function saveLook(raw: unknown): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const look = parseLook(raw);
  if (!look) return { error: "Trang phục không hợp lệ" };
  const now = cityLookOf(await findUserById(user.id));
  if (now && JSON.stringify(now) === JSON.stringify(look)) return { ok: true };
  if (now) {
    const paid = await changeMotoWallet(user.id, (w) =>
      w.coins < LOOK_COST ? `Chưa đủ ${LOOK_COST} bá khí để đổi trang phục` : { ...w, coins: w.coins - LOOK_COST },
    );
    if ("error" in paid) return paid;
  }
  return saveCityLook(user.id, look);
}

/** The first visit's draw: a free plot at random, theirs for good (`free`: the plots it was drawn from, for the wheel). */
export async function claimPlot(): Promise<{ plot: number; free: number[] } | { error: string }> {
  const user = await requireUser();
  return claimCityPlot(user.id);
}

/**
 * Build on their plot: a tent, a house or a villa, and the name on its sign. Paid in bá khí (Bốc Đầu's wallet): a new
 * home (or a different kind) its build price, a change to the one there its edit price, nothing changed nothing.
 */
export async function buildHome(raw: unknown): Promise<{ ok: true; plot: number; cost: number } | { error: string }> {
  const user = await requireUser();
  const home = parseHome(raw);
  if (!home) return { error: "Thông tin nhà không hợp lệ" };
  const row = await findUserById(user.id);
  if (!cityPlotOf(row)) return { error: "Bạn chưa có ô đất" };
  const cost = costOf(cityHomeOf(row), home);
  if (cost > 0) {
    const paid = await changeMotoWallet(user.id, (w) =>
      w.coins < cost ? `Chưa đủ bá khí: cần ${cost}, bạn có ${w.coins}` : { ...w, coins: w.coins - cost },
    );
    if ("error" in paid) return paid;
  }
  const r = await buildCityHome(user.id, home);
  return "error" in r ? r : { ...r, cost };
}

/** My bá khí now (Bốc Đầu's wallet, shared with the town): for the phone. */
export async function myCoins(): Promise<number> {
  const user = await requireUser();
  return (await motoWalletOf(user.id)).coins;
}
