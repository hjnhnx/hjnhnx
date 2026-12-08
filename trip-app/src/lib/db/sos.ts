import "server-only";
import { nanoid } from "nanoid";
import type { Row } from "./schema";
import { appendRow, readTable, updateRow, type Stored } from "./sheets";

export type SosRow = Stored<"SosAlerts">;

/** Newest first. */
export async function listSos() {
  return (await readTable("SosAlerts")).filter((s) => s.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function findSos(id: string) {
  return (await readTable("SosAlerts")).find((s) => s.id === id) ?? null;
}

export async function createSos(data: Partial<Row<"SosAlerts">>) {
  const id = nanoid(10);
  await appendRow("SosAlerts", { id, helpers: "[]", createdAt: new Date().toISOString(), ...data });
  return id;
}

export async function updateSos(s: SosRow, patch: Partial<Row<"SosAlerts">>) {
  return updateRow("SosAlerts", s, patch);
}
