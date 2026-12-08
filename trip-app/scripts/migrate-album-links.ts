/**
 * One-off: move from "đồng bộ album" (copied rows) to "liên kết" (album reads the tour's
 * moments live), and give every tour its "đã ghé qua" place.
 *
 *   npx tsx scripts/migrate-album-links.ts          # dry run: prints what would change
 *   npx tsx scripts/migrate-album-links.ts --yes    # write
 *
 * 1. A place whose album was synced from a tour (albumTourId) gets linked to that tour,
 *    keeping its own name, day and people (detached).
 * 2. Album rows copied from moments (sourceTourId, or a moment file) are soft-deleted:
 *    the same photos now come from the linked tour. Files are not touched.
 * 3. A tour with no place gets one that follows it (like a newly created tour).
 * Afterwards press "↻ Làm mới dữ liệu" in the app.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { nanoid } from "nanoid";
import { getSheetsClient } from "../src/lib/db/client";
import { SCHEMA } from "../src/lib/db/schema";

const yes = process.argv.includes("--yes");

async function main() {
  const { api, spreadsheetId } = getSheetsClient();
  const read = async (table: keyof typeof SCHEMA) => {
    const rows = ((await api.spreadsheets.values.get({ spreadsheetId, range: table })).data.values ?? []) as string[][];
    const cols = SCHEMA[table] as readonly string[];
    return rows.slice(1).map((r, i) => ({ _row: i + 2, ...Object.fromEntries(cols.map((c, j) => [c, r[j] ?? ""])) }) as Record<string, string> & { _row: number });
  };
  const col = (table: keyof typeof SCHEMA, name: string) => {
    const i = (SCHEMA[table] as readonly string[]).indexOf(name);
    return String.fromCharCode(65 + i); // tables are narrower than 26 columns
  };

  const [places, photos, tours] = await Promise.all([read("Places"), read("PlacePhotos"), read("Tours")]);
  const livePlaces = places.filter((p) => !p.deletedAt && (p.id || p.tourId));
  const liveTours = tours.filter((t) => t.id && !t.deletedAt);
  const tourName = new Map(liveTours.map((t) => [t.id, t.name]));
  const data: { range: string; values: string[][] }[] = [];
  const now = new Date().toISOString();

  console.log(yes ? "GHI THẬT" : "CHẠY THỬ (không ghi gì)");

  // 1. Link synced albums.
  const linkedTours = new Set(livePlaces.filter((p) => p.tourId).map((p) => p.tourId));
  for (const p of livePlaces.filter((p) => p.albumTourId)) {
    if (!tourName.has(p.albumTourId)) {
      console.log(`  bỏ qua "${p.name}": tour đã đồng bộ không còn`);
      continue;
    }
    console.log(`  1. Liên kết địa điểm "${p.name}" → tour "${tourName.get(p.albumTourId)}" (giữ tên, ngày, người riêng)`);
    data.push({ range: `Places!${col("Places", "tourId")}${p._row}`, values: [[p.albumTourId]] });
    data.push({ range: `Places!${col("Places", "detached")}${p._row}`, values: [["TRUE"]] });
    data.push({ range: `Places!${col("Places", "albumTourId")}${p._row}`, values: [[""]] });
    linkedTours.add(p.albumTourId);
  }

  // 2. Copied moment photos.
  const copied = photos.filter((p) => p.id && !p.deletedAt && (p.sourceTourId || p.publicId.startsWith("trip-app/moments/")));
  console.log(`  2. Gỡ ${copied.length} dòng ảnh đã chép từ khoảnh khắc (ảnh vẫn hiện qua liên kết, file giữ nguyên)`);
  for (const p of copied) data.push({ range: `PlacePhotos!${col("PlacePhotos", "deletedAt")}${p._row}`, values: [[now]] });

  // 3. Tours without a place.
  const newPlaces = liveTours.filter((t) => !linkedTours.has(t.id));
  for (const t of newPlaces) console.log(`  3. Tạo địa điểm theo tour "${t.name}"`);

  if (!yes) {
    console.log("\nThêm --yes để ghi.");
    return;
  }
  if (data.length) await api.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: { valueInputOption: "RAW", data } });
  if (newPlaces.length) {
    const cols = SCHEMA.Places as readonly string[];
    await api.spreadsheets.values.append({
      spreadsheetId,
      range: "Places!A1",
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: {
        values: newPlaces.map((t) => {
          const row: Record<string, string> = { id: nanoid(10), tourId: t.id, createdBy: t.createdBy, createdAt: now, updatedAt: now };
          return cols.map((c) => row[c] ?? "");
        }),
      },
    });
  }
  console.log('\nXong. Vào app bấm "↻ Làm mới dữ liệu".');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
