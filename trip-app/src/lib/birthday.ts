/**
 * Birthdays: day + month required, year optional.
 * Stored as ISO "YYYY-MM-DD", or "--MM-DD" (ISO 8601 form for a date without year).
 * Typed by users as "dd/mm" or "dd/mm/yyyy".
 */

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; // Feb 29 ok without a year

function isLeap(y: number) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/** "20/5" | "20/05/1995" → "--05-20" | "1995-05-20"; null if invalid. */
export function parseBirthday(input: string): string | null {
  const m = input.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = m[3] ? Number(m[3]) : null;
  if (month < 1 || month > 12 || day < 1) return null;
  const max = month === 2 && year !== null && !isLeap(year) ? 28 : DAYS_IN_MONTH[month - 1];
  if (day > max) return null;
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  if (year === null) return `--${mm}-${dd}`;
  const iso = `${year}-${mm}-${dd}`;
  if (year < 1900 || iso > new Date().toISOString().slice(0, 10)) return null;
  return iso;
}

/** Stored value → "dd/mm/yyyy" or "dd/mm" (for display and for prefilling the input). */
export function birthdayToText(stored: string): string {
  const full = stored.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (full) return `${full[3]}/${full[2]}/${full[1]}`;
  const noYear = stored.match(/^--(\d{2})-(\d{2})$/);
  if (noYear) return `${noYear[2]}/${noYear[1]}`;
  return "";
}

/** Format progressively while typing digits: "2005" → "20/05", "20051995" → "20/05/1995". */
export function maskBirthday(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** Stored value → { month, day } (1-based), with or without a year; null if unset/invalid. */
export function birthdayMonthDay(stored: string): { month: number; day: number } | null {
  const m = stored.match(/^(?:\d{4}|-)-(\d{2})-(\d{2})$/);
  return m ? { month: Number(m[1]), day: Number(m[2]) } : null;
}

/** Current month (1–12) in Vietnam time, so the server's UTC clock doesn't shift month boundaries. */
export function currentMonthVN(): number {
  return Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()));
}
