import "server-only";
import { cache } from "react";
import { getSheetsClient } from "./client";
import { SCHEMA, type Row, type TableName } from "./schema";

/** A row plus its 1-based sheet row number, needed to update it in place. */
export type Stored<T extends TableName> = Row<T> & { _row: number };

function toRow<T extends TableName>(table: T, values: string[], rowNumber: number): Stored<T> {
  const obj = { _row: rowNumber } as Record<string, unknown>;
  SCHEMA[table].forEach((col, i) => (obj[col] = values[i] ?? ""));
  return obj as Stored<T>;
}

function toValues<T extends TableName>(table: T, row: Partial<Row<T>>): string[] {
  return SCHEMA[table].map((col) => (row as Record<string, string | undefined>)[col] ?? "");
}

function lastColumn(table: TableName) {
  // Tables have < 27 columns, so a single letter is enough.
  return String.fromCharCode(64 + SCHEMA[table].length);
}

/**
 * Read every row of a table. Wrapped in React `cache` so a single request
 * reads each sheet at most once, however many components ask for it.
 */
export const readTable = cache(async <T extends TableName>(table: T): Promise<Stored<T>[]> => {
  const { api, spreadsheetId } = getSheetsClient();
  const res = await api.spreadsheets.values.get({
    spreadsheetId,
    range: `${table}!A2:${lastColumn(table)}`,
    valueRenderOption: "UNFORMATTED_VALUE",
  });
  return (res.data.values ?? []).flatMap((v, i) =>
    // Skip blank rows (e.g. a row someone cleared by hand) but keep row numbering.
    v.some((cell) => String(cell) !== "") ? [toRow(table, v.map(String), i + 2)] : [],
  );
});

export async function appendRow<T extends TableName>(table: T, row: Partial<Row<T>>) {
  const { api, spreadsheetId } = getSheetsClient();
  await api.spreadsheets.values.append({
    spreadsheetId,
    range: `${table}!A1`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [toValues(table, row)] },
  });
}

/** Overwrite a stored row with merged values. */
export async function updateRow<T extends TableName>(
  table: T,
  current: Stored<T>,
  patch: Partial<Row<T>>,
) {
  const { api, spreadsheetId } = getSheetsClient();
  const merged = { ...current, ...patch };
  await api.spreadsheets.values.update({
    spreadsheetId,
    range: `${table}!A${current._row}:${lastColumn(table)}${current._row}`,
    valueInputOption: "RAW",
    requestBody: { values: [toValues(table, merged)] },
  });
  return merged as Stored<T>;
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
}

/**
 * Blank out rows in place (for link tables without a deletedAt column).
 * Rows are not removed, so the row numbers of everything else stay valid;
 * readTable skips blank rows.
 */
export async function clearRows<T extends TableName>(table: T, rows: Stored<T>[]) {
  if (rows.length === 0) return;
  const { api, spreadsheetId } = getSheetsClient();
  await api.spreadsheets.values.batchClear({
    spreadsheetId,
    requestBody: { ranges: rows.map((r) => `${table}!A${r._row}:${lastColumn(table)}${r._row}`) },
  });
}
