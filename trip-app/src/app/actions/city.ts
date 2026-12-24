"use server";

import { requireUser } from "@/lib/auth";
import { parseLook } from "@/lib/city/look";
import {
  addCityLog,
  buildCityHome,
  claimCityPlot,
  cityHomeOf,
  cityLogOf,
  cityLookOf,
  cityPlotOf,
  plotHomes,
  plotOwners,
  saveCityLook,
  type CityLogEntry,
} from "@/lib/db/city";
import { findItem, type Effect } from "@/lib/city/shops";
import { BUILDINGS, type BuildingId } from "@/lib/city/world";
import { kindOf } from "@/lib/city/home";
import { listTours } from "@/lib/db/tours";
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
    await addCityLog(user.id, -LOOK_COST, "👕 Đổi trang phục");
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
    await addCityLog(user.id, -cost, `🏠 ${kindOf(home.kind).name}: ${home.sign}`);
  }
  const r = await buildCityHome(user.id, home);
  return "error" in r ? r : { ...r, cost };
}

/** My bá khí now (Bốc Đầu's wallet, shared with the town): for the phone. */
export async function myCoins(): Promise<number> {
  const user = await requireUser();
  return (await motoWalletOf(user.id)).coins;
}

/** Buy something to eat or drink at a town shop: paid in bá khí; what it does for you comes back (and a line to say). */
export async function buyFood(
  shop: string,
  item: string,
): Promise<{ ok: true; coins: number; effect: Effect | null; line: string } | { error: string }> {
  const user = await requireUser();
  const it = findItem(shop, item);
  if (!it) return { error: "Không có món này" };
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < it.price ? `Chưa đủ bá khí: cần ${it.price}, bạn có ${w.coins}` : { ...w, coins: w.coins - it.price },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -it.price, `${it.icon} ${it.name} · ${BUILDINGS[shop as BuildingId].name}`);
  return { ok: true, coins: paid.coins, effect: it.effect ?? null, line: it.line };
}

/** The bank: my bá khí now and my town wallet's history (newest first). */
export async function myBank(): Promise<{ coins: number; log: CityLogEntry[] }> {
  const user = await requireUser();
  const [w, row] = await Promise.all([motoWalletOf(user.id), findUserById(user.id)]);
  return { coins: w.coins, log: cityLogOf(row) };
}

/** The notice board: the group's latest tours, and the homes built in town (anyone may read it). */
export async function boardNews(): Promise<{
  tours: { name: string; location: string; startDate: string; endDate: string; closed: boolean }[];
  homes: { owner: string; kind: string; sign: string }[];
}> {
  const [tours, owners, homes] = await Promise.all([listTours(), plotOwners(), plotHomes()]);
  return {
    tours: tours
      .slice(0, 5)
      .map((t) => ({ name: t.name, location: t.location, startDate: t.startDate, endDate: t.endDate, closed: !!t.closedAt })),
    homes: Object.entries(homes).map(([n, h]) => ({ owner: owners[Number(n)] ?? "?", kind: kindOf(h.kind).name, sign: h.sign })),
  };
}
