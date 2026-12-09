// "Ma sói" (werewolf), played face to face: the app deals secret roles, runs the night,
// counts votes and keeps the secrets. Two modes:
//  - "gm": a real game master (not playing) reads the script aloud and moves the game on;
//    the clocks are only a guide. They see everything.
//  - "auto": no game master, every phase ends with its clock.
//
// Nobody must be able to guess a role from how people use their phone at night, so the night
// is the same for everyone: step 1, pick someone and confirm (wolves: bite, seer: look,
// guard: protect, everyone else: "suspect"); step 2, read one line of result and tap
// (the witch decides her potions here). Both steps always last their full time.
//
// Each player only ever receives what they may know (see view()).

import { randomInt } from "node:crypto";

export const ROLES = {
  wolf: { name: "Ma sói", team: "wolves" },
  seer: { name: "Tiên tri", team: "village" },
  guard: { name: "Bảo vệ", team: "village" },
  witch: { name: "Phù thủy", team: "village" },
  hunter: { name: "Thợ săn", team: "village" },
  villager: { name: "Dân làng", team: "village" },
};
const SPECIALS = ["wolf", "seer", "guard", "witch", "hunter"];

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 16;

// GAME_TIME_SCALE (tests only) shortens every clock, e.g. 0.01.
const SCALE = Number(process.env.GAME_TIME_SCALE) || 1;
const MS = Object.fromEntries(
  Object.entries({
    reveal: 12_000,
    night1: 20_000,
    night2: 15_000,
    dawn: 7_000,
    hunter: 20_000,
    day: 45_000,
    vote: 45_000,
    verdict: 7_000,
  }).map(([k, v]) => [k, Math.round(v * SCALE)]),
);
const EXTEND_MS = 60_000 * SCALE;
/** Phases that always run on the clock, even with a game master (a short night would give roles away). */
const CLOCKED = new Set(["night1", "night2", "hunter"]);
/** How long the game master may be gone before the host can switch the game to auto. */
const GM_GONE_MS = 2 * 60_000 * SCALE;

/** Roles for n players: 4–5: 1 wolf + seer; 6–7: + guard; 8–9: 2 wolves + witch; 10–11: + hunter; 12+: 3 wolves. */
export function autoCounts(n) {
  return {
    wolf: n >= 12 ? 3 : n >= 8 ? 2 : 1,
    seer: 1,
    guard: n >= 6 ? 1 : 0,
    witch: n >= 8 ? 1 : 0,
    hunter: n >= 10 ? 1 : 0,
  };
}

const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/* ---------------------------------- lobby ---------------------------------- */

const connected = (room) => [...room.players.values()].filter((p) => p.connected).map((p) => p.id);
/** Who would play (everyone but the game master). */
const seats = (room) => connected(room).filter((id) => !(room.config.mode === "gm" && id === room.config.gmId));
const countsFor = (room) => (room.config.custom ? room.config.counts : autoCounts(seats(room).length));

function countsProblem(counts, n) {
  const special = SPECIALS.reduce((s, r) => s + counts[r], 0);
  if (counts.wolf < 1) return "Cần ít nhất 1 sói";
  if (special > n) return `Số vai (${special}) nhiều hơn số người chơi (${n})`;
  if (counts.wolf * 2 >= n) return "Sói phải ít hơn số người còn lại";
  return null;
}

/* ---------------------------------- helpers --------------------------------- */

const role = (g, id) => g.roles[id];
const aliveWith = (g, r) => [...g.alive].filter((id) => g.roles[id] === r);

/** Most picked id, or null; ties broken at random (`random`) or left as a tie list. */
function tally(values) {
  const n = new Map();
  for (const v of values) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  const max = Math.max(0, ...n.values());
  return { max, top: [...n].filter(([, c]) => c === max && max > 0).map(([id]) => id), counts: Object.fromEntries(n) };
}

function kill(g, id, how) {
  if (!g.alive.has(id)) return;
  g.alive.delete(id);
  g.dead.push({ id, how, day: g.day });
}

