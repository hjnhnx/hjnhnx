"use server";

import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { ask, type AskResult, type ChatMessage } from "@/lib/assistant";

/** A turn with the "Trợ lý Ride or Die" chat bot: anyone may ask (a daily count per person, or per phone not logged in). */
export async function askAssistant(history: ChatMessage[]): Promise<AskResult> {
  const user = await getCurrentUser();
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
  return ask(
    Array.isArray(history) ? history.slice(-20) : [],
    user ? { id: user.id, name: user.name, role: user.role } : null,
    user ? `u:${user.id}` : `ip:${ip}`,
  );
}
