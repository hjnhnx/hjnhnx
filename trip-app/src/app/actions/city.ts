"use server";

import { FAIR_PASS_PRICE, rideById } from "@/lib/city/rides";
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
  changeCity,
  cityOf,
  lapBoard,
  memberList,
  type CityLogEntry,
  type OwnBike,
  type FoodOrder,
  type CityData,
} from "@/lib/db/city";
import { todayVN } from "@/lib/format";
import { questOf, REPORTED, RIDE_QUEST_KM, type QuestId } from "@/lib/city/quests";
import { achievementForFace, COUNTER_IDS, LOWER_IS_BETTER, milestonesOf, reached } from "@/lib/city/achievements";
import { wantToGo } from "@/app/actions/wishes";
import { readTable } from "@/lib/db/sheets";
import { FACES, type FaceId } from "@/lib/city/look";
import {
  BIKE_COLOURS,
  bikeOf,
  fillUp,
  fmtLitres,
  fuelOf,
  LICENSE_QUIZ,
  MIN_LAP_MS,
  needsFuel,
  needsOil,
  dirtOf,
  oilOf,
  odoOf,
  WASH_PRICE,
  OIL_PRICE,
  PAINT_COST,
  RENTAL,
  RENTAL_MS,
  TANK_L,
  GEAR_GRADES,
  GEAR_SLOTS,
  gearLapMs,
  gearPoints,
  isDirty,
  SHOWROOM,
  type Gear,
} from "@/lib/city/vehicles";
import { openWishes } from "@/lib/db/wishes";
import { applePriceOn, APPLES_A_DAY, gameDay } from "@/lib/city/apples";
import { BAG_MAX, DELIVERS, findItem, itemById, placeOf, SHIP_FEE, STALL_COUNTER, usable, type Effect } from "@/lib/city/shops";
import { BALLOON_PRICE, HOMESTAY_PRICE, TELEPORT_FORCE, TELEPORT_LIMIT, TELEPORT_WAIT_MS, TOWER_PRICE } from "@/lib/city/rules";
import { BUILDINGS, type BuildingId } from "@/lib/city/world";
import { kindOf } from "@/lib/city/home";
import { listTours } from "@/lib/db/tours";
import { costOf, parseHome } from "@/lib/city/home";
import { changeMotoWallet, motoWalletOf } from "@/lib/db/moto";
import { findUserById } from "@/lib/db/users";
import { LOOK_COST } from "@/lib/city/look";

// Ride or Die City: what a logged-in player wears (a guest's is never saved).

/** What they wear: the first pick is free, each change after costs LOOK_COST bá khí (from Bốc Đầu's wallet). */
/* ------------------------------------------------------------------ the system quests' counters ------------------------------------------------------------------ */

type Deltas = Record<string, number>;
/** The quickest bike there is (owning it: a once-only quest). */
const FASTEST = SHOWROOM[SHOWROOM.length - 1].id;
/** Their counters with `add` added; `set` ones kept at the best (a lap time: the lowest; anything else: the highest). */
function withStats(c: CityData, add: Deltas = {}, set: Deltas = {}): CityData {
  const stats = { ...c.stats };
  for (const [k, v] of Object.entries(add)) if (v > 0) stats[k] = (stats[k] ?? 0) + v;
  for (const [k, v] of Object.entries(set))
    stats[k] = LOWER_IS_BETTER.has(k) ? (stats[k] ? Math.min(stats[k], v) : v) : Math.max(stats[k] ?? 0, v);
  return { ...c, stats };
}
/** Count something done (its own write). */
async function bump(userId: string, add: Deltas = {}, set: Deltas = {}) {
  await changeCity(userId, (c) => withStats(c, add, set));
}

export async function saveLook(raw: unknown): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const look = parseLook(raw);
  if (!look) return { error: "Trang phục không hợp lệ" };
  const row = await findUserById(user.id);
  // (a face not yet unlocked by its quest: not to be worn)
  if (look.face && look.face !== "plain" && !cityOf(row).faces?.includes(look.face))
    return { error: `Biểu cảm này chưa mở khoá: hoàn thành nhiệm vụ "${achievementForFace(look.face)?.name ?? ""}" nhé` };
  const now = cityLookOf(row);
  if (now && JSON.stringify(now) === JSON.stringify(look)) return { ok: true };
  if (now) {
    const paid = await changeMotoWallet(user.id, (w) =>
      w.coins < LOOK_COST ? `Chưa đủ ${LOOK_COST} bá khí để đổi trang phục` : { ...w, coins: w.coins - LOOK_COST },
    );
    if ("error" in paid) return paid;
    await addCityLog(user.id, -LOOK_COST, "👕 Đổi trang phục");
  }
  const r = await saveCityLook(user.id, look);
  if (now && !("error" in r)) await bump(user.id, { outfit: 1 });
  return r;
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
  const was = cityHomeOf(row);
  const r = await buildCityHome(user.id, home);
  if (!("error" in r)) await bump(user.id, {}, { [`home-${home.kind}`]: 1, ...(was && was.kind === home.kind ? { "home-edit": 1 } : {}) });
  return "error" in r ? r : { ...r, cost };
}

/** My bá khí now (Bốc Đầu's wallet, shared with the town): for the phone. */
export async function myCoins(): Promise<number> {
  const user = await requireUser();
  return (await motoWalletOf(user.id)).coins;
}

/** A shop's or stall's name, for the wallet's history. */
const shopName = (shop: string) => placeOf(shop)?.name ?? BUILDINGS[shop as BuildingId]?.name ?? shop;

/**
 * Buy something at a town shop, paid in bá khí. Eaten there (the phở, the café, the clinic's drip, or anything ordered by
 * phone: `now`): what it does for you comes back, and a line to say. The grocery's and the vitamins otherwise go in the
 * backpack (`bag`: how many of it there now).
 */
