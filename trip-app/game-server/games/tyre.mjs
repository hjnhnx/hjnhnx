// "Chuyền lốp": hot potato with a tyre about to burst.
// Each round the tyre (said to be some group member's) bursts at a moment only the server knows.
// Whoever holds it answers a quick question, and it goes on by itself to someone at random. Burst in your hands = out;
// the last one standing wins. Results go to the app as game "bomb" (its first name).

import { randomInt, randomUUID } from "node:crypto";

const FUSE_MIN_MS = 15_000;
const FUSE_MAX_MS = 40_000;
const WRONG_LOCK_MS = 2_000;
const PASS_GRACE_MS = 3_000; // a tyre just passed on never bursts sooner than this
const BETWEEN_ROUNDS_MS = 4_000;

/* --------------------------------- questions -------------------------------- */

const COLORS = [
  { name: "ĐỎ", hex: "#ef4444" },
  { name: "XANH LÁ", hex: "#22c55e" },
  { name: "XANH DƯƠNG", hex: "#3b82f6" },
  { name: "VÀNG", hex: "#eab308" },
  { name: "TÍM", hex: "#a855f7" },
  { name: "CAM", hex: "#f97316" },
  { name: "HỒNG", hex: "#ec4899" },
];

const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** A quick question: { q: { id, kind, prompt, color?, options }, answer } (the answer stays here). */
function makeQuestion() {
  const id = randomUUID();
  if (randomInt(2) === 0) {
    // mental maths
    const op = randomInt(3);
    let a, b, answer, prompt;
    if (op === 0) {
      a = randomInt(2, 10);
      b = randomInt(2, 10);
      answer = a * b;
      prompt = `${a} × ${b}`;
    } else if (op === 1) {
      a = randomInt(11, 60);
      b = randomInt(11, 40);
      answer = a + b;
      prompt = `${a} + ${b}`;
    } else {
      a = randomInt(30, 99);
      b = randomInt(11, a);
      answer = a - b;
      prompt = `${a} − ${b}`;
    }
    const wrong = new Set();
    while (wrong.size < 3) {
      const w = answer + (randomInt(2) ? 1 : -1) * randomInt(1, 11);
      if (w !== answer && w >= 0) wrong.add(w);
    }
    const options = shuffle([answer, ...wrong].map(String));
    return { q: { id, kind: "math", prompt: `${prompt} = ?`, options }, answer: String(answer) };
  }
  // colour of the ink, not the word
  const [word, ink, ...rest] = shuffle(COLORS);
  const options = shuffle([ink, word, rest[0], rest[1]]).map((c) => c.name);
  return { q: { id, kind: "color", prompt: word.name, color: ink.hex, options }, answer: ink.name };
}

/* ----------------------------------- game ----------------------------------- */

const connectedIds = (room) => [...room.players.values()].filter((p) => p.connected).map((p) => p.id);
/** Still in the game and online (can hold the tyre). */
const reachable = (room, api) => [...room.g.alive].filter((id) => api.connected(id));

function giveTyre(room, api, userId) {
  const g = room.g;
  const { q, answer } = makeQuestion();
  Object.assign(g, { holderId: userId, question: q, answer, lockedUntil: 0 });
  api.update();
}

/** Lights the fuse: it bursts in `ms`. */
function setFuse(room, api, ms) {
  const g = room.g;
  if (g.fuse) api.clear(g.fuse);
  g.burstAt = Date.now() + ms;
  g.fuse = api.later(() => burst(room, api), ms);
}

/** The tyre goes on to someone else still in (at random); if it was about to burst, it waits a little for them. */
function passOn(room, api, from) {
  const g = room.g;
  const others = reachable(room, api).filter((id) => id !== from);
  if (others.length === 0) return;
  const to = others[randomInt(others.length)];
  if (g.burstAt - Date.now() < PASS_GRACE_MS) setFuse(room, api, PASS_GRACE_MS);
  api.toRoom("passed", { from, to });
  giveTyre(room, api, to);
}

function startRound(room, api) {
  const g = room.g;
  const candidates = reachable(room, api);
  if (candidates.length < 2) return finish(room, api);
  g.phase = "playing";
  g.roundStartedAt = Date.now();
  // whose tyre it is this round: anyone in the group (names sent by the app), for fun
  const pool = room.names?.length ? room.names : [...room.players.values()].map((p) => p.name);
  g.tyreOwner = pool[randomInt(pool.length)];
  g.fuse = null;
  setFuse(room, api, randomInt(FUSE_MIN_MS, FUSE_MAX_MS + 1));
  giveTyre(room, api, candidates[randomInt(candidates.length)]);
}

function burst(room, api) {
  const g = room.g;
  if (g.phase !== "playing") return;
  g.alive.delete(g.holderId);
  g.booms.push(g.holderId);
  api.toRoom("boom", { victimId: g.holderId });
  Object.assign(g, { holderId: null, question: null, answer: null });
  if (g.alive.size <= 1) return finish(room, api);
  g.phase = "between";
  api.update();
  api.later(() => startRound(room, api), BETWEEN_ROUNDS_MS);
}

function finish(room, api) {
  const g = room.g;
  g.winnerId = g.alive.size === 1 ? [...g.alive][0] : null;
  g.phase = "over";
  g.holderId = null;
  api.end();
  if (g.winnerId && g.booms.length > 0) {
    api.report({ game: "bomb", roomCode: room.code, playerIds: g.playerIds, winnerId: g.winnerId, boomIds: g.booms });
  }
}

export default {
  id: "tyre",
  min: 2,
  max: 12,

  canStart(room) {
    return connectedIds(room).length < 2 ? "Cần ít nhất 2 người" : null;
  },

  start(room, api) {
    const ids = connectedIds(room);
    room.g = { phase: "between", alive: new Set(ids), playerIds: ids, booms: [], winnerId: null, holderId: null };
    startRound(room, api);
  },

  action(room, userId, type, data, api) {
    const g = room.g;
    if (g.phase !== "playing" || g.holderId !== userId) return { error: "Lốp không ở tay bạn" };
    if (type === "answer") {
      if (data.questionId !== g.question?.id || Date.now() < g.lockedUntil) return { ok: false };
      if (String(data.choice) === g.answer) {
        passOn(room, api, userId);
        return { correct: true };
      }
      const { q, answer } = makeQuestion();
      Object.assign(g, { lockedUntil: Date.now() + WRONG_LOCK_MS, question: q, answer });
      api.update();
      return { correct: false };
    }
    return { error: "?" };
  },

  playerLeft(room, userId, api) {
    const g = room.g;
    if (g.phase === "over") return;
    if (reachable(room, api).length < 2) {
      api.clear(g.fuse);
      return finish(room, api);
    }
    // the tyre can't sit with someone who's gone: it jumps to someone else
    if (g.phase === "playing" && g.holderId === userId) passOn(room, api, userId);
  },

  view(room, userId) {
    const g = room.g;
    return {
      phase: g.phase,
      holderId: g.holderId,
      roundStartedAt: g.roundStartedAt,
      tyreOwner: g.tyreOwner,
      alive: [...g.alive],
      booms: g.booms,
      winnerId: g.winnerId,
      // only the holder gets the question (and its options), never the answer
      turn: g.phase === "playing" && g.holderId === userId ? { question: g.question, lockedUntil: g.lockedUntil } : null,
    };
  },
};
