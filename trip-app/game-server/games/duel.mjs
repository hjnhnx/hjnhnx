// "Song đấu Bốc Đầu": two riders on the same road (the same seed: the same obstacles at the same places), on the same
// ride, each on their own phone. The server keeps the time and judges: who crashes first loses (two crashes within
// TIE_MS: the one further along wins), after MAX_MS the most points win. Each one sees the other as a ghost
// (positions relayed ~10 times a second), and every GIFT_CD_MS may "gửi hiệu ứng": a bad effect at random for the other.
// No bá khí, no shop, no revive, no pause. Results go to the app as game "duel".

import { randomInt } from "node:crypto";

// every ride but walking (all of them, bought or not)
const BIKES = ["r15", "mt15", "tfx", "z1000", "xr190l", "cl500", "rebel300", "h48", "bicycle", "tractor", "wheelchair", "gs1250", "exciter"];
const COUNTDOWN_MS = 4_000; // from "start" to the go (3-2-1 on the phones)
const MAX_MS = 5 * 60_000;
const TIE_MS = 500;
const GIFT_CD_MS = 15_000;
const GIFT_IMMUNE_MS = 3_000; // just hit by a gift: none for this long
const GONE_MS = 10_000; // a rider whose connection is lost this long loses
const GIFTS = ["drunk", "ic", "soft", "fog"]; // bad effects only (no obstacle)
// "+ Bot": the machine as the other rider (played here, by the server); a race against it isn't saved
const BOT_ID = "bot:duel";
const BOT_NAME = "🤖 Máy";
const BOT_DOWN_S = [60, 150]; // it goes down at random in this window…
const BOT_HIT_S = 6; // … this much sooner for each effect it's sent
const BOT_GIFT_S = [15, 22]; // it sends one now and then
const speedAt = (d) => Math.min(680, 320 + Math.max(0, d / 40 - 1000) * 0.09); // (as on the phones: see MotoGame duelSpeed)
const between = ([a, b]) => a + Math.random() * (b - a);

const num = (v, max = 1e9) => (Number.isFinite(Number(v)) ? Math.max(-max, Math.min(max, Number(v))) : 0);
const other = (g, id) => g.ids.find((x) => x !== id);

function finish(room, api, winnerId, reason) {
  const g = room.g;
  if (g.phase === "over") return;
  g.phase = "over";
  g.winnerId = winnerId;
  g.reason = reason;
  api.end();
  // (a race against the machine isn't saved)
  if (winnerId && !g.ids.includes(BOT_ID)) api.report({ game: "duel", roomCode: room.code, playerIds: g.ids, winnerId, boomIds: [other(g, winnerId)] });
}

/** One rider is down: the other wins, unless they go down too within TIE_MS (then the furthest). */
function down(room, api, id) {
  const g = room.g;
  const me = g.riders[id];
  if (!me.alive || g.phase === "over") return;
  me.alive = false;
  me.downAt = Date.now();
  const oppId = other(g, id);
  const opp = g.riders[oppId];
  if (!opp.alive) {
    // both down: within TIE_MS the furthest wins, else the last one standing
    if (me.downAt - opp.downAt <= TIE_MS) {
      const w = me.d === opp.d ? null : me.d > opp.d ? id : oppId;
      return finish(room, api, w, w ? "Cùng ngã, ai xa hơn thắng" : "Hoà");
    }
    return finish(room, api, oppId, "Đối thủ ngã trước");
  }
  api.update();
  g.tie = api.later(() => opp.alive && finish(room, api, oppId, `${api.name(id)} ngã trước`), TIE_MS);
}

/** The machine riding: on along the road, a ghost for the other, an effect now and then, and down in the end. */
function botRide(room, api) {
  const g = room.g;
  const bot = g.riders[BOT_ID];
  const human = other(g, BOT_ID);
  let last = Date.now();
  let giftAt = last + between(BOT_GIFT_S) * 1000;
  const tick = () => {
    if (g.phase !== "racing" || !bot.alive) return;
    const now = Date.now();
    bot.d += speedAt(bot.d) * ((now - last) / 1000);
    last = now;
    bot.pts = Math.floor(bot.d / 40);
    if (now >= g.botDownAt) return down(room, api, BOT_ID);
    const y = Math.max(0, Math.sin(now / 350) * 90); // hopping along
    api.toUser(human, "ghost", { d: Math.round(bot.d), y: Math.round(y), rot: 0, pts: bot.pts });
    if (now >= giftAt && g.riders[human].alive) {
      giftAt = now + between(BOT_GIFT_S) * 1000;
      if ((g.immuneUntil[human] ?? 0) <= now) {
        g.immuneUntil[human] = now + GIFT_IMMUNE_MS;
        api.toUser(human, "gift", { from: BOT_NAME, effect: GIFTS[randomInt(GIFTS.length)] });
      }
    }
    api.later(tick, 100);
  };
  tick();
}