export async function buyFood(
  shop: string,
  item: string,
  now = false,
  qty = 1,
): Promise<
  { ok: true; coins: number; effect: Effect | null; line: string; food: number; quest: number; bag?: number } | { error: string }
> {
  const user = await requireUser();
  const it = findItem(shop, item);
  if (!it) return { error: "Không có món này" };
  const keep = !!it.keep && !now;
  if (now && ((!it.food && !it.effect) || !(DELIVERS as readonly string[]).includes(shop))) return { error: "Món này không đặt giao được" };
  // (several at once: only things for the backpack, as many as it has room for)
  const n = keep && Number.isInteger(qty) && qty > 1 ? Math.min(qty, BAG_MAX) : 1;
  const room = BAG_MAX - (keep ? (cityOf(await findUserById(user.id)).inv?.[it.id] ?? 0) : 0);
  if (keep && room < n)
    return { error: room > 0 ? `Balo chỉ còn chỗ cho ${room} ${it.name}` : `Balo đã đầy ${it.name} (tối đa ${BAG_MAX})` };
  const cost = it.price * n;
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < cost ? `Chưa đủ bá khí: cần ${cost}, bạn có ${w.coins}` : { ...w, coins: w.coins - cost },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -cost, `${it.icon} ${it.name}${n > 1 ? ` ×${n}` : ""} · ${shopName(shop)}`);
  if (keep) {
    let bag = 0;
    await changeCity(user.id, (c) => {
      bag = Math.min(BAG_MAX, (c.inv?.[it.id] ?? 0) + n);
      const kind = STALL_COUNTER[shop] ?? (shop === "grocery" ? "grocery" : null);
      return withStats({ ...c, inv: { ...c.inv, [it.id]: bag } }, kind ? { [kind]: n } : {});
    });
    return {
      ok: true,
      coins: paid.coins,
      effect: null,
      line: `Đã cất ${n > 1 ? `${n} ` : ""}${it.name} vào balo 🎒`,
      food: 0,
      quest: 0,
      bag,
    };
  }
  // (a phở, a coffee: today's quest for it done, if not yet)
  const quest =
    shop === "pho" && it.id.startsWith("pho")
      ? await completeQuest(user.id, "eat")
      : shop === "cafe"
        ? await completeQuest(user.id, "coffee")
        : 0;
  const ate =
    shop === "pho" && it.id.startsWith("pho")
      ? "pho"
      : shop === "cafe"
        ? "coffee"
        : it.id === "truyen-nuoc"
          ? "clinic"
          : shop === "grocery"
            ? "grocery"
            : null;
  if (ate) await bump(user.id, { [ate]: 1 });
  return { ok: true, coins: paid.coins + quest, effect: it.effect ?? null, line: it.line, food: it.food, quest };
}

/** A ticket up the observation tower, or for a hot-air balloon flight (bá khí). */
export async function buyTicket(kind: "tower" | "balloon"): Promise<{ ok: true; coins: number } | { error: string }> {
  const user = await requireUser();
  const price = kind === "tower" ? TOWER_PRICE : kind === "balloon" ? BALLOON_PRICE : 0;
  if (!price) return { error: "Không có vé này" };
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < price ? `Chưa đủ bá khí: cần ${price}, bạn có ${w.coins}` : { ...w, coins: w.coins - price },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -price, kind === "tower" ? "🗼 Vé đài quan sát" : "🎈 Vé khinh khí cầu", (c) => withStats(c, { [kind]: 1 }));
  await completeQuest(user.id, kind);
  return { ok: true, coins: paid.coins };
}

/** A go on one of the funfair's rides: free (the funfair's ticket's what's paid for), counted. */
export async function buyRide(id: string): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  if (!rideById(id)) return { error: "Không có trò này" };
  await bump(user.id, { rides: 1 });
  return { ok: true };
}

/** The funfair's ticket, from the teddy bear by its gate: every ride, as often as you like, till you leave it. */
export async function buyFairPass(): Promise<{ ok: true; coins: number } | { error: string }> {
  const user = await requireUser();
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < FAIR_PASS_PRICE ? `Chưa đủ bá khí: cần ${FAIR_PASS_PRICE}, bạn có ${w.coins}` : { ...w, coins: w.coins - FAIR_PASS_PRICE },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -FAIR_PASS_PRICE, "🎟️ Vé khu vui chơi", (c) => withStats(c, { fairpass: 1 }));
  return { ok: true, coins: paid.coins };
}

/** A night at the homestay: paid in bá khí, and wide awake (the game fills the bar). */
export async function stayHomestay(): Promise<{ ok: true; coins: number } | { error: string }> {
  const user = await requireUser();
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < HOMESTAY_PRICE ? `Chưa đủ bá khí: cần ${HOMESTAY_PRICE}, bạn có ${w.coins}` : { ...w, coins: w.coins - HOMESTAY_PRICE },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -HOMESTAY_PRICE, "🏨 Ngủ ở Homestay", (c) => withStats(c, { homestay: 1, rested: 1 }));
  return { ok: true, coins: paid.coins };
}

/* ------------------------------------------------------------------ food delivered ------------------------------------------------------------------ */

/** How long (ms) an order must have been waiting before it's refunded (the rider waits for you that long). */
const ORDER_REFUND_MS = 2 * 60_000;

/** Order something by phone, to be brought to you (paid now; one order at a time). */
export async function orderFood(shop: string, item: string): Promise<{ ok: true; coins: number; order: FoodOrder } | { error: string }> {
  const user = await requireUser();
  const it = findItem(shop, item);
  if (!it) return { error: "Không có món này" };
  if ((!it.food && !it.effect) || !(DELIVERS as readonly string[]).includes(shop)) return { error: "Món này không đặt giao được" };
  if (cityOf(await findUserById(user.id)).order) return { error: "Bạn đang có một đơn chờ giao rồi" };
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < it.price + SHIP_FEE
      ? `Chưa đủ bá khí: cần ${it.price + SHIP_FEE}, bạn có ${w.coins}`
      : { ...w, coins: w.coins - it.price - SHIP_FEE },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -it.price - SHIP_FEE, `🛵 ${it.icon} ${it.name} (+${SHIP_FEE} ship) · ${shopName(shop)}`);
  const order: FoodOrder = { id: Math.random().toString(36).slice(2, 10), shop, item, at: Date.now() };
  await changeCity(user.id, (c) => ({ ...c, order }));
  return { ok: true, coins: paid.coins, order };
}

