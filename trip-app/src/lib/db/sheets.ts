import "server-only";
import { unstable_cache, updateTag, revalidateTag } from "next/cache";
import { createHash } from "node:crypto";
import { cache } from "react";
import { getSheetsClient } from "./client";
import { SCHEMA, type Row, type TableName } from "./schema";

/*
 * Google allows 60 Sheets reads per minute for the whole app (one service account).
 * So reads go through one shared snapshot:
 *  - the whole spreadsheet is read with ONE batchGet request (counts as one read);
 *  - the snapshot is kept in Next's data cache, shared by every user and instance;
 *  - every write through this module expires it at once (updateTag), so the next
 *    page shows the change; it also expires on its own after SNAPSHOT_TTL seconds,
 *    to pick up edits made by hand in the Google Sheet;
 *  - if Google refuses a read (quota), the last snapshot this instance saw is used.
 * Writes check the target row against the live sheet first and only write the
 * changed cells, so a stale snapshot can never overwrite newer data.
 */

/** A row plus its 1-based sheet row number, needed to update it in place. */
export type Stored<T extends TableName> = Row<T> & { _row: number };
type Snapshot = { [T in TableName]: Stored<T>[] };

const TAG = "sheets";
const SNAPSHOT_TTL = 300; // seconds
const TABLES = Object.keys(SCHEMA) as TableName[];
// Outside Next (maintenance scripts) there is no data cache: read directly.
const inNext = !!process.env.NEXT_RUNTIME;

/** Columns that identify a row, used to check a stored row still sits where we think. */
const KEY: Partial<Record<TableName, string[]>> = {
  TourMembers: ["tourId", "userId"],
  MomentLikes: ["momentId", "userId"],
};
const keyCols = (table: TableName) => KEY[table] ?? ["id"];
const keyOf = (table: TableName, row: Record<string, unknown>) =>
  keyCols(table)
    .map((c) => String(row[c] ?? ""))
    .join("|");

function toRow<T extends TableName>(table: T, values: unknown[], rowNumber: number): Stored<T> {
  const obj = { _row: rowNumber } as Record<string, unknown>;
  SCHEMA[table].forEach((col, i) => (obj[col] = values[i] === undefined || values[i] === null ? "" : String(values[i])));
  return obj as Stored<T>;
}

function toValues<T extends TableName>(table: T, row: Partial<Row<T>>): string[] {
  return SCHEMA[table].map((col) => (row as Record<string, string | undefined>)[col] ?? "");
}

const colLetter = (i: number) => String.fromCharCode(65 + i); // tables have < 27 columns
const lastColumn = (table: TableName) => colLetter(SCHEMA[table].length - 1);
const rowRange = (table: TableName, n: number) => `${table}!A${n}:${lastColumn(table)}${n}`;

function parseRows<T extends TableName>(table: T, values: unknown[][] | null | undefined): Stored<T>[] {
  return (values ?? []).flatMap((v, i) =>
    // Skip blank rows (e.g. cleared link rows) but keep row numbering.
    v.some((cell) => String(cell ?? "") !== "") ? [toRow(table, v, i + 2)] : [],
  );
}

/** One request for every table. */
async function fetchAll(): Promise<Snapshot> {
  const { api, spreadsheetId } = getSheetsClient();
  const res = await api.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges: TABLES.map((t) => `${t}!A2:${lastColumn(t)}`),
    valueRenderOption: "UNFORMATTED_VALUE",
  });
  const ranges = res.data.valueRanges ?? [];
  return Object.fromEntries(TABLES.map((t, i) => [t, parseRows(t, ranges[i]?.values as unknown[][])])) as unknown as Snapshot;
}

// The cache key includes the table layout: after a column or table is added, a snapshot
// cached by the previous code (without that column) is never served to the new code.
const SCHEMA_KEY = createHash("sha1").update(JSON.stringify(SCHEMA)).digest("hex").slice(0, 12);
const cachedSnapshot = unstable_cache(fetchAll, ["sheets-snapshot", SCHEMA_KEY], { tags: [TAG], revalidate: SNAPSHOT_TTL });
let lastGood: Snapshot | null = null;

/** The spreadsheet as of now (shared cache), read at most once per request. */
const snapshot = cache(async (): Promise<Snapshot> => {
  try {
    const s = inNext ? await cachedSnapshot() : await fetchAll();
    lastGood = s;
    return s;
  } catch (e) {
    if (lastGood) {
      console.warn("[sheets] read failed, serving last known data:", (e as Error).message);
      return lastGood;
    }
    throw e;
  }
});

/** Every row of a table (blank rows skipped). */
export async function readTable<T extends TableName>(table: T): Promise<Stored<T>[]> {
  return (await snapshot())[table] as Stored<T>[];
}