function winner(g) {
  const wolves = aliveWith(g, "wolf").length;
  if (wolves === 0) return "village";
  if (wolves >= g.alive.size - wolves) return "wolves";
  return null;
}

/** Text the game master reads aloud (and everyone sees in auto mode). */
function script(g, api) {
  const names = (ids) => ids.map((id) => api.name(id)).join(", ");
  switch (g.phase) {
    case "reveal":
      return "Mọi người giữ ngón tay trên thẻ để xem vai của mình, nhớ che màn hình. Sói sẽ thấy đồng bọn.";
    case "night1":
      return `Đêm thứ ${g.day}. Trời tối rồi, cả làng đi ngủ… Ai cũng cúi xuống điện thoại, chọn một người và bấm Xác nhận.`;
    case "night2":
      return "Mọi người đọc kết quả đêm nay trên màn hình rồi bấm nút bên dưới.";
    case "dawn":
      return g.dawn.dead.length
        ? `Trời sáng rồi! Đêm qua, ${names(g.dawn.dead)} đã không qua khỏi.`
        : "Trời sáng rồi! Đêm qua cả làng bình yên, không ai chết.";
    case "hunter":
      return `${api.name(g.hunter.id)} là Thợ săn! Trước khi chết, Thợ săn được bắn một người.`;
    case "day":
      return "Cả làng thảo luận: ai là sói? Hết giờ sẽ bỏ phiếu treo cổ.";
    case "vote":
      return g.candidates.length < g.alive.size
        ? `Bỏ phiếu lại giữa: ${names(g.candidates)}.`
        : "Đến giờ bỏ phiếu: chọn người để treo cổ, hoặc bỏ qua.";
    case "verdict":
      if (g.verdict.tie) return `Hoà phiếu giữa ${names(g.verdict.tie)}.`;
      return g.verdict.hanged
        ? `${api.name(g.verdict.hanged)} bị treo cổ, và là ${ROLES[g.roles[g.verdict.hanged]].name}!`
        : "Không ai bị treo cổ hôm nay.";
    case "over":
      return g.winner === "village" ? "Phe Dân làng thắng! Không còn con sói nào." : "Phe Sói thắng! Sói đã áp đảo cả làng.";
    default:
      return "";
  }
}

/* ---------------------------------- phases ---------------------------------- */

/** Enter a phase; in auto mode (and for the hunter's shot) the clock moves the game on. */
function enter(room, api, phase) {
  const g = room.g;
  api.clear(g.timer);
  g.phase = phase;
  g.deadline = MS[phase] ? Date.now() + MS[phase] : null;
  if (g.deadline && (g.mode === "auto" || CLOCKED.has(phase))) g.timer = api.later(() => next(room, api), MS[phase]);
  api.update();
  botPlay(room, api);
}

/* ------------------------------------ bot ------------------------------------ */
// One optional bot per room ("+1 bot" in the lobby), played by the server itself: a wild card.
// It has no screen, so it never receives anything; it acts through the same rules as everyone.

const BOT_NAMES = ["🤖 Bé Bot", "🤖 Bot Lú", "🤖 Bot Tưng", "🤖 Bot Ngáo", "🤖 Bot Lầy"];
const botOf = (room) => [...room.players.values()].find((p) => p.bot) ?? null;
const rnd = (a) => (a.length ? a[randomInt(a.length)] : null);