/** My order on its way (null: none). */
export async function myOrder(): Promise<FoodOrder | null> {
  const user = await requireUser();
  return cityOf(await findUserById(user.id)).order ?? null;
}

/** The rider's reached me: the order's mine, eaten there and then (what it does for me comes back). */
export async function takeDelivery(
  id: string,
): Promise<{ ok: true; effect: Effect | null; food: number; line: string; quest: number } | { error: string }> {
  const user = await requireUser();
  let order: FoodOrder | undefined;
  const r = await changeCity(user.id, (c) => {
    if (c.order?.id !== id) return "Không có đơn này";
    order = c.order;
    return { ...c, order: undefined };
  });
  if ("error" in r || !order) return "error" in r ? r : { error: "Không có đơn này" };
  const it = findItem(order.shop, order.item);
  if (!it) return { error: "Không có món này" };
  const quest =
    order.shop === "pho" && it.id.startsWith("pho")
      ? await completeQuest(user.id, "eat")
      : order.shop === "cafe"
        ? await completeQuest(user.id, "coffee")
        : 0;
  const order2 = await completeQuest(user.id, "order");
  await bump(user.id, {
    order: 1,
    ...(order.shop === "pho" && it.id.startsWith("pho") ? { pho: 1 } : order.shop === "cafe" ? { coffee: 1 } : {}),
  });
  return { ok: true, effect: it.effect ?? null, food: it.food, line: it.line, quest: quest + order2 };
}

/** Not taken (the rider waited ORDER_REFUND_MS): its money back. */
export async function refundOrder(id: string): Promise<{ ok: true; coins: number; back: number } | { error: string }> {
  const user = await requireUser();
  let order: FoodOrder | undefined;
  const r = await changeCity(user.id, (c) => {
    if (c.order?.id !== id) return "Không có đơn này";
    if (Date.now() - c.order.at < ORDER_REFUND_MS) return "Shipper vẫn đang chờ bạn";
    order = c.order;
    return { ...c, order: undefined };
  });
  if ("error" in r || !order) return "error" in r ? r : { error: "Không có đơn này" };
  const it = findItem(order.shop, order.item);
  // (all of it back: the shop's price and the delivery)
  const back = it ? it.price + SHIP_FEE : 0;
  const paid = await changeMotoWallet(user.id, (w) => ({ ...w, coins: w.coins + back }));
  if ("error" in paid) return paid;
  await addCityLog(user.id, back, `↩️ Hoàn tiền đơn ${it?.name ?? ""} (không nhận)`, (c) => withStats(c, {}, { refund: 1 }));
  return { ok: true, coins: paid.coins, back };
}

/* ------------------------------------------------------------------ the forest's apples ------------------------------------------------------------------ */

/** Which of today's (the game day's) apples I've picked. */
export async function myApples(): Promise<{ day: number; got: number[] }> {
  const user = await requireUser();
  const day = gameDay();
  const a = cityOf(await findUserById(user.id)).apples;
  return { day, got: a?.day === day ? a.got : [] };
}

/** Pick one of today's apples (its number): into my backpack (once a day each, while there's room). */
export async function pickApple(n: number): Promise<{ ok: true; got: number[]; bag: number } | { error: string }> {
  const user = await requireUser();
  if (!Number.isInteger(n) || n < 0 || n >= APPLES_A_DAY) return { error: "Không có quả táo này" };
  const day = gameDay();
  let got: number[] = [];
  let bag = 0;
  const r = await changeCity(user.id, (c) => {
    const had = c.apples?.day === day ? c.apples.got : [];
    if (had.includes(n)) return "Bạn đã nhặt quả này rồi";
    bag = (c.inv?.apple ?? 0) + 1;
    if (bag > BAG_MAX) return `Balo đã đầy táo (tối đa ${BAG_MAX})`;
    got = [...had, n];
    return withStats(
      { ...c, apples: { day, got }, inv: { ...c.inv, apple: bag } },
      { applepick: 1, ...(got.length === APPLES_A_DAY ? { appleday: 1 } : {}) },
      { "apple-first": 1, ...(bag >= BAG_MAX ? { "apple-full": 1 } : {}) },
    );
  });
  return "error" in r ? r : { ok: true, got, bag };
}

/** Sell apples from my backpack to the grocery, at today's (the game day's) price. */
export async function sellApples(
  count: number,
): Promise<{ ok: true; coins: number; sold: number; left: number; price: number } | { error: string }> {
  const user = await requireUser();
  if (!Number.isInteger(count) || count < 1) return { error: "Số táo không hợp lệ" };
  let left = 0;
  const r = await changeCity(user.id, (c) => {
    const have = c.inv?.apple ?? 0;
    if (have < count) return `Balo chỉ có ${have} quả táo`;
    left = have - count;
    const inv: Record<string, number> = { ...c.inv, apple: left };
    if (!left) delete inv.apple;
    const price = applePriceOn(gameDay());
    return withStats(
      { ...c, inv },
      { applesell: count, appleearn: count * price },
      {
        ...(price >= 90 ? { "apple-90": 1 } : {}),
        ...(price === 10 ? { "apple-10": 1 } : {}),
        ...(count >= 20 ? { "apple-bulk": 1 } : {}),
      },
    );
  });
  if ("error" in r) return r;
  const price = applePriceOn(gameDay());
  const got = count * price;
  const paid = await changeMotoWallet(user.id, (w) => ({ ...w, coins: w.coins + got }));
  if ("error" in paid) return paid;
  await addCityLog(user.id, got, `🍎 Bán ${count} quả táo × ${price} · Tạp hoá`);
  return { ok: true, coins: paid.coins, sold: count, left, price };
}

