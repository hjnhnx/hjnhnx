import "server-only";
import { unstable_cache, updateTag, revalidateTag } from "next/cache";
import { getSheetsClient } from "./db/client";
import { SCHEMA } from "./db/schema";

/*
 * Daily backup of the whole database sheet into a second Google Sheet owned by the
 * group owner (BACKUP_SHEET_ID, shared with the service account as Editor).
 * Each backup copies every table tab as "<YYYY-MM-DD HH:mm> · <Table>"; only the
 * KEEP newest backups are kept. An "Info" tab says when the last one ran.
 * The service account has no Drive storage of its own, so it never creates files:
 * it only adds tabs to the owner's file.
 */

const KEEP = 3;
const INFO = "Info";
const TABLES = Object.keys(SCHEMA);
const STAMP = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}) · /;
const TAG = "backup-status";

export const backupConfigured = () => !!process.env.BACKUP_SHEET_ID;

/** "2026-12-08 08:00" in Vietnam time. */
function stampNow() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

type Tab = { sheetId: number; title: string };

async function tabsOf(spreadsheetId: string): Promise<Tab[]> {
  const { api } = getSheetsClient();
  const r = await api.spreadsheets.get({ spreadsheetId, fields: "sheets.properties(sheetId,title)" });
  return (r.data.sheets ?? []).map((s) => ({ sheetId: s.properties!.sheetId!, title: s.properties!.title! }));
}

/** Run one backup now. Returns the stamp and how many tables were copied. */
export async function runBackup(opts: { stamp?: string } = {}) {
  const target = process.env.BACKUP_SHEET_ID;
  if (!target) throw new Error("Chưa cấu hình BACKUP_SHEET_ID");
  const { api, spreadsheetId: source } = getSheetsClient();
  const stamp = opts.stamp ?? stampNow();

  // 1. Copy every table tab of the main sheet (values + headers) into the backup file.
  const sourceTabs = (await tabsOf(source)).filter((t) => TABLES.includes(t.title));
  const copies: { sheetId: number; title: string }[] = [];
  for (const t of sourceTabs) {
    const r = await api.spreadsheets.sheets.copyTo({
      spreadsheetId: source,
      sheetId: t.sheetId,
      requestBody: { destinationSpreadsheetId: target },
    });
    copies.push({ sheetId: r.data.sheetId!, title: `${stamp} · ${t.title}` });
  }

  // 2. Name the copies, newest first; drop older backups beyond KEEP; keep an Info tab.
  const existing = await tabsOf(target);
  const fresh = new Set(copies.map((c) => c.sheetId));
  const old = existing.filter((t) => !fresh.has(t.sheetId));
  const stamps = [...new Set(old.map((t) => t.title.match(STAMP)?.[1]).filter(Boolean) as string[])]
    .filter((s) => s !== stamp) // a second run in the same minute replaces that backup
    .sort()
    .reverse();
  const keepStamps = new Set(stamps.slice(0, KEEP - 1));
  const info = old.find((t) => t.title === INFO);
  const toDelete = old.filter((t) => {
    const s = t.title.match(STAMP)?.[1];
    if (s) return !keepStamps.has(s); // an older backup beyond KEEP
    // First run only: the empty starter tab of a new file. Any other tab is left alone.
    return !info && /^(Sheet|Trang tính)\s*1$/i.test(t.title);
  });

  const requests: object[] = [];
  // The file must always keep one tab: create Info before deleting the starter tab.
  if (!info) requests.push({ addSheet: { properties: { title: INFO, index: 0 } } });
  copies.forEach((c, i) =>
    requests.push({ updateSheetProperties: { properties: { sheetId: c.sheetId, title: c.title, index: i + 1 }, fields: "title,index" } }),
  );
  for (const t of toDelete) requests.push({ deleteSheet: { sheetId: t.sheetId } });
  await api.spreadsheets.batchUpdate({ spreadsheetId: target, requestBody: { requests } });

  const kept = [stamp, ...stamps.slice(0, KEEP - 1)];
  await api.spreadsheets.values.update({
    spreadsheetId: target,
    range: `${INFO}!A1`,
    valueInputOption: "RAW",
    requestBody: {
      values: [
        ["Sao lưu tự động Ride or Die (giờ Việt Nam)"],
        ["Bản gần nhất", stamp],
        ["Số bảng mỗi bản", String(copies.length)],
        ["Đang giữ", kept.join(" | ")],
        [`Chỉ giữ ${KEEP} bản mới nhất. Khôi phục: xem DEPLOY.md, mục "Sao lưu & khôi phục".`],
      ],
    },
  });

  try {
    updateTag(TAG);
  } catch {
    try {
      revalidateTag(TAG, { expire: 0 });
    } catch {
      /* outside a request */
    }
  }
  return { stamp, tables: copies.length, kept };
}

/** When the last backup ran, for the admin page (cached: one Google read per hour). */
export const lastBackup = unstable_cache(
  async (): Promise<string | null> => {
    const target = process.env.BACKUP_SHEET_ID;
    if (!target) return null;
    const stamps = (await tabsOf(target)).map((t) => t.title.match(STAMP)?.[1]).filter(Boolean) as string[];
    return stamps.sort().at(-1) ?? null;
  },
  ["backup-last"],
  { tags: [TAG], revalidate: 3600 },
);
