"use server";

import { requireUser } from "@/lib/auth";
import { addChat, findChat, listChat, removeChat } from "@/lib/db/chat";
import { listUsers } from "@/lib/db/users";
import { notify } from "@/lib/push";
import { CHAT_GAP_MS, CHAT_MAX, CHAT_SHOWN, type ChatView } from "@/lib/chat";

/** The latest messages, with who sent each (their name and picture as they are now). */
async function views(): Promise<ChatView[]> {
  const [rows, users] = await Promise.all([listChat(), listUsers()]);
  const byId = new Map(users.map((u) => [u.id, u]));
  return rows.slice(-CHAT_SHOWN).map((m) => {
    const u = byId.get(m.userId);
    return {
      id: m.id,
      userId: m.userId,
      name: u && u.status !== "deleted" ? u.name : "Thành viên cũ",
      avatarUrl: u && u.status === "active" ? u.avatarUrl : "",
      text: m.text,
      createdAt: m.createdAt,
    };
  });
}

/** The chat as it is now (asked every few seconds while it's open). */
export async function chatMessages(): Promise<ChatView[]> {
  await requireUser();
  return views();
}

/** Say something to everyone: plain text only; everyone else gets a notification. */
export async function sendChat(raw: string): Promise<{ ok: true; messages: ChatView[] } | { error: string }> {
  const user = await requireUser();
  if (user.status !== "active") return { error: "Tài khoản chưa được duyệt" };
  // (one line or several, no more than CHAT_MAX, no blank message)
  const text = String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, CHAT_MAX);
  if (!text) return { error: "Tin nhắn trống" };
  const mine = (await listChat()).filter((m) => m.userId === user.id).at(-1);
  if (mine && Date.now() - Date.parse(mine.createdAt) < CHAT_GAP_MS) return { error: "Gửi chậm lại một chút nhé" };
  await addChat(user.id, text);
  // everyone in the group (guests too), not me
  const everyone = (await listUsers()).filter((u) => u.status === "active" && !u.mergedInto && u.id !== user.id).map((u) => u.id);
  notify(everyone, { title: `💬 ${user.name}`, body: text.length > 140 ? `${text.slice(0, 139)}…` : text, url: "/chat" });
  return { ok: true, messages: await views() };
}

/** Take a message down: one's own, or any (an admin). */
export async function deleteChat(id: string): Promise<{ ok: true; messages: ChatView[] } | { error: string }> {
  const user = await requireUser();
  const m = await findChat(String(id));
  if (!m || m.deletedAt) return { error: "Tin nhắn không còn" };
  if (m.userId !== user.id && user.role !== "admin") return { error: "Bạn không xoá được tin này" };
  await removeChat(m);
  return { ok: true, messages: await views() };
}