/** What's in my backpack: a thing's id → how many. */
export async function myBag(): Promise<Record<string, number>> {
  const user = await requireUser();
  return cityOf(await findUserById(user.id)).inv ?? {};
}

/** Use one thing from my backpack: what it does for you comes back, and the backpack as it is now. */
export async function takeFromBag(
  id: string,
): Promise<{ ok: true; effect: Effect | null; food: number; line: string; bag: Record<string, number> } | { error: string }> {
  const user = await requireUser();
  const it = itemById(id);
  if (!it) return { error: "Không có món này" };
  if (!usable(it)) return { error: `${it.name} chưa dùng được` };
  const r = await changeCity(user.id, (c) => {
    const n = c.inv?.[id] ?? 0;
    if (n < 1) return `Balo không còn ${it.name}`;
    const inv = { ...c.inv, [id]: n - 1 };
    if (!inv[id]) delete inv[id];
    // (counted: a thing used, an apple eaten, a funfair snack eaten)
    const snack = Object.keys(STALL_COUNTER).some((st) => findItem(st, id));
    return withStats({ ...c, inv }, { bag: 1, ...(id === "apple" ? { appleeat: 1 } : {}), ...(snack ? { snack: 1 } : {}) });
  });
  if ("error" in r) return r;
  return { ok: true, effect: it.effect ?? null, food: it.food, line: it.line, bag: r.inv ?? {} };
}

/**
 * A teleport by the map: once each TELEPORT_WAIT_MS, or sooner (`force`) for TELEPORT_FORCE bá khí; `wait`: ms still to go.
 * Free and unlimited while TELEPORT_LIMIT is off.
 */
export async function teleportGo(force = false): Promise<{ ok: true; coins?: number } | { error: string; wait?: number }> {
  if (!TELEPORT_LIMIT) return { ok: true };
  const user = await requireUser();
  const now = Date.now();
  const last = cityOf(await findUserById(user.id)).tpAt ?? 0;
  const wait = last + TELEPORT_WAIT_MS - now;
  let coins: number | undefined;
  if (wait > 0) {
    if (!force) return { error: "Teleport đang hồi chiêu", wait };
    const paid = await changeMotoWallet(user.id, (w) =>
      w.coins < TELEPORT_FORCE ? `Chưa đủ bá khí: cần ${TELEPORT_FORCE}, bạn có ${w.coins}` : { ...w, coins: w.coins - TELEPORT_FORCE },
    );
    if ("error" in paid) return paid;
    coins = paid.coins;
    await addCityLog(user.id, -TELEPORT_FORCE, "🧭 Teleport gấp");
  }
  const r = await changeCity(user.id, (c) => ({ ...c, tpAt: now }));
  return "error" in r ? r : { ok: true, coins };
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

/* ------------------------------------------------------------------ quests ------------------------------------------------------------------ */

/** Mark a quest done today and pay its reward (0: done already today, or no such quest). */
async function completeQuest(userId: string, id: QuestId): Promise<number> {
  const q = questOf(id);
  if (!q) return 0;
  const today = todayVN();
  let fresh = false;
  const r = await changeCity(userId, (c) => {
    const done = c.q?.day === today ? c.q.done : [];
    if (done.includes(id)) return "done";
    fresh = true;
    return withStats({ ...c, q: { day: today, done: [...done, id] } }, { dailies: 1 });
  });
  if ("error" in r || !fresh) return 0;
  const paid = await changeMotoWallet(userId, (w) => ({ ...w, coins: w.coins + q.reward }));
  if ("error" in paid) return 0;
  await addCityLog(userId, q.reward, `🎯 Thưởng nhiệm vụ: ${q.name}`);
  return q.reward;
}

/** The faces I can wear: the plain one, and those my quests have unlocked. */
export async function myFaces(): Promise<FaceId[]> {
  const user = await requireUser();
  return ["plain", ...(cityOf(await findUserById(user.id)).faces ?? [])];
}

/** Today's quests: those done. */
export async function myQuests(): Promise<{ day: string; done: string[] }> {
  const user = await requireUser();
  const c = cityOf(await findUserById(user.id));
  const today = todayVN();
  return { day: today, done: c.q?.day === today ? c.q.done : [] };
}

/**
 * A quest the game saw done (sitting by the sea, the funfair, a visit, a hello): paid once a day. (A meal, a coffee and
 * a lap are the server's own to see: they're done where they happen.)
 */
export async function claimQuest(id: string): Promise<{ ok: true; reward: number } | { error: string }> {
  const user = await requireUser();
  if (!(REPORTED as string[]).includes(id)) return { error: "Nhiệm vụ này tự hoàn thành khi bạn làm" };
  if (id === "visit") {
    const mine = cityPlotOf(await findUserById(user.id));
    const homes = await plotHomes();
    if (!Object.keys(homes).some((n) => Number(n) !== mine)) return { error: "Chưa có nhà hàng xóm nào để ghé" };
  }
  const reward = await completeQuest(user.id, id as QuestId);
  return reward ? { ok: true, reward } : { error: "Hôm nay đã làm rồi" };
}

/* ------------------------------------------------------------------ bikes, the race track ------------------------------------------------------------------ */

/** My bikes, licence and best lap (for the game to know what I can do). */
export async function myGarage(): Promise<{ bikes: OwnBike[]; license: boolean; lap: number | null }> {
  const user = await requireUser();
  const c = cityOf(await findUserById(user.id));
  return { bikes: c.bikes ?? [], license: !!c.license, lap: c.lap ?? null };
}

/** Rent the race bike (paid each time): a lap may be timed while it lasts. */
export async function rentBike(): Promise<{ ok: true; coins: number } | { error: string }> {
  const user = await requireUser();
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < RENTAL.price ? `Chưa đủ bá khí: cần ${RENTAL.price}, bạn có ${w.coins}` : { ...w, coins: w.coins - RENTAL.price },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -RENTAL.price, "🏍️ Thuê mô tô đua", (c) => withStats({ ...c, rentAt: Date.now() }, { rent: 1 }));
  return { ok: true, coins: paid.coins };
}