/** The bot does its part of the phase that just started, after a human-like pause. */
function botPlay(room, api) {
  const g = room.g;
  const bot = botOf(room);
  if (!bot || !g.players.includes(bot.id)) return;
  const id = bot.id;
  const phase = g.phase;
  const day = g.day;
  const act = (type, data) => {
    if (room.g !== g || g.phase !== phase || g.day !== day) return null; // moved on already
    return ww.action(room, id, type, data ?? {}, api);
  };
  const later = (lo, hi, fn) => api.later(fn, Math.round((lo + randomInt(hi - lo)) * SCALE));
  const r = g.roles[id];
  const others = () => [...g.alive].filter((x) => x !== id);

  if (phase === "hunter" && g.hunter?.id === id) return later(2000, 6000, () => act("shoot", { target: rnd(others()) }));
  if (!g.alive.has(id)) return;

  if (phase === "night1") {
    later(2000, 8000, () => {
      let pool = others();
      if (r === "wolf") {
        // follow the pack if a wolf already chose
        const pack = aliveWith(g, "wolf")
          .map((w) => g.night.picks[w])
          .filter(Boolean);
        pool = pack.length ? pack : pool.filter((x) => g.roles[x] !== "wolf");
      }
      if (r === "seer") {
        const known = new Set(g.seerLog.map((s) => s.target));
        pool = pool.filter((x) => !known.has(x)).length ? pool.filter((x) => !known.has(x)) : pool;
      }
      if (r === "guard") pool = [...g.alive].filter((x) => x !== g.lastGuard);
      if (act("pick", { target: rnd(pool) })?.ok) later(500, 2500, () => act("confirm"));
    });
  } else if (phase === "night2") {
    later(2000, 7000, () => {
      if (r === "witch") {
        const n = g.night;
        const save = !!n.wolfTarget && g.potions.heal && (n.wolfTarget === id || randomInt(2) === 0);
        const poison = g.potions.poison && randomInt(5) === 0 ? rnd(others()) : null;
        act("witch", { save, poison });
      }
      act("seen");
    });
  } else if (phase === "vote") {
    later(3000, 20000, () => {
      const cands = g.candidates.filter((x) => x !== id);
      // the seer votes a wolf it found; a wolf never votes a fellow wolf
      const found = r === "seer" ? g.seerLog.filter((s) => s.wolf && cands.includes(s.target)).map((s) => s.target) : [];
      let pool = found.length ? found : cands;
      if (r === "wolf") pool = pool.filter((x) => g.roles[x] !== "wolf");
      act("vote", { target: randomInt(8) === 0 || !pool.length ? "skip" : rnd(pool) });
    });
  }
}

function startNight(room, api) {
  const g = room.g;
  g.night = { picks: {}, confirmed: new Set(), seen: new Set(), witch: { save: false, poison: null }, wolfTarget: null };
  enter(room, api, "night1");
}

/** Wolves' choice and the seer's answer are fixed at the end of step 1. */
function endStep1(room, api) {
  const g = room.g;
  const n = g.night;
  const wolves = aliveWith(g, "wolf");
  const { top } = tally(wolves.map((w) => n.picks[w]));
  n.wolfTarget = top.length ? top[randomInt(top.length)] : null;
  for (const s of aliveWith(g, "seer")) {
    const t = n.picks[s];
    if (t) g.seerLog.push({ day: g.day, target: t, wolf: g.roles[t] === "wolf" });
  }
  enter(room, api, "night2");
}

function endNight(room, api) {
  const g = room.g;
  const n = g.night;
  const guard = aliveWith(g, "guard")[0];
  const guarded = guard ? (n.picks[guard] ?? null) : null;
  const witch = aliveWith(g, "witch")[0];
  const dead = [];
  if (n.wolfTarget) {
    const saved = witch && n.witch.save && g.potions.heal;
    if (saved) g.potions.heal = false;
    if (n.wolfTarget !== guarded && !saved) dead.push([n.wolfTarget, "wolf"]);
  }
  if (witch && n.witch.poison && g.potions.poison && g.alive.has(n.witch.poison)) {
    g.potions.poison = false;
    if (!dead.some(([id]) => id === n.witch.poison)) dead.push([n.witch.poison, "poison"]);
  }
  g.lastGuard = guarded;
  for (const [id, how] of dead) kill(g, id, how);
  // anonymous hint: who the villagers suspected most (no name on a tie)
  const villagers = [...g.alive, ...dead.map(([id]) => id)].filter((id) => ["villager", "hunter", "witch"].includes(g.roles[id]));
  const { top } = tally(villagers.map((v) => n.picks[v]));
  g.dawn = { dead: dead.map(([id]) => id), suspect: top.length === 1 ? top[0] : null };
  g.hunter = pendingHunter(g, dead, "dawn");
  enter(room, api, "dawn");
}

