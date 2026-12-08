/**
 * Restore the database sheet from a daily backup (see src/lib/backup.ts).
 *
 *   npm run db:restore                                    # list the backups
 *   npm run db:restore -- --from "2026-12-08 08:00"       # dry run: what would change
 *   npm run db:restore -- --from "2026-12-08 08:00" --table Expenses --yes   # restore one table
 *   npm run db:restore -- --from "2026-12-08 08:00" --yes                    # restore every table
 *
 * Nothing is written without --yes. Before writing, the current tables of each table
 * being restored are copied to a tab "<table> (trước khôi phục <time>)" in the backup file,
 * so a wrong restore can be undone. Afterwards press "↻ Làm mới dữ liệu" in the app.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { SCHEMA } from "../src/lib/db/schema";
import { getSheetsClient } from "../src/lib/db/client";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const yes = process.argv.includes("--yes");
const from = arg("from");
const only = arg("table");

async function main() {
  const backupId = process.env.BACKUP_SHEET_ID;
  if (!backupId) throw new Error("Thiếu BACKUP_SHEET_ID trong .env.local");
  const { api, spreadsheetId: mainId } = getSheetsClient();
  const TABLES = Object.keys(SCHEMA);
  if (only && !TABLES.includes(only))
    throw new Error(`Không có bảng "${only}". Các bảng: ${TABLES.join(", ")}`);

  const tabs = (
    await api.spreadsheets.get({
      spreadsheetId: backupId,
      fields: "sheets.properties(sheetId,title)",
    })
  ).data.sheets!.map((s) => ({
    sheetId: s.properties!.sheetId!,
    title: s.properties!.title!,
  }));
  const stamps = [
    ...new Set(
      tabs
        .map((t) => t.title.match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}) · /)?.[1])
        .filter(Boolean),
    ),
  ]
    .sort()
    .reverse();

  if (!from) {
    console.log(
      "Các bản sao lưu (mới nhất trước):\n" +
        stamps.map((s) => `  ${s}`).join("\n"),
    );
    console.log('\nChạy thử: npm run db:restore -- --from "<thời điểm>"');
    process.exit(0);
  }
  if (!stamps.includes(from))
    throw new Error(`Không có bản sao lưu "${from}". Có: ${stamps.join(", ")}`);

  const tables = only ? [only] : TABLES;
  const read = async (id: string, tab: string) =>
    ((
      await api.spreadsheets.values.get({
        spreadsheetId: id,
        range: `'${tab}'`,
        valueRenderOption: "UNFORMATTED_VALUE",
      })
    ).data.values ?? []) as unknown[][];

  const mainTabs = (
    await api.spreadsheets.get({
      spreadsheetId: mainId,
      fields: "sheets.properties(sheetId,title)",
    })
  ).data.sheets!.map((s) => ({
    sheetId: s.properties!.sheetId!,
    title: s.properties!.title!,
  }));

  console.log(
    `${yes ? "KHÔI PHỤC" : "CHẠY THỬ (không ghi gì)"} từ bản ${from}:`,
  );
  const plan: { table: string; rows: unknown[][] }[] = [];
  for (const table of tables) {
    const src = `${from} · ${table}`;
    if (!tabs.some((t) => t.title === src)) {
      console.log(`  ${table}: không có trong bản sao lưu, bỏ qua`);
      continue;
    }
    const rows = await read(backupId, src);
    const now = await read(mainId, table);
    console.log(
      `  ${table}: hiện ${Math.max(now.length - 1, 0)} dòng → khôi phục ${Math.max(rows.length - 1, 0)} dòng`,
    );
    plan.push({ table, rows });
  }
  if (!yes) {
    console.log("\nThêm --yes để thực sự khôi phục.");
    process.exit(0);
  }

  const when = new Date()
    .toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" })
    .slice(0, 16);
  for (const { table, rows } of plan) {
    // Safety copy of the current table first.
    const cur = mainTabs.find((t) => t.title === table);
    if (cur) {
      const c = await api.spreadsheets.sheets.copyTo({
        spreadsheetId: mainId,
        sheetId: cur.sheetId,
        requestBody: { destinationSpreadsheetId: backupId },
      });
      await api.spreadsheets.batchUpdate({
        spreadsheetId: backupId,
        requestBody: {
          requests: [
            {
              updateSheetProperties: {
                properties: {
                  sheetId: c.data.sheetId!,
                  title: `${table} (trước khôi phục ${when})`,
                },
                fields: "title",
              },
            },
          ],
        },
      });
    }
    await api.spreadsheets.values.clear({
      spreadsheetId: mainId,
      range: table,
    });
    if (rows.length) {
      await api.spreadsheets.values.update({
        spreadsheetId: mainId,
        range: `${table}!A1`,
        valueInputOption: "RAW",
        requestBody: { values: rows as string[][] },
      });
    }
    console.log(`  ✓ ${table}`);
  }
  console.log(
    '\nXong. Mở app → tab Duyệt → "↻ Làm mới dữ liệu" để app đọc lại ngay.',
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