/**
 * A lap raced (ms, as clocked): refused if quicker than could be honest, or with no rental going; what counts is that
 * less my protective gear's due (`counted`), kept if it's my best.
 */
export async function saveLap(
  raw: number,
): Promise<
  | { ok: true; best: boolean; lap: number; counted: number; gear: number; quest: number; board: { name: string; ms: number }[] }
  | { error: string }
> {
  const user = await requireUser();
  if (!Number.isFinite(raw) || raw < MIN_LAP_MS || raw > 10 * 60_000) return { error: "Thời gian vòng đua không hợp lệ" };
  const now = Date.now();
  let best = false;
  let gear = 0;
  let ms = raw;
  const r = await changeCity(user.id, (c) => {
    if (!c.rentAt || now - c.rentAt > RENTAL_MS) return "Hết thời gian thuê xe";
    gear = gearLapMs(c.gear);
    ms = raw - gear;
    best = !c.lap || ms < c.lap;
    // (counted: a lap, the best time in seconds, a lap in full Pro gear)
    const kept = best ? { ...c, lap: Math.round(ms), lapAt: now } : c;
    return withStats(kept, { laps: 1 }, { lapbest: Math.round(ms) / 1000, ...(gearPoints(c.gear) >= 100 ? { "gear-lap": 1 } : {}) });
  });
  if ("error" in r) return r;
  const quest = await completeQuest(user.id, "race");
  const board = await lapBoard();
  // (on the board: first, or among the first three)
  const at = board.findIndex((b) => b.name === user.name);
  if (at >= 0 && at < 3) await bump(user.id, {}, { "race-top3": 1, ...(at === 0 ? { "race-top": 1 } : {}) });
  return { ok: true, best, lap: r.lap ?? Math.round(ms), counted: Math.round(ms), gear, quest, board };
}

/** The race track's leaderboard (anyone may read it). */
export async function raceBoard(): Promise<{ name: string; ms: number }[]> {
  return lapBoard();
}

/** Pass the driving school's test (all three answers right). */
export async function passLicense(answers: number[]): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const right = LICENSE_QUIZ.every((q, i) => answers[i] === q.answer);
  if (!right) return { error: "Chưa đúng hết, học lại rồi thi nhé!" };
  const r = await changeCity(user.id, (c) => withStats({ ...c, license: true }, {}, { license: 1 }));
  return "error" in r ? r : { ok: true };
}

/** Buy a bike at the showroom (a licence needed; one of each model), into my garage. */
export async function buyBike(model: string): Promise<{ ok: true; coins: number; bikes: OwnBike[] } | { error: string }> {
  const user = await requireUser();
  const spec = bikeOf(model);
  if (!spec) return { error: "Không có mẫu xe này" };
  const c0 = cityOf(await findUserById(user.id));
  if (!c0.license) return { error: "Cần có bằng lái: thi ở Trường dạy lái trước nhé" };
  if (c0.bikes?.some((b) => b.model === model)) return { error: "Bạn đã có xe này rồi" };
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < spec.price ? `Chưa đủ bá khí: cần ${spec.price}, bạn có ${w.coins}` : { ...w, coins: w.coins - spec.price },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -spec.price, `🏍️ Mua xe ${spec.name}`);
  const r = await changeCity(user.id, (c) => {
    if (c.bikes?.some((b) => b.model === model)) return c;
    const bikes = [...(c.bikes ?? []), { model, colour: spec.colour }];
    // (counted: how many owned, the quickest of all among them)
    return withStats({ ...c, bikes }, {}, { bikes: bikes.length, ...(model === FASTEST ? { fastest: 1 } : {}) });
  });
  return "error" in r ? r : { ok: true, coins: paid.coins, bikes: r.bikes ?? [] };
}

/**
 * A ride's end (or a while into it): the bike's tank (litres; only ever down: the pump fills it) and its km since a wash,
 * since an oil change and in all (only ever up: the car wash and the garage set them back).
 */
export async function saveRide(
  model: string,
  now: { fuel?: number; dirt: number; oil?: number; odo: number },
): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const ok = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
  if (!ok(now?.dirt) || !ok(now?.odo) || (now.oil !== undefined && !ok(now.oil)) || (now.fuel !== undefined && !ok(now.fuel)))
    return { error: "Không hợp lệ" };
  const today = todayVN();
  let rideKm = 0;
  const r = await changeCity(user.id, (c) => {
    // (the km since last kept, from the odometer: at most a few a save, the game saves each minute)
    const was = c.bikes?.find((b) => b.model === model);
    const km = was ? Math.min(3, Math.max(0, now.odo - odoOf(was))) : 0;
    rideKm = (c.rideDay?.day === today ? c.rideDay.km : 0) + km;
    const kept = {
      ...c,
      rideDay: { day: today, km: rideKm },
      bikes: (c.bikes ?? []).map((b) =>
        b.model !== model
          ? b
          : {
              ...b,
              ...(needsFuel(model) && now.fuel !== undefined ? { fuel: Math.min(fuelOf(b), now.fuel) } : {}),
              dirt: Math.max(dirtOf(b), now.dirt),
              ...(needsOil(model) && now.oil !== undefined ? { oil: Math.max(oilOf(b), now.oil) } : {}),
              odo: Math.max(odoOf(b), now.odo),
            },
      ),
    };
    const wheel = model === "wheelchair" ? km : 0;
    return withStats(kept, { ride: km, wheelkm: wheel }, (c.stats?.wheelkm ?? 0) + wheel >= 1 ? { wheelchair: 1 } : {});
  });
  if ("error" in r) return r;
  if (rideKm >= RIDE_QUEST_KM) await completeQuest(user.id, "ride");
  return { ok: true };
}

