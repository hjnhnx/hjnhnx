import { birthdayToText } from "./birthday";

/** Birthday for display: "20/05/1995", or "20/05" when the year is unknown; else "Chưa rõ". */
export function formatDate(stored: string) {
  return birthdayToText(stored ?? "") || "Chưa rõ";
}

/** "2026-01" → "Tháng 1/2026". */
export function formatMonth(ym: string) {
  const [y, m] = ym.split("-");
  return y && m ? `Tháng ${Number(m)}/${y}` : "";
}

/** Vietnamese name sort/search: compare without diacritics, case-insensitive. */
export function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** "2026-03-12","2026-03-15" → "12/03 – 15/03/2026"; one day → "12/03/2026". */
export function formatDateRange(start: string, end: string) {
  if (!start) return "";
  const y1 = start.slice(0, 4);
  if (!end || end === start) return `${dm(start)}/${y1}`;
  const y2 = end.slice(0, 4);
  return y1 === y2 ? `${dm(start)} – ${dm(end)}/${y2}` : `${dm(start)}/${y1} – ${dm(end)}/${y2}`;
}

/** Today as "YYYY-MM-DD" in Vietnam time (server clocks run in UTC). */
export function todayVN() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

/** 1250000 → "1.250.000đ" */
export function formatVND(n: number) {
  return `${Math.round(n).toLocaleString("vi-VN")}đ`;
}

/** Digits typed in a money field → "1.250.000" (no currency sign). */
export function groupDigits(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 10);
  return d ? Number(d).toLocaleString("vi-VN") : "";
}