/** A hunter who just died (not by poison) gets a shot. */
function pendingHunter(g, dead, after) {
  const h = dead.find(([id, how]) => g.roles[id] === "hunter" && how !== "poison");
  return h ? { id: h[0], after, shot: null } : null;
}

function startVote(room, api, candidates) {
  const g = room.g;
  g.votes = {};
  g.candidates = candidates ?? [...g.alive];
  enter(room, api, "vote");
}

function endVote(room, api) {
  const g = room.g;
  const values = Object.values(g.votes);
  const skips = values.filter((v) => v === "skip").length;
  const { max, top } = tally(values.filter((v) => v !== "skip"));
  g.verdict = { hanged: null, tie: null, counts: tally(values).counts };
  if (max > 0 && max > skips) {
    if (top.length === 1) {
      g.verdict.hanged = top[0];
      kill(g, top[0], "vote");
    } else if (g.mode === "gm") g.verdict.tie = top; // the game master decides
  }
  g.hunter = g.verdict.hanged ? pendingHunter(g, [[g.verdict.hanged, "vote"]], "verdict") : null;
  enter(room, api, "verdict");
}

/** After someone died: game over, or the hunter's shot, or carry on. */
function afterDeaths(room, api, then) {
  const g = room.g;
  const w = winner(g);
  if (w) return finish(room, api, w);
  if (g.hunter && !g.hunter.shot && g.hunter.done !== true) return enter(room, api, "hunter");
  then();
}

function finish(room, api, w) {
  const g = room.g;
  g.winner = w;
  g.phase = "over";
  g.deadline = null;
  api.end();
}

/** Move the game on from the current phase (clock, or the game master). */
function next(room, api) {
  const g = room.g;
  switch (g.phase) {
    case "reveal":
      return startNight(room, api);
    case "night1":
      return endStep1(room, api);
    case "night2":
      return endNight(room, api);
    case "dawn":
      return afterDeaths(room, api, () => enter(room, api, "day"));
    case "hunter": {
      g.hunter.done = true;
      const after = g.hunter.after;
      const w = winner(g);
      if (w) return finish(room, api, w);
      return after === "dawn" ? enter(room, api, "day") : nextNight(room, api);
    }
    case "day":
      return startVote(room, api);
    case "vote":
      return endVote(room, api);
    case "verdict":
      if (g.verdict.tie) return; // waiting for the game master
      return afterDeaths(room, api, () => nextNight(room, api));
  }
}

function nextNight(room, api) {
  room.g.day++;
  startNight(room, api);
}

/* ----------------------------------- view ----------------------------------- */

