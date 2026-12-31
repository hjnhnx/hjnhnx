import "server-only";
import { nanoid } from "nanoid";
import { appendRow, readTable, updateRow, type Stored } from "./sheets";

export type ChatRow = Stored<"ChatMessages">;

/** The group chat's messages still up, oldest first. */
export async function listChat() {
  return (await readTable("ChatMessages")).filter((m) => !m.deletedAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function addChat(userId: string, text: string) {
  const row = { id: nanoid(10), userId, text, createdAt: new Date().toISOString(), deletedAt: "" };
  await appendRow("ChatMessages", row);
  return row;
}

export async function findChat(id: string) {
  return (await readTable("ChatMessages")).find((m) => m.id === id) ?? null;
}

export async function removeChat(m: ChatRow) {
  await updateRow("ChatMessages", m, { deletedAt: new Date().toISOString() });
}