export default {
  id: "duel",
  min: 2,
  max: 2,

  defaultConfig: () => ({ bike: "random" }),
  lobbyView: (room) => ({ ...room.config, bikes: BIKES }),
  configure(room, data) {
    // "+ Bot" / taking it out
    if (data.bot === "add") {
      if (room.players.size >= 2) return "Phòng đã đủ 2 người";
      room.players.set(BOT_ID, { id: BOT_ID, name: BOT_NAME, avatarUrl: "", socketId: null, connected: true, bot: true });
      return null;
    }
    if (data.bot === "remove") {
      room.players.delete(BOT_ID);
      return null;
    }
    const bike = String(data.bike ?? "");
    if (bike !== "random" && !BIKES.includes(bike)) return "Không có xe này";
    room.config = { ...room.config, bike };
    return null;
  },

  canStart(room) {
    const here = [...room.players.values()].filter((p) => p.connected);
    return here.length !== 2 ? "Cần đúng 2 người" : null;
  },

  start(room, api) {
    const ids = [...room.players.values()].filter((p) => p.connected).map((p) => p.id);
    const bike = room.config?.bike && room.config.bike !== "random" ? room.config.bike : BIKES[randomInt(BIKES.length)];
    const startAt = Date.now() + COUNTDOWN_MS;
    room.g = {
      phase: "countdown",
      ids,
      bike,
      seed: randomInt(1, 2 ** 31),
      startAt,
      riders: Object.fromEntries(ids.map((id) => [id, { d: 0, pts: 0, alive: true, downAt: 0 }])),
      giftAt: {},
      immuneUntil: {},
      gone: {},
      winnerId: null,
      reason: "",
    };
    api.later(() => {
      room.g.phase = "racing";
      api.update();
      if (ids.includes(BOT_ID)) botRide(room, api);
    }, COUNTDOWN_MS);
    if (ids.includes(BOT_ID)) room.g.botDownAt = startAt + between(BOT_DOWN_S) * 1000;
    // time's up: the most points (then the furthest)
    api.later(() => {
      const g = room.g;
      const alive = g.ids.filter((id) => g.riders[id].alive);
      if (alive.length !== 2) return;
      const [a, b] = alive.map((id) => ({ id, ...g.riders[id] }));
      const w = a.pts !== b.pts ? (a.pts > b.pts ? a.id : b.id) : a.d !== b.d ? (a.d > b.d ? a.id : b.id) : null;
      finish(room, api, w, w ? "Hết 5 phút, nhiều điểm hơn thắng" : "Hết giờ, hoà");
    }, COUNTDOWN_MS + MAX_MS);
  },

  action(room, userId, type, data, api) {
    const g = room.g;
    const me = g.riders[userId];
    if (!me) return { error: "Bạn không trong trận" };
    if (type === "pos") {
      // where I am: kept (for time's up), and sent on to the other as a ghost
      if (!me.alive || g.phase !== "racing") return { ok: true };
      me.d = num(data.d);
      me.pts = Math.max(0, Math.floor(num(data.pts, 1e6)));
      api.toUser(other(g, userId), "ghost", { d: me.d, y: num(data.y, 1e4), rot: num(data.rot, 100), pts: me.pts });
      return { ok: true };
    }
    if (type === "down") {
      if (g.phase !== "racing") return { ok: true };
      me.d = num(data.d);
      me.pts = Math.max(0, Math.floor(num(data.pts, 1e6)));
      down(room, api, userId);
      return { ok: true };
    }
    if (type === "gift") {
      const now = Date.now();
      if (g.phase !== "racing" || !me.alive) return { error: "Chưa thể gửi hiệu ứng" };
      const left = (g.giftAt[userId] ?? 0) + GIFT_CD_MS - now;
      if (left > 0) return { error: `Còn ${Math.ceil(left / 1000)} giây nữa` };
      g.giftAt[userId] = now;
      const oppId = other(g, userId);
      if (!g.riders[oppId].alive) return { ok: true };
      if ((g.immuneUntil[oppId] ?? 0) > now) return { ok: true, effect: "immune" };
      const effect = GIFTS[randomInt(GIFTS.length)];
      g.immuneUntil[oppId] = now + GIFT_IMMUNE_MS;
      if (oppId === BOT_ID) g.botDownAt -= BOT_HIT_S * 1000; // (the machine: it goes down sooner)
      api.toUser(oppId, "gift", { from: api.name(userId), effect });
      return { ok: true, effect };
    }
    return { error: "?" };
  },

  // a lost connection: back within GONE_MS, or the race is lost
  playerLeft(room, userId, api) {
    const g = room.g;
    if (g.phase === "over" || !g.riders[userId]?.alive) return;
    g.gone[userId] = api.later(() => {
      if (!api.connected(userId) && g.phase !== "over") finish(room, api, other(g, userId), `${api.name(userId)} rời trận`);
    }, GONE_MS);
  },
  playerBack(room, userId, api) {
    api.clear(room.g.gone[userId]);
  },

  view(room, userId) {
    const g = room.g;
    const now = Date.now();
    const oppId = other(g, userId);
    return {
      vsBot: g.ids.includes(BOT_ID),
      phase: g.phase,
      bike: g.bike,
      seed: g.seed,
      startIn: g.startAt - now,
      endsIn: g.startAt + MAX_MS - now,
      giftIn: Math.max(0, (g.giftAt[userId] ?? 0) + GIFT_CD_MS - now),
      giftEvery: GIFT_CD_MS,
      oppId,
      oppName: room.players.get(oppId)?.name ?? "?",
      riders: g.riders,
      winnerId: g.winnerId,
      reason: g.reason,
    };
  },
};
