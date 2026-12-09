import { fold } from "./format";

/** "  Ba   Vì " → "ba vi": how wish places are matched. */
export function placeKey(place: string) {
  return fold(place)
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Does a typed place look like an existing one? Same key, one contains the other
 * ("lang son" ~ "lang son cao loc"), or they share a word of 3+ letters other than
 * common filler ("ba vi" ~ "vuon quoc gia ba vi").
 */
export function looksLike(typed: string, key: string) {
  const a = placeKey(typed);
  if (a.length < 2 || !key) return false;
  if (a === key || key.includes(a) || a.includes(key)) return true;
  const [as, ks] = [a.replace(/ /g, ""), key.replace(/ /g, "")]; // "sapa" ~ "sa pa"
  if (as.length >= 3 && (ks.includes(as) || as.includes(ks))) return true;
  const FILLER = new Set(["nui", "deo", "ho", "thac", "bien", "dao", "tinh", "thanh", "pho", "quoc", "gia", "vuon", "ban", "xa", "huyen"]);
  const words = (s: string) => s.split(" ").filter((w) => w.length >= 3 && !FILLER.has(w));
  const kw = new Set(words(key));
  return words(a).some((w) => kw.has(w));
}

/*
 * "Cuối tuần này cậu muốn đi đâu?" is for suggesting places, not for saying no:
 * answers with these words are refused so the list stays upbeat.
 * - Single words (and a few phrases) are matched WITH diacritics, as whole words: without them they
 *   clash with place names ("bận"→"ban" ~ Bản Giốc, "đéo"→"deo" ~ Đèo, "ngủ"→"ngu" ~ Ngũ Hành Sơn).
 * - Phrases are matched with or without diacritics ("khong di" = "không đi").
 */
const NEGATIVE_WORDS = [
  "bận",
  "bậnn",
  "kẹt",
  "mệt",
  "lười",
  "chán",
  "ốm",
  "đéo",
  "đếch",
  "méo",
  "hông",
  "khum",
  "thôi",
  "tuỳ",
  "tùy",
  "trông nhà",
  "trông con", // exact only: "trong nha" ~ Trong Nhà Đá
  "pass",
  "skip",
  "busy",
  "nope",
  "dm",
  "đm",
  "vcl",
  "vkl",
  "vl",
  "clm",
  "cmn",
];
const NEGATIVE_PHRASES = [
  // asked for
  "ở nhà",
  "không đi",
  "không tham gia",
  // ways of saying no / can't
  "ko đi",
  "k đi",
  "kh đi",
  "hông đi",
  "khum đi",
  "chả đi",
  "chẳng đi",
  "chưa đi được",
  "không đi được",
  "ko tham gia",
  "k tham gia",
  "không muốn",
  "ko muốn",
  "không rảnh",
  "ko rảnh",
  "hết rảnh",
  "nằm nhà",
  "ngủ nhà",
  "về nhà",
  "vợ không cho",
  "vợ ko cho",
  "người yêu không cho",
  "đi làm",
  "tăng ca",
  "trực ca",
  "có việc",
  "bận việc",
  "bận rồi",
  "hết tiền",
  "không có tiền",
  "ko có tiền",
  "cháy túi",
  "viêm màng túi",
  "không biết",
  "ko biết",
  "đâu cũng được",
  "sao cũng được",
  "nghỉ ở nhà",
  "ngủ cả ngày",
  "nằm ngủ",
  "chán đời",
  "chán lắm",
  "mệt lắm",
];

const words = (s: string) =>
  ` ${s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;
const NEG_WORDS = NEGATIVE_WORDS.map((w) => words(w));
const NEG_PHRASES = NEGATIVE_PHRASES.flatMap((p) => [words(p), ` ${placeKey(p)} `]);

/** The negative word/phrase found in an answer, or null if it reads like a place. */
export function negativeAnswer(text: string): string | null {
  const exact = words(text);
  const folded = ` ${placeKey(text)} `;
  const hit = NEG_WORDS.find((w) => exact.includes(w)) ?? NEG_PHRASES.find((p) => exact.includes(p) || folded.includes(p));
  return hit ? hit.trim() : null;
}

export const NEGATIVE_HINT = "Câu này để rủ nhau đi chơi thôi 😄 Hãy gợi ý một điểm đến nhé!";