/** A wash at the car wash (bá khí): clean again. */
export async function washBike(model: string): Promise<{ ok: true; coins: number; bikes: OwnBike[] } | { error: string }> {
  return service(
    model,
    "wash",
    WASH_PRICE,
    "🧽 Rửa xe",
    (b) => ({ ...b, dirt: 0 }),
    (b) => dirtOf(b) < 0.05 && "Xe đang sạch rồi",
  );
}

/** An oil change at the garage (bá khí): good for another OIL_KM km. */
export async function changeOil(model: string): Promise<{ ok: true; coins: number; bikes: OwnBike[] } | { error: string }> {
  if (!needsOil(model)) return { error: "Xe này không cần thay dầu" };
  return service(
    model,
    "oil",
    OIL_PRICE,
    "🛢️ Thay dầu",
    (b) => ({ ...b, oil: 0 }),
    (b) => oilOf(b) < 0.05 && "Xe vừa thay dầu xong",
  );
}

/** A paid service to one of my bikes: refused if `no` says so, else paid, logged, and the bike changed by `fix`. */
async function service(
  model: string,
  counter: string,
  price: number,
  what: string,
  fix: (b: OwnBike) => OwnBike,
  no: (b: OwnBike) => string | false,
): Promise<{ ok: true; coins: number; bikes: OwnBike[] } | { error: string }> {
  const user = await requireUser();
  const mine = cityOf(await findUserById(user.id)).bikes?.find((b) => b.model === model);
  if (!mine) return { error: "Bạn không có xe này" };
  const refused = no(mine);
  if (refused) return { error: refused };
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < price ? `Chưa đủ bá khí: cần ${price}, bạn có ${w.coins}` : { ...w, coins: w.coins - price },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -price, `${what} · ${bikeOf(model)?.name ?? model}`);
  // (a dirty bike washed: that once-only one too)
  const dirtyWash = counter === "wash" && isDirty(mine);
  const r = await changeCity(user.id, (c) =>
    withStats(
      { ...c, bikes: (c.bikes ?? []).map((b) => (b.model === model ? fix(b) : b)) },
      { [counter]: 1 },
      dirtyWash ? { dirty: 1 } : {},
    ),
  );
  return "error" in r ? r : { ok: true, coins: paid.coins, bikes: r.bikes ?? [] };
}

/**
 * Fill one of my bikes up at the filling station (E10 95-III, no choosing): the litres it takes, at the board's price,
 * rounded down. `known`: what the game says is left (just ridden: maybe not saved yet), the lower of it and what's kept.
 */
export async function refuel(
  model: string,
  known: number,
): Promise<{ ok: true; coins: number; litres: number; cost: number; bikes: OwnBike[] } | { error: string }> {
  const user = await requireUser();
  const c0 = cityOf(await findUserById(user.id));
  const mine = c0.bikes?.find((b) => b.model === model);
  if (!mine) return { error: "Bạn không có xe này" };
  if (!needsFuel(model)) return { error: "Xe này không dùng xăng" };
  const left = Math.min(fuelOf(mine), Number.isFinite(known) ? known : TANK_L);
  const { litres, cost } = fillUp(left);
  if (litres < 0.01) return { error: "Bình xăng đang đầy" };
  let coins: number | null = null;
  if (cost > 0) {
    const paid = await changeMotoWallet(user.id, (w) =>
      w.coins < cost ? `Chưa đủ bá khí: cần ${cost}, bạn có ${w.coins}` : { ...w, coins: w.coins - cost },
    );
    if ("error" in paid) return paid;
    coins = paid.coins;
    await addCityLog(user.id, -cost, `⛽ ${fmtLitres(litres)} lít · ${bikeOf(model)?.name ?? model}`);
  }
  const r = await changeCity(user.id, (c) =>
    withStats(
      { ...c, bikes: (c.bikes ?? []).map((b) => (b.model === model ? { ...b, fuel: TANK_L } : b)) },
      { fuel: litres },
      left <= 0 ? { "empty-tank": 1 } : {},
    ),
  );
  if ("error" in r) return r;
  return { ok: true, coins: coins ?? (await motoWalletOf(user.id)).coins, litres, cost, bikes: r.bikes ?? [] };
}

/** Sell one of my bikes back to the showroom: half its price. */
export async function sellBike(model: string): Promise<{ ok: true; coins: number; got: number; bikes: OwnBike[] } | { error: string }> {
  const user = await requireUser();
  const spec = bikeOf(model);
  if (!spec) return { error: "Không có mẫu xe này" };
  let had = false;
  const r = await changeCity(user.id, (c) => {
    had = !!c.bikes?.some((b) => b.model === model);
    if (!had) return "Bạn không có xe này";
    return withStats({ ...c, bikes: (c.bikes ?? []).filter((b) => b.model !== model) }, { sold: 1 });
  });
  if ("error" in r) return r;
  const got = Math.floor(spec.price / 2);
  const paid = await changeMotoWallet(user.id, (w) => ({ ...w, coins: w.coins + got }));
  if ("error" in paid) return paid;
  await addCityLog(user.id, got, `🏍️ Bán lại xe ${spec.name}`);
  return { ok: true, coins: paid.coins, got, bikes: r.bikes ?? [] };
}

/** My protective gear (each piece's grade). */
export async function myGear(): Promise<Gear> {
  const user = await requireUser();
  return cityOf(await findUserById(user.id)).gear ?? {};
}

