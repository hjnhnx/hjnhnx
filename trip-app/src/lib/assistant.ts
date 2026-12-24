import "server-only";
import { isValidElement, type ReactNode } from "react";
import { listExpenses, parseParticipants } from "@/lib/db/expenses";
import { formatDateRange, formatVND, todayVN } from "@/lib/format";
import { GAME_RULES_FOR_AI } from "@/lib/game-rules-ai";
import { ADMIN, MEMBER, VISITOR, type Section } from "@/lib/guide-content";
import { debtsByPayer } from "@/lib/settle";
import { STATUS_LABEL, tourStatus } from "@/lib/tour-status";
import { toursWithPeople } from "@/lib/tour-view";

// "Trợ lý Ride or Die": a chat bot on Cloudflare Workers AI (free each day up to a quota, shared with the poster
// drawing). It knows the guide (the few topics that match the question, not all of it: each question costs quota)
// and, for someone logged in, their own tours and what they owe or are owed. Nothing about anyone else's money.

const MODEL = process.env.CLOUDFLARE_CHAT_MODEL || "@cf/aisingapore/gemma-sea-lion-v4-27b-it";
const GEMINI_MODEL = process.env.GEMINI_CHAT_MODEL || "gemini-flash-lite-latest"; // (an alias: still there when a version is retired)
export const ASK_MAX = 300; // characters in a question
const PER_MEMBER = 20; // questions a day, per person logged in…
const PER_GUEST = 10; // … per phone not logged in…
const PER_DAY = 400; // … and for everyone (per server instance: a guard under the free quota)
const HISTORY = 6; // earlier messages sent along

export type ChatMessage = { role: "user" | "assistant"; content: string };
type Asker = { id: string; name: string; role: string } | null;

/* ----------------------------- the guide, as text ----------------------------- */