/** What one person may see. */
function view(room, uid) {
  const g = room.g;
  const isGm = g.mode === "gm" && uid === g.gmId;
  const playing = g.players.includes(uid);
  const myRole = playing ? g.roles[uid] : null;
  const alive = g.alive.has(uid);
  const seeAll = isGm || g.phase === "over" || (playing && !alive);
  const n = g.night;
  const fake = { name: (id) => room.players.get(id)?.name ?? "?" };

  // roles this person knows: all (GM, dead, game over), or their own + fellow wolves + the dead
  const roles = {};
  for (const id of g.players) {
    if (seeAll || id === uid || (myRole === "wolf" && g.roles[id] === "wolf") || !g.alive.has(id)) roles[id] = g.roles[id];
  }

  const v = {
    mode: g.mode,
    gmId: g.gmId,
    phase: g.phase,
    day: g.day,
    left: g.deadline ? Math.max(0, g.deadline - Date.now()) : null,
    auto: g.mode === "auto" || CLOCKED.has(g.phase), // the clock moves the game on
    gmGone: g.gmGoneAt ? Date.now() - g.gmGoneAt : null, // the game master dropped out (ms ago)
    gmGoneMs: GM_GONE_MS,
    players: g.players,
    alive: [...g.alive],
    dead: g.dead,
    roles,
    me: { isGm, playing, role: myRole, alive },
    script: isGm || g.mode === "auto" ? script(g, fake) : null,
    winner: g.winner ?? null,
    potions: myRole === "witch" || isGm ? g.potions : null,
    lastGuard: myRole === "guard" || isGm ? g.lastGuard : null,
    seerLog: myRole === "seer" || isGm ? g.seerLog : null,
  };

  if (g.phase === "night1" || g.phase === "night2") {
    v.night = {
      myPick: n.picks[uid] ?? null,
      confirmed: n.confirmed.has(uid),
      seen: n.seen.has(uid),
    };
    if (myRole === "wolf" || isGm) v.night.wolfPicks = Object.fromEntries(aliveWith(g, "wolf").map((w) => [w, n.picks[w] ?? null]));
    if (g.phase === "night2" && alive && playing) v.night.result = nightResult(g, uid, fake);
    if (g.phase === "night2" && myRole === "witch" && alive) {
      v.night.witch = {
        victim: n.wolfTarget,
        save: n.witch.save,
        poison: n.witch.poison,
        canHeal: g.potions.heal,
        canPoison: g.potions.poison,
      };
    }
    if (isGm) {
      v.night.picks = n.picks;
      v.night.wolfTarget = n.wolfTarget;
      v.night.witchChoice = n.witch;
      v.night.done = g.phase === "night1" ? n.confirmed.size : n.seen.size;
      v.night.total = g.alive.size;
    }
  }
  if (g.phase === "dawn" || g.phase === "day" || g.phase === "vote" || g.phase === "verdict" || g.phase === "hunter") {
    v.dawn = g.dawn;
  }
  if (g.phase === "vote" || g.phase === "verdict") {
    v.votes = g.votes; // open vote: everyone sees who voted for whom
    v.candidates = g.candidates;
  }
  if (g.phase === "verdict") v.verdict = g.verdict;
  if (g.phase === "hunter" || g.hunter?.shot) v.hunter = g.hunter;
  return v;
}

/** The one line everyone reads at night, step 2. */
function nightResult(g, uid, api) {
  const n = g.night;
  const r = g.roles[uid];
  const pick = n.picks[uid];
  if (r === "wolf") return n.wolfTarget ? `🐺 Cả bầy chọn cắn ${api.name(n.wolfTarget)}` : "🐺 Cả bầy chưa chọn ai, đêm nay không cắn";
  if (r === "seer") {
    if (!pick) return "🔮 Đêm nay bạn chưa soi ai";
    return g.roles[pick] === "wolf" ? `🔮 ${api.name(pick)} LÀ SÓI!` : `🔮 ${api.name(pick)} không phải sói`;
  }
  if (r === "guard") return pick ? `🛡️ Đêm nay bạn che cho ${api.name(pick)}` : "🛡️ Đêm nay bạn chưa che ai";
  if (r === "witch") return n.wolfTarget ? `🧪 Sói vừa cắn ${api.name(n.wolfTarget)}` : "🧪 Đêm nay sói không cắn ai";
  return pick ? `👁 Bạn đã ghi nhận nghi ngờ ${api.name(pick)}` : "👁 Bạn chưa nghi ngờ ai";
}

/* ---------------------------------- module ---------------------------------- */

