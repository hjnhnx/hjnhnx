/**
 * Creates every sheet from SCHEMA with its header row, removes the empty default
 * sheet, and seeds the first admin. Safe to re-run: existing sheets/data are kept.
 *
 *   npm run db:init -- --admin-name "Name" --admin-phone 0900000000
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { SCHEMA, type TableName } from "../src/lib/db/schema";
import { getSheetsClient } from "../src/lib/db/client";
import { generatePassword } from "../src/lib/password";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const { api, spreadsheetId } = getSheetsClient();
  const tables = Object.keys(SCHEMA) as TableName[];

  const meta = await api.spreadsheets.get({ spreadsheetId });
  const existing = new Map(
    (meta.data.sheets ?? []).map((s) => [s.properties!.title!, s.properties!.sheetId!]),
  );

  // 1. Add missing sheets.
  const toAdd = tables.filter((t) => !existing.has(t));
  if (toAdd.length) {
    const res = await api.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: toAdd.map((title) => ({
          addSheet: {
            properties: { title, gridProperties: { frozenRowCount: 1 } },
          },
        })),
      },
    });
    res.data.replies?.forEach((r) =>
      existing.set(r.addSheet!.properties!.title!, r.addSheet!.properties!.sheetId!),
    );
    console.log("Created sheets:", toAdd.join(", "));
  }

  // 2. Write / verify header rows.
  const headers = await api.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges: tables.map((t) => `${t}!1:1`),
  });
  const writes: { range: string; values: string[][] }[] = [];
  tables.forEach((t, i) => {
    const current = (headers.data.valueRanges?.[i]?.values?.[0] ?? []) as string[];
    const wanted = [...SCHEMA[t]] as string[];
    if (current.length === 0) {
      writes.push({ range: `${t}!A1`, values: [wanted] });
    } else if (wanted.slice(0, current.length).join() === current.join()) {
      if (wanted.length > current.length) writes.push({ range: `${t}!A1`, values: [wanted] });
    } else {
      throw new Error(`Header of "${t}" does not match schema:\n  has:  ${current}\n  want: ${wanted}`);
    }
  });
  if (writes.length) {
    await api.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: { valueInputOption: "RAW", data: writes },
    });
    console.log("Wrote headers:", writes.map((w) => w.range.split("!")[0]).join(", "));
  }

  // 3. Remove empty sheets that are not part of the schema (e.g. the default "Sheet1").
  const extras = [...existing.keys()].filter((t) => !(t in SCHEMA));
  for (const title of extras) {
    const v = await api.spreadsheets.values.get({ spreadsheetId, range: `'${title}'` });
    if (!v.data.values?.length) {
      await api.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: { requests: [{ deleteSheet: { sheetId: existing.get(title)! } }] },
      });
      console.log(`Removed empty sheet "${title}"`);
    } else {
      console.log(`Kept non-empty sheet "${title}" (not in schema)`);
    }
  }

  // 4. Bold + freeze header rows.
  await api.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: tables.flatMap((t) => [
        {
          repeatCell: {
            range: { sheetId: existing.get(t)!, startRowIndex: 0, endRowIndex: 1 },
            cell: { userEnteredFormat: { textFormat: { bold: true } } },
            fields: "userEnteredFormat.textFormat.bold",
          },
        },
        {
          updateSheetProperties: {
            properties: { sheetId: existing.get(t)!, gridProperties: { frozenRowCount: 1 } },
            fields: "gridProperties.frozenRowCount",
          },
        },
      ]),
    },
  });

  // 5. Seed first admin.
  const name = arg("admin-name");
  const phone = arg("admin-phone");
  if (name && phone) {
    const users = await api.spreadsheets.values.get({ spreadsheetId, range: "Users!B:B" });
    const phones = (users.data.values ?? []).flat();
    if (phones.includes(phone)) {
      console.log(`Admin ${phone} already exists, skipped.`);
    } else {
      const password = generatePassword();
      const now = new Date().toISOString();
      const row: Record<string, string> = {
        id: nanoid(10),
        phone,
        passwordHash: await bcrypt.hash(password, 10),
        name,
        role: "admin",
        status: "active",
        isFirstLogin: "TRUE",
        tokenVersion: "0",
        createdBy: "system",
        createdAt: now,
        updatedAt: now,
        approvedBy: "system",
        approvedAt: now,
      };
      await api.spreadsheets.values.append({
        spreadsheetId,
        range: "Users!A1",
        valueInputOption: "RAW",
        requestBody: { values: [SCHEMA.Users.map((c) => row[c] ?? "")] },
      });
      console.log(`\nAdmin created: ${name} / ${phone}\nTemporary password: ${password}\n`);
    }
  }

  console.log("Done.");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