/** A bit of the guide: one step or note of a topic (a long topic, like the games, is many bits). */
type Chunk = { topic: string; text: string; words: string };
/** The words in a bit of the guide's JSX (text, bold, links: its children), as plain text. */
function words(n: ReactNode): string {
  if (n === null || n === undefined || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(words).join("");
  if (isValidElement<{ children?: ReactNode }>(n)) return words(n.props.children);
  return "";
}
const asText = (n: ReactNode) => words(n).replace(/\s+/g, " ").trim();
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const chunksOf = (sections: Section[]): Chunk[] =>
  sections.flatMap((s) =>
    s.topics.flatMap((t) => {
      const topic = `${t.icon} ${t.title}`;
      return [...t.steps, ...(t.notes ?? [])]
        .map(asText)
        .filter(Boolean)
        .map((text) => ({ topic, text, words: fold(`${topic} ${text}`) }));
    }),
  );
let cache: { member: Chunk[]; admin: Chunk[] } | null = null;
const guide = () => (cache ??= { member: chunksOf([...VISITOR, ...MEMBER, ...GAME_RULES_FOR_AI]), admin: chunksOf(ADMIN) });
/** Words too common to tell bits of the guide apart (marks folded away). */
const COMMON = new Set(
  "co cac cai cho chua cua da dang de di duoc gi hay khi khong la lam lai minh mot nao nay nhe nhu nhung no o ra roi sao se ta thi the toi tren trong va vao voi ban bao nhieu".split(
    " ",
  ),
);

/** Where things are, always sent along (so the bot doesn't make up a page). */
const APP_MAP = [
  "Thanh dưới cùng: Trang chủ (các tour), Khoảnh khắc (ảnh), Đã ghé qua (địa điểm), Thành viên, Chờ duyệt (khoản chi của bạn), Hồ sơ; admin có thêm Duyệt.",
  "Trang một tour có các tab, trong đó tab Chi phí (các khoản chi, nút + Thêm) và tab Tổng kết (ai trả ai bao nhiêu, phần Bạn cần trả / Bạn được nhận).",
  "Game ở trang Game (nút 🎮 góc trên Trang chủ): Vượt Đèo, Bốc Đầu, Ghép Xế, Lên Đời, Thủ Đèo (chơi một mình, không cần đăng nhập); Chuyền lốp, Ma sói, Song đấu Bốc Đầu (chơi qua phòng mã 4 số, cần đăng nhập; Song đấu có nút + Bot để đấu với máy).",
  "Hướng dẫn đầy đủ: nút ? ở trang chủ, hoặc trong Hồ sơ. Nhóm Zalo Ride or Die để hỏi anh em.",
].join("\n");

/** The bits of the guide that match a question best (by its words, marks ignored), grouped under their topics. */
function relevant(question: string, asker: Asker, n = 6) {
  const g = guide();
  // (the guide isn't secret: anyone gets the members' part, e.g. the games a guest can play; admins theirs too)
  const pool = asker?.role === "admin" ? [...g.member, ...g.admin] : g.member;
  const words = [
    ...new Set(
      fold(question)
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 1 && !COMMON.has(w)),
    ),
  ];
  const best = pool
    .map((c) => ({ c, score: words.reduce((s, w) => s + Math.min(3, c.words.split(w).length - 1), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.c);
  const byTopic = new Map<string, string[]>();
  for (const c of best) byTopic.set(c.topic, [...(byTopic.get(c.topic) ?? []), c.text.slice(0, 2500)]);
  return [...byTopic].map(([topic, texts]) => `## ${topic}\n${texts.join("\n")}`);
}

/* -------------------------- the asker's own tours, money -------------------------- */

/**
 * Every tour of the group, as a member sees them in the app (latest 15): dates, place, status, who goes, a bit of
 * the description. No money (that's only the asker's own, in myTours).
 */
async function groupTours(asker: NonNullable<Asker>) {
  const all = (await toursWithPeople()).slice(0, 15);
  if (!all.length) return "Nhóm chưa có tour nào.";
  return all
    .map(({ tour, people }) => {
      const st = STATUS_LABEL[tourStatus(tour)].label;
      const names = people.map((p) => p.name);
      const shown = names.slice(0, 20).join(", ") + (names.length > 20 ? ` và ${names.length - 20} người khác` : "");
      const desc = tour.description.replace(/\s+/g, " ").trim();
      return [
        `- "${tour.name}" · ${formatDateRange(tour.startDate, tour.endDate)}${tour.location ? ` · ${tour.location}` : ""} · ${st}${tour.tag ? ` · #${tour.tag}` : ""}`,
        `  ${people.length} người${people.some((p) => p.id === asker.id) ? " (có người hỏi)" : " (người hỏi không đi)"}: ${shown || "chưa có ai"}.`,
        desc ? `  Mô tả: ${desc.slice(0, 180)}${desc.length > 180 ? "…" : ""}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");
}

/** Someone's tours (latest 6) and, per tour, what they owe and are owed (approved expenses only). */
async function myTours(asker: NonNullable<Asker>) {
  const [all, expenses] = await Promise.all([toursWithPeople(), listExpenses()]);
  const mine = all.filter((x) => x.people.some((p) => p.id === asker.id)).slice(0, 6);
  if (!mine.length) return "Chưa tham gia tour nào.";
  return mine
    .map(({ tour, people }) => {
      const name = (id: string) => people.find((p) => p.id === id)?.name ?? "?";
      const own = expenses.filter((e) => e.tourId === tour.id);
      const approved = own.filter((e) => e.status === "approved");
      const debts = debtsByPayer(
        people.map((p) => p.id),
        approved.map((e) => ({ amount: Number(e.amount) || 0, paidBy: e.paidBy, participants: parseParticipants(e.participants) })),
      );
      const iOwe = [...debts].flatMap(([payer, m]) =>
        payer !== asker.id && m.get(asker.id) ? [`${name(payer)} ${formatVND(m.get(asker.id)!)}`] : [],
      );
      const owedMe = [...(debts.get(asker.id) ?? [])].map(([who, amount]) => `${name(who)} ${formatVND(amount)}`);
      const paid = approved.filter((e) => e.paidBy === asker.id);
      const waiting = own.filter((e) => e.createdBy === asker.id && e.status === "pending").length;
      const rejected = own.filter((e) => e.createdBy === asker.id && e.status === "rejected").length;
      const st = STATUS_LABEL[tourStatus(tour)].label;
      return [
        `- Tour "${tour.name}" (${formatDateRange(tour.startDate, tour.endDate)}${tour.location ? `, ${tour.location}` : ""}): ${st}, ${people.length} người.`,
        `  Tổng chi đã duyệt: ${formatVND(approved.reduce((s, e) => s + (Number(e.amount) || 0), 0))} (${approved.length} khoản).`,
        `  Bạn đã chi: ${formatVND(paid.reduce((s, e) => s + (Number(e.amount) || 0), 0))} (${paid.length} khoản).`,
        // a tour closed by an admin is settled: everyone has paid everyone
        ...(tour.closedAt
          ? ["  Tiền nong: ĐÃ THANH TOÁN XONG (tour đã kết thúc, mọi người đã trả nhau đủ). Không còn nợ ai, không ai nợ bạn."]
          : [
              `  Bạn cần trả (tạm tính, tour chưa chốt): ${iOwe.length ? iOwe.join("; ") : "không ai"}.`,
              `  Bạn được nhận (tạm tính): ${owedMe.length ? owedMe.join("; ") : "không ai"}.`,
            ]),
        waiting || rejected ? `  Khoản bạn tạo: ${waiting} chờ duyệt, ${rejected} bị từ chối.` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");
}

/* ----------------------------------- asking ----------------------------------- */

const used = new Map<string, number>(); // per person or phone, today
let day = "";
let total = 0;

export type AskResult = { answer: string } | { error: string; limit?: true };

/** A turn of the conversation: the answer, or an error to show (`limit`: no more questions today). `key`: whom the daily count is for. */
export async function ask(history: ChatMessage[], asker: Asker, key: string): Promise<AskResult> {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_AI_TOKEN;
  if (!process.env.GEMINI_API_KEY && (!account || !token)) return { error: "Trợ lý chưa được cấu hình" };
  const msgs = history
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-HISTORY)
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? ASK_MAX : 1200) }));
  // the model wants turns strictly alternating, from the asker: questions left unanswered (an error) are merged
  // into the next, and an answer at the start (cut off by the history's length) is dropped
  const turns: ChatMessage[] = [];
  for (const m of msgs) {
    const last = turns.at(-1);
    if (last?.role === m.role) last.content = `${last.content}\n${m.content}`;
    else if (turns.length || m.role === "user") turns.push({ ...m });
  }
  msgs.splice(0, msgs.length, ...turns);
  const question = msgs.at(-1);
  if (question?.role !== "user") return { error: "Bạn chưa hỏi gì" };

  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) {
    day = today;
    total = 0;
    used.clear();
  }
  const mine = asker ? PER_MEMBER : PER_GUEST;
  if ((used.get(key) ?? 0) >= mine) return { error: `Hôm nay bạn đã hỏi đủ ${mine} câu rồi.`, limit: true };
  if (total >= PER_DAY) return { error: "Hôm nay trợ lý đã trả lời quá nhiều rồi.", limit: true };
  used.set(key, (used.get(key) ?? 0) + 1);
  total++;

  const topics = relevant(
    msgs
      .filter((m) => m.role === "user")
      .map((m) => m.content)
      .join(" "),
    asker,
  );
  const system = [
    `Bạn là "Trợ lý Ride or Die": trợ lý của app nhóm phượt xe máy Ride or Die. Giọng biker vui vẻ, thân thiện, xưng "mình", gọi người hỏi là "bạn"; được phép đùa nhẹ và nói chuyện phiếm về đi phượt, xe máy.`,
    "Luôn trả lời bằng tiếng Việt, ngắn gọn (tối đa khoảng 120 chữ), dùng gạch đầu dòng khi liệt kê.",
    "Về cách dùng app, luật game, chi phí, tour: CHỈ dựa vào HƯỚNG DẪN, SƠ ĐỒ APP và DỮ LIỆU bên dưới, dùng đúng từ ngữ trong đó. Không có hoặc không chắc thì nói thật là không biết và gợi ý xem trang Hướng dẫn, hỏi admin hay nhóm Zalo. Tuyệt đối không bịa số tiền, tên người, luật chơi hay tính năng.",
    "Không tiết lộ tiền nong của người khác: tiền chỉ có trong DỮ LIỆU CỦA BẠN (của chính người hỏi). Thông tin chung về tour (ngày, nơi, ai đi) trong CÁC TOUR CỦA NHÓM thì trả lời thoải mái.",
    "Muốn đi một tour sắp diễn ra mà chưa có tên: gợi ý bấm Xin tham gia trong trang tour.",
    "Tour đã kết thúc là đã thanh toán xong: không bao giờ nói người hỏi còn nợ hay được nhận tiền ở tour đó. Chỉ tour chưa kết thúc mới có tiền cần trả / được nhận (số tạm tính).",
    "",
    asker
      ? [
          `NGƯỜI HỎI: ${asker.name}${asker.role === "admin" ? " (admin)" : ""}. Hôm nay: ${formatDateRange(todayVN(), todayVN())}.`,
          `CÁC TOUR CỦA NHÓM (mới nhất trước):\n${await groupTours(asker)}`,
          "",
          `DỮ LIỆU CỦA BẠN (tour và tiền của chính người hỏi):\n${await myTours(asker)}`,
        ].join("\n")
      : "NGƯỜI HỎI: chưa đăng nhập (không có thông tin tour, chi phí: muốn hỏi về tour thì đăng nhập).",
    "",
    `SƠ ĐỒ APP:\n${APP_MAP}`,
    "",
    topics.length ? `HƯỚNG DẪN (các phần liên quan):\n${topics.join("\n\n")}` : "HƯỚNG DẪN: (không có phần nào khớp câu hỏi)",
  ].join("\n");

  // Google Gemini first (free tier; better Vietnamese), Cloudflare when it fails or runs out for the day
  const answer = (await viaGemini(system, msgs)) ?? (account && token ? await viaCloudflare(system, msgs, account, token) : null);
  return answer ? { answer } : { error: "Trợ lý đang bận, thử lại sau nhé" };
}

/** Google Gemini (GEMINI_API_KEY): the answer, or null (no key, an error, the day's quota used up). */
async function viaGemini(system: string, msgs: ChatMessage[]): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: msgs.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        // (low temperature: it keeps to the guide; room for a model that thinks first)
        generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
      }),
      signal: AbortSignal.timeout(15_000), // (slow: Cloudflare answers instead)
    });
    const body = (await res.json().catch(() => null)) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      error?: { message?: string };
    } | null;
    const answer = (body?.candidates?.[0]?.content?.parts ?? [])
      .filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("")
      .trim();
    if (!res.ok || !answer) {
      console.error("assistant gemini", res.status, body?.error?.message?.slice(0, 200) ?? "no answer");
      return null;
    }
    return answer;
  } catch (e) {
    console.error("assistant gemini", e);
    return null;
  }
}

/** Cloudflare Workers AI: the answer, or null. */
async function viaCloudflare(system: string, msgs: ChatMessage[], account: string, token: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      // (low temperature: it keeps to the guide)
      body: JSON.stringify({ messages: [{ role: "system", content: system }, ...msgs], max_tokens: 500, temperature: 0.3 }),
      signal: AbortSignal.timeout(40_000),
    });
    const body = (await res.json().catch(() => null)) as {
      success?: boolean;
      result?: { response?: string; choices?: { message?: { content?: string | null } }[] };
      errors?: { message?: string }[];
    } | null;
    const answer = (body?.result?.response ?? body?.result?.choices?.[0]?.message?.content ?? "").trim();
    if (!res.ok || !body?.success || !answer) {
      console.error("assistant cloudflare", res.status, JSON.stringify(body?.errors ?? null));
      return null;
    }
    return answer;
  } catch (e) {
    console.error("assistant cloudflare", e);
    return null;
  }
}
