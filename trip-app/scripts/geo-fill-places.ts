/**
 * One-off: give "đã ghé qua" places their map pin (lat, lng) from their Google Maps link.
 *
 *   npx tsx --conditions react-server scripts/geo-fill-places.ts          # dry run: prints what it finds
 *   npx tsx --conditions react-server scripts/geo-fill-places.ts --yes    # write
 *
 * Only places without coordinates are looked at. Afterwards press "↻ Làm mới dữ liệu".
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { getSheetsClient } from "../src/lib/db/client";
import { SCHEMA } from "../src/lib/db/schema";
import { locateMapLink } from "../src/lib/geo";

const yes = process.argv.includes("--yes");

async function main() {
  const { api, spreadsheetId } = getSheetsClient();
  const rows = ((await api.spreadsheets.values.get({ spreadsheetId, range: "Places" })).data.values ?? []) as string[][];
  const cols = SCHEMA.Places as readonly string[];
  const col = (name: string) => String.fromCharCode(65 + cols.indexOf(name));
  const places = rows
    .slice(1)
    .map((r, i) => ({ _row: i + 2, ...Object.fromEntries(cols.map((c, j) => [c, r[j] ?? ""])) }) as Record<string, string> & { _row: number })
    .filter((p) => p.id && !p.deletedAt && !p.lat);

  console.log(yes ? "GHI THẬT" : "CHẠY THỬ (không ghi gì)", `· ${places.length} địa điểm chưa có toạ độ`);
  const data: { range: string; values: string[][] }[] = [];
  const how = { link: "toạ độ trong link", code: "mã vị trí Google", name: "tra theo tên" };
  let missing = 0;
  for (const p of places) {
    const name = (p.name || "(theo tour)").padEnd(24);
    if (!p.mapUrl) {
      console.log(`  ${name} — không có link`);
      missing++;
      continue;
    }
    const hit = await locateMapLink(p.mapUrl);
    if (!hit) {
      console.log(`  ${name} — KHÔNG lấy được, admin chọn tay sau`);
      missing++;
      continue;
    }
    console.log(`  ${name} → ${hit.lat}, ${hit.lng}  ${hit.label}  [${how[hit.source]}]  https://www.google.com/maps?q=${hit.lat},${hit.lng}`);
    data.push({ range: `Places!${col("lat")}${p._row}:${col("lng")}${p._row}`, values: [[String(hit.lat), String(hit.lng)]] });
  }
  console.log(`\nCó toạ độ: ${data.length} · còn thiếu: ${missing}`);
  if (!yes) return console.log("Thêm --yes để ghi.");
  if (data.length) await api.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: { valueInputOption: "RAW", data } });
  console.log('Xong. Vào app bấm "↻ Làm mới dữ liệu".');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