/** Expire the shared snapshot after a write, so the next page sees the change. */
export function invalidateSheets() {
  if (!inNext) return;
  try {
    updateTag(TAG); // Server Actions: the next request waits for fresh data
  } catch {
    try {
      revalidateTag(TAG, { expire: 0 }); // elsewhere (route handlers)
    } catch {
      /* not in a request: nothing cached to expire */
    }
  }
}

/** Read one table straight from Google (one read). Used only before writes. */
async function readFresh<T extends TableName>(table: T): Promise<Stored<T>[]> {
  const { api, spreadsheetId } = getSheetsClient();
  const res = await api.spreadsheets.values.get({
    spreadsheetId,
    range: `${table}!A2:${lastColumn(table)}`,
    valueRenderOption: "UNFORMATTED_VALUE",
  });
  return parseRows(table, res.data.values as unknown[][]);
}

/**
 * The live version of stored rows: checks each row number still holds the same
 * record (by key) and, if anything moved, finds the records again by key.
 */
async function locate<T extends TableName>(table: T, rows: Stored<T>[]): Promise<Stored<T>[]> {
  const { api, spreadsheetId } = getSheetsClient();
  const res = await api.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges: rows.map((r) => rowRange(table, r._row)),
    valueRenderOption: "UNFORMATTED_VALUE",
  });
  const live = rows.map((r, i) => toRow(table, (res.data.valueRanges?.[i]?.values?.[0] ?? []) as unknown[], r._row));
  if (live.every((l, i) => keyOf(table, l) === keyOf(table, rows[i]))) return live;

  const all = await readFresh(table);
  return rows.map((r) => {
    const found = all.find((x) => keyOf(table, x) === keyOf(table, r));
    if (!found) throw new Error("Dữ liệu vừa thay đổi, vui lòng tải lại trang và thử lại");
    return found;
  });
}

export async function appendRow<T extends TableName>(table: T, row: Partial<Row<T>>) {
  await appendRows(table, [row]);
}

/** Append several rows in one request. */
export async function appendRows<T extends TableName>(table: T, rows: Partial<Row<T>>[]) {
  if (rows.length === 0) return;
  const { api, spreadsheetId } = getSheetsClient();
  await api.spreadsheets.values.append({
    spreadsheetId,
    range: `${table}!A1`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: rows.map((r) => toValues(table, r)) },
  });
  invalidateSheets();
}

/** Write only the changed cells of a row, after checking the row against the live sheet. */
export async function updateRow<T extends TableName>(table: T, current: Stored<T>, patch: Partial<Row<T>>) {
  return updateRowWith(table, current, () => patch);
}

/** Like updateRow, with the patch worked out from the row as it is in the live sheet (read, then write). */
export async function updateRowWith<T extends TableName>(table: T, current: Stored<T>, make: (live: Stored<T>) => Partial<Row<T>>) {
  const [target] = await locate(table, [current]);
  const patch = make(target);
  const cols = SCHEMA[table] as readonly string[];
  const data = Object.entries(patch as Record<string, string | undefined>)
    .filter(([k]) => cols.includes(k))
    .map(([k, v]) => ({ range: `${table}!${colLetter(cols.indexOf(k))}${target._row}`, values: [[v ?? ""]] }));
  if (data.length) {
    const { api, spreadsheetId } = getSheetsClient();
    await api.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: { valueInputOption: "RAW", data } });
    invalidateSheets();
  }
  return { ...target, ...patch } as Stored<T>;
}

/** The same patch on several rows, in one request (rows checked against the live sheet first). */
export async function updateRows<T extends TableName>(table: T, rows: Stored<T>[], patch: Partial<Row<T>>) {
  if (rows.length === 0) return;
  const live = await locate(table, rows);
  const cols = SCHEMA[table] as readonly string[];
  const cells = Object.entries(patch as Record<string, string | undefined>).filter(([k]) => cols.includes(k));
  const data = live.flatMap((r) =>
    cells.map(([k, v]) => ({ range: `${table}!${colLetter(cols.indexOf(k))}${r._row}`, values: [[v ?? ""]] })),
  );
  if (data.length) {
    const { api, spreadsheetId } = getSheetsClient();
    await api.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: { valueInputOption: "RAW", data } });
    invalidateSheets();
  }
}

/**
 * Blank out rows in place (for link tables without a deletedAt column).
 * Rows are not removed, so the row numbers of everything else stay valid;
 * readTable skips blank rows.
 */
export async function clearRows<T extends TableName>(table: T, rows: Stored<T>[]) {
  if (rows.length === 0) return;
  const live = await locate(table, rows);
  const { api, spreadsheetId } = getSheetsClient();
  await api.spreadsheets.values.batchClear({
    spreadsheetId,
    requestBody: { ranges: live.map((r) => rowRange(table, r._row)) },
  });
  invalidateSheets();
}