/** Buy a piece of protective gear (a better grade than the one worn: it replaces it). */
export async function buyGear(slot: string, grade: number): Promise<{ ok: true; coins: number; gear: Gear } | { error: string }> {
  const user = await requireUser();
  const s = GEAR_SLOTS.find((x) => x.id === slot);
  const g = GEAR_GRADES.find((x) => x.grade === grade);
  if (!s || !g) return { error: "Không có món này" };
  const now = cityOf(await findUserById(user.id)).gear?.[s.id] ?? 0;
  if (now >= g.grade) return { error: "Bạn đã có loại này hoặc tốt hơn rồi" };
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < g.price ? `Chưa đủ bá khí: cần ${g.price}, bạn có ${w.coins}` : { ...w, coins: w.coins - g.price },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -g.price, `${s.icon} ${s.name} ${g.name}`);
  const r = await changeCity(user.id, (c) => {
    const gear: Gear = { ...c.gear, [s.id]: g.grade };
    // (counted: a piece bought, the points, a full set at each grade)
    const least = Math.min(...GEAR_SLOTS.map((x) => gear[x.id] ?? 0));
    return withStats(
      { ...c, gear },
      { gearbuy: 1 },
      {
        gearpts: gearPoints(gear),
        ...(least >= 1 ? { "gear-set1": 1 } : {}),
        ...(least >= 2 ? { "gear-set2": 1 } : {}),
        ...(least >= 3 ? { "gear-set3": 1 } : {}),
      },
    );
  });
  return "error" in r ? r : { ok: true, coins: paid.coins, gear: r.gear ?? {} };
}

/* ------------------------------------------------------------------ the post office, the clubhouse ------------------------------------------------------------------ */

/**
 * The post office's letters: who wants to go where this weekend ("Cuối tuần này cậu muốn đi đâu?"), each place a letter
 * from those who want to (mine marked); and the tours coming up.
 */
export async function postLetters(): Promise<{
  wishes: { key: string; place: string; names: string[]; mine: boolean }[];
  tours: { id: string; name: string; location: string; startDate: string }[];
}> {
  const user = await requireUser();
  const [wishes, members, tours] = await Promise.all([openWishes(), memberList(), listTours()]);
  const nameOf = new Map(members.map((m) => [m.id, m.name]));
  const by = new Map<string, { key: string; place: string; ids: string[]; at: string }>();
  for (const w of wishes) {
    const g = by.get(w.placeKey) ?? { key: w.placeKey, place: w.place, ids: [], at: w.createdAt };
    if (!g.ids.includes(w.userId)) g.ids.push(w.userId);
    if (w.createdAt > g.at) g.at = w.createdAt;
    by.set(w.placeKey, g);
  }
  const today = todayVN();
  return {
    wishes: [...by.values()]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 20)
      .map((g) => ({
        key: g.key,
        place: g.place,
        names: g.ids.filter((id) => id !== user.id).map((id) => nameOf.get(id) ?? "Một thành viên"),
        mine: g.ids.includes(user.id),
      })),
    tours: tours
      .filter((t) => !t.closedAt && t.startDate >= today)
      .slice(0, 5)
      .map((t) => ({ id: t.id, name: t.name, location: t.location, startDate: t.startDate })),
  };
}

/** The clubhouse: the members, the race track's best, the latest tours, how many homes are built. */
export async function clubInfo(): Promise<{
  members: { id: string; name: string }[];
  board: { name: string; ms: number }[];
  tours: { id: string; name: string; startDate: string }[];
  homes: number;
}> {
  const [members, board, tours, homes] = await Promise.all([memberList(), lapBoard(5), listTours(), plotHomes()]);
  return {
    members,
    board,
    tours: tours.slice(0, 5).map((t) => ({ id: t.id, name: t.name, startDate: t.startDate })),
    homes: Object.keys(homes).length,
  };
}

/** A respray of one of my bikes at the garage. */
export async function paintBike(model: string, colour: string): Promise<{ ok: true; coins: number; bikes: OwnBike[] } | { error: string }> {
  const user = await requireUser();
  if (!BIKE_COLOURS.includes(colour)) return { error: "Màu không hợp lệ" };
  const c0 = cityOf(await findUserById(user.id));
  const mine = c0.bikes?.find((b) => b.model === model);
  if (!mine) return { error: "Bạn chưa có xe này: mua ở Showroom trước nhé" };
  if (mine.colour === colour) return { error: "Xe đã là màu này rồi" };
  const paid = await changeMotoWallet(user.id, (w) =>
    w.coins < PAINT_COST ? `Chưa đủ bá khí: cần ${PAINT_COST}, bạn có ${w.coins}` : { ...w, coins: w.coins - PAINT_COST },
  );
  if ("error" in paid) return paid;
  await addCityLog(user.id, -PAINT_COST, `🎨 Sơn lại xe ${bikeOf(model)?.name ?? ""}`);
  const r = await changeCity(user.id, (c) =>
    withStats({ ...c, bikes: (c.bikes ?? []).map((b) => (b.model === model ? { ...b, colour } : b)) }, { paint: 1 }),
  );
  return "error" in r ? r : { ok: true, coins: paid.coins, bikes: r.bikes ?? [] };
}

/* ------------------------------------------------------------------ the system quests ------------------------------------------------------------------ */

/**
 * What the game counts itself (walking, jumping, sitting, rides, chats…), and the most of each it may send a second
 * (more than an honest player could do is cut down to that).
 */
const PLAY_RATES: Record<string, number> = {
  walk: 0.005,
  run: 0.012,
  jump: 1,
  tp: 0.2,
  sit: 0.2,
  logs: 0.2,
  tent: 0.05,
  rested: 0.05,
  car: 0.1,
  police: 0.1,
  knock: 0.2,
  fair: 0.05,
  sea: 0.05,
  photo: 0.2,
  sing: 0.2,
  chat: 1,
  dm: 1,
  ring: 0.34,
  answer: 0.34,
  visit: 0.1,
  post: 0.2,
  club: 0.2,
  arcade: 0.2,
  hours: 1 / 3600,
};
/** The once-only ones the game sees for itself. */
const PLAY_ONCE = new Set([
  "logs-night",
  "apple-night",
  "red-light",
  "tower-group",
  "chase",
  "full-tent",
  "tent-full2",
  "balloon-night",
  "tower-night",
  "all-buildings",
  "all-camps",
  "hungry",
  "full",
  "first-dm",
  "oil-due",
  "club-full",
  "stall-day",
  "stall-all",
  "apple-hungry",
]);