const ww = {
  id: "werewolf",
  min: MIN_PLAYERS,
  max: MAX_PLAYERS + 1, // + the game master

  defaultConfig: (room) => ({ mode: "gm", gmId: null, custom: false, counts: autoCounts(MIN_PLAYERS) }),

  /** Keep the game master valid when people come and go in the lobby. */
  onLobby(room) {
    const c = room.config;
    if (c.gmId && !room.players.has(c.gmId)) c.gmId = null;
  },

  lobbyView(room) {
    const c = room.config;
    const gmId = c.mode === "gm" ? (c.gmId ?? room.hostId) : null;
    const n = connected(room).filter((id) => id !== gmId).length;
    const counts = c.custom ? c.counts : autoCounts(n);
    return { mode: c.mode, gmId, custom: c.custom, counts, players: n, problem: n >= MIN_PLAYERS ? countsProblem(counts, n) : null };
  },

  configure(room, data) {
    const c = room.config;
    if (data.mode !== undefined) {
      if (!["gm", "auto"].includes(data.mode)) return "Chế độ không hợp lệ";
      c.mode = data.mode;
    }
    if (data.bot === true) {
      if (botOf(room)) return "Mỗi ván chỉ được 1 bot thôi";
      if (room.players.size >= ww.max) return "Phòng đã đủ người";
      const id = `bot-${room.code}`;
      room.players.set(id, { id, name: rnd(BOT_NAMES), avatarUrl: "", socketId: null, connected: true, bot: true });
    }
    if (data.bot === false) {
      const b = botOf(room);
      if (b) room.players.delete(b.id);
    }
    if (data.gmId !== undefined) {
      if (!room.players.has(String(data.gmId))) return "Người này không ở trong phòng";
      if (room.players.get(String(data.gmId)).bot) return "Bot không làm quản trò được";
      c.gmId = String(data.gmId);
    }
    if (data.custom !== undefined) {
      c.custom = !!data.custom;
      if (c.custom) c.counts = { ...autoCounts(seats({ ...room, config: { ...c, gmId: c.gmId ?? room.hostId } }).length) };
    }
    if (data.counts && typeof data.counts === "object") {
      for (const r of SPECIALS) {
        const v = Number(data.counts[r] ?? c.counts[r]);
        if (!Number.isInteger(v) || v < 0 || v > (r === "wolf" ? 5 : 1)) return "Số lượng vai không hợp lệ";
        c.counts[r] = v;
      }
      c.custom = true;
    }
    return null;
  },

  canStart(room) {
    const c = room.config;
    if (c.mode === "gm") {
      c.gmId ??= room.hostId;
      if (!room.players.get(c.gmId)?.connected) return "Quản trò đang không ở trong phòng";
    }
    const n = seats(room).length;
    if (n < MIN_PLAYERS) return `Cần ít nhất ${MIN_PLAYERS} người chơi${c.mode === "gm" ? " (không tính quản trò)" : ""}`;
    if (n > MAX_PLAYERS) return `Tối đa ${MAX_PLAYERS} người chơi`;
    return countsProblem(countsFor(room), n);
  },

  start(room, api) {
    const c = room.config;
    const players = shuffle(seats(room));
    const counts = countsFor(room);
    const deck = [];
    for (const r of SPECIALS) for (let i = 0; i < counts[r]; i++) deck.push(r);
    while (deck.length < players.length) deck.push("villager");
    const dealt = shuffle(deck);
    room.g = {
      mode: c.mode,
      gmId: c.mode === "gm" ? c.gmId : null,
      players,
      roles: Object.fromEntries(players.map((id, i) => [id, dealt[i]])),
      alive: new Set(players),
      dead: [],
      day: 1,
      potions: { heal: true, poison: true },
      lastGuard: null,
      seerLog: [],
      night: null,
      dawn: { dead: [], suspect: null },
      votes: {},
      candidates: [],
      verdict: null,
      hunter: null,
      winner: null,
      timer: null,
      gmGoneAt: null,
    };
    enter(room, api, "reveal");
  },

  action(room, uid, type, data, api) {
    const g = room.g;
    const isGm = g.mode === "gm" && uid === g.gmId;

    // ---- game master ----
    if (type.startsWith("gm:")) {
      if (!isGm) return { error: "Chỉ quản trò làm được" };
      if (type === "gm:next") {
        if (CLOCKED.has(g.phase)) return { error: "Pha này chạy theo đồng hồ" };
        if (g.phase === "verdict" && g.verdict.tie) return { error: "Chọn cách xử hoà phiếu trước" };
        next(room, api);
        return { ok: true };
      }
      if (type === "gm:extend") {
        if (!g.deadline || CLOCKED.has(g.phase)) return { error: "Không gia hạn pha này được" };
        g.deadline += EXTEND_MS;
        api.update();
        return { ok: true };
      }
      if (type === "gm:tie") {
        if (g.phase !== "verdict" || !g.verdict.tie) return { error: "Không có hoà phiếu" };
        if (data.choice === "revote") return (startVote(room, api, g.verdict.tie), { ok: true });
        g.verdict.tie = null;
        api.update();
        return { ok: true };
      }
      return { error: "?" };
    }

    // ---- host: the game master is gone for good, carry on without them ----
    if (type === "auto") {
      if (uid !== room.hostId) return { error: "Chỉ chủ phòng làm được" };
      if (g.mode !== "gm" || !g.gmGoneAt || Date.now() - g.gmGoneAt < GM_GONE_MS) return { error: "Chưa thể chuyển" };
      g.mode = "auto";
      g.gmGoneAt = null;
      if (g.deadline && !CLOCKED.has(g.phase)) {
        g.deadline = Math.max(g.deadline, Date.now() + 10_000);
        api.clear(g.timer);
        g.timer = api.later(() => next(room, api), g.deadline - Date.now());
      }
      if (g.phase === "verdict" && g.verdict.tie) g.verdict.tie = null;
      api.update();
      return { ok: true };
    }

    // ---- the dead hunter's last shot ----
    const target = data.target === undefined || data.target === null ? null : String(data.target);
    if (type === "shoot" && g.phase === "hunter" && g.hunter?.id === uid && !g.hunter.shot) {
      if (!target || !g.alive.has(target) || target === uid) return { error: "Không bắn người này được" };
      g.hunter.shot = target;
      kill(g, target, "shot");
      api.toRoom("shot", { hunterId: uid, targetId: target });
      next(room, api);
      return { ok: true };
    }

    // ---- players ----
    if (!g.alive.has(uid)) return { error: "Bạn đã chết, chỉ xem thôi" };
    const r = g.roles[uid];
    const n = g.night;

    if (type === "pick" && g.phase === "night1") {
      if (n.confirmed.has(uid)) return { error: "Bạn đã xác nhận rồi" };
      if (target !== null) {
        if (!g.alive.has(target)) return { error: "Người này không còn" };
        if (r === "wolf" && g.roles[target] === "wolf") return { error: "Không cắn đồng bọn được" };
        if (r === "guard" && target === g.lastGuard) return { error: "Không che cùng một người 2 đêm liền" };
        if (r !== "guard" && target === uid) return { error: "Không chọn chính mình được" };
      }
      n.picks[uid] = target;
      api.update();
      return { ok: true };
    }
    if (type === "confirm" && g.phase === "night1") {
      if (!n.picks[uid]) return { error: "Chọn một người trước" };
      n.confirmed.add(uid);
      api.update();
      return { ok: true };
    }
    if (type === "witch" && g.phase === "night2" && r === "witch") {
      if (n.seen.has(uid)) return { error: "Bạn đã xác nhận rồi" };
      const save = !!data.save && g.potions.heal && !!n.wolfTarget;
      const poison = data.poison ? String(data.poison) : null;
      if (poison && (!g.potions.poison || !g.alive.has(poison) || poison === uid)) return { error: "Không đầu độc người này được" };
      n.witch = { save, poison };
      api.update();
      return { ok: true };
    }
    if (type === "seen" && g.phase === "night2") {
      n.seen.add(uid);
      api.update();
      return { ok: true };
    }
    if (type === "vote" && g.phase === "vote") {
      if (target !== "skip" && !g.candidates.includes(target)) return { error: "Không bầu người này được" };
      g.votes[uid] = target;
      // everyone has voted: in auto mode, close the vote now (open vote, nothing to hide)
      if (g.mode === "auto" && [...g.alive].every((id) => g.votes[id])) {
        api.update();
        api.clear(g.timer);
        g.timer = api.later(() => next(room, api), 1500 * SCALE);
        return { ok: true };
      }
      api.update();
      return { ok: true };
    }
    return { error: "Chưa tới lúc làm việc này" };
  },

  // The game waits for a game master who dropped out (their phases have no clock);
  // after GM_GONE_MS the host may switch to auto.
  playerLeft(room, uid, api) {
    const g = room.g;
    if (g?.mode === "gm" && uid === g.gmId) {
      g.gmGoneAt = Date.now();
      api.later(() => api.update(), GM_GONE_MS + 500); // show the host the button
    }
  },
  playerBack(room, uid) {
    if (room.g?.gmId === uid) room.g.gmGoneAt = null;
  },

  view,
};

export default ww;