/** What the game's counted since it last sent (each kept within what time allows), and once-only ones it saw. */
export async function trackPlay(add: Record<string, number>, once: string[] = []): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const now = Date.now();
  const r = await changeCity(user.id, (c) => {
    const secs = Math.min(300, Math.max(0, (now - (c.trackAt ?? now - 60_000)) / 1000));
    const ok: Deltas = {};
    for (const [k, v] of Object.entries(add ?? {}))
      if (PLAY_RATES[k] && Number.isFinite(v) && v > 0) ok[k] = Math.min(v, PLAY_RATES[k] * (secs + 10));
    const flags: Deltas = {};
    for (const k of once ?? []) if (PLAY_ONCE.has(k)) flags[k] = 1;
    if ((ok.dm ?? 0) > 0) flags["first-dm"] = 1;
    return withStats({ ...c, trackAt: now }, ok, flags);
  });
  return "error" in r ? r : { ok: true };
}

/**
 * My quests: the counters, how many of each one's milestones I've claimed, my titles; today's dailies done. (A new day
 * in town counts here; so do a full wallet, and a weekend wish that's drawn others or become a tour.)
 */
export async function myProgress(): Promise<{
  stats: Record<string, number>;
  got: Record<string, number>;
  titles: string[];
  title: string | null;
  done: string[];
}> {
  const user = await requireUser();
  const today = todayVN();
  const [w, wishes] = await Promise.all([motoWalletOf(user.id), readTable("Wishes")]);
  const mine = wishes.filter((x) => x.userId === user.id && !x.deletedAt);
  const crowd = mine.some((m) => wishes.filter((x) => x.placeKey === m.placeKey && !x.deletedAt && !x.tourId).length >= 3);
  const r = await changeCity(user.id, (c) => {
    const flags: Deltas = {
      ...(w.coins >= 5000 ? { rich: 1 } : {}),
      ...(crowd ? { "invite-3people": 1 } : {}),
      ...(mine.some((m) => m.tourId) ? { "invite-tour": 1 } : {}),
    };
    const fresh = c.lastDay !== today;
    if (!fresh && Object.keys(flags).every((k) => c.stats?.[k])) return c;
    return withStats(fresh ? { ...c, lastDay: today } : c, fresh ? { days: 1 } : {}, flags);
  });
  const c = "error" in r ? cityOf(await findUserById(user.id)) : r;
  return {
    stats: c.stats ?? {},
    got: c.got ?? {},
    titles: c.titles ?? [],
    title: c.title ?? null,
    done: c.q?.day === today ? c.q.done : [],
  };
}

/** Claim every milestone reached and not yet claimed (one counter's, or all): bá khí, apples, faces, titles. */
export async function claimAchievements(counter?: string): Promise<
  | {
      ok: true;
      claimed: number;
      coins: number;
      apples: number;
      faces: FaceId[];
      titles: string[];
      got: Record<string, number>;
      wallet: number;
    }
  | { error: string }
> {
  const user = await requireUser();
  let coins = 0;
  let apples = 0;
  const faces: FaceId[] = [];
  const titles: string[] = [];
  let claimed = 0;
  const names: string[] = [];
  const r = await changeCity(user.id, (c) => {
    const got = { ...c.got };
    const counters = counter ? [counter] : COUNTER_IDS;
    for (const k of counters) {
      const steps = milestonesOf(k);
      let n = got[k] ?? 0;
      while (n < steps.length && reached(steps[n], c.stats?.[k])) {
        const a = steps[n];
        coins += a.reward.coins;
        apples += a.reward.apples ?? 0;
        if (a.reward.face) faces.push(a.reward.face);
        if (a.reward.title) titles.push(a.reward.title);
        names.push(a.name);
        n++;
        claimed++;
      }
      if (n) got[k] = n;
    }
    if (!claimed) return "Chưa có mốc nào để nhận";
    const allFaces = [...new Set([...(c.faces ?? []), ...faces])];
    const allTitles = [...new Set([...(c.titles ?? []), ...titles])];
    const inv = apples ? { ...c.inv, apple: Math.min(BAG_MAX, (c.inv?.apple ?? 0) + apples) } : c.inv;
    // (every face now: that once-only one too)
    const next = { ...c, got, faces: allFaces, titles: allTitles, inv };
    return allFaces.length >= FACES.length - 1 ? withStats(next, {}, { "faces-all": 1 }) : next;
  });
  if ("error" in r) return r;
  const paid = await changeMotoWallet(user.id, (w) => ({ ...w, coins: w.coins + coins }));
  const wallet = "error" in paid ? (await motoWalletOf(user.id)).coins : paid.coins;
  await addCityLog(user.id, coins, claimed === 1 ? `🏆 Thưởng nhiệm vụ: ${names[0]}` : `🏆 Thưởng ${claimed} nhiệm vụ hệ thống`);
  return { ok: true, claimed, coins, apples, faces, titles, got: r.got ?? {}, wallet };
}

/** Wear one of my titles over my name (or none). */
export async function setTitle(title: string | null): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const r = await changeCity(user.id, (c) => {
    if (title && !c.titles?.includes(title)) return "Bạn chưa có danh hiệu này";
    return { ...c, title: title ?? undefined };
  });
  return "error" in r ? r : { ok: true };
}

/** A weekend wish from the post office: one's own letter (`join` false), or joining someone's; counted. */
export async function postWish(place: string, join: boolean): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const r = await wantToGo(place);
  if ("error" in r) return r;
  await bump(user.id, { [join ? "join" : "invite"]: 1 });
  return { ok: true };
}

/* ------------------------------------------------------------------ the phone ------------------------------------------------------------------ */

/** The phone's contacts: every member (id, name). */
export async function phoneContacts(): Promise<{ id: string; name: string }[]> {
  await requireUser();
  return memberList();
}
