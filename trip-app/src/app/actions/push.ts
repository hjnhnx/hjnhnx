"use server";

import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { pushEnabled, removeSubscription, saveSubscription, sendPush } from "@/lib/push";

type Result = { error: string } | { ok: true };
type SubJSON = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

const isPushEndpoint = (u: string) => {
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
};

/** This device turned notifications on. */
export async function subscribePush(sub: SubJSON): Promise<Result> {
  const user = await requireUser();
  if (!pushEnabled()) return { error: "Máy chủ chưa cấu hình thông báo" };
  const endpoint = String(sub?.endpoint ?? "");
  const p256dh = String(sub?.keys?.p256dh ?? "");
  const auth = String(sub?.keys?.auth ?? "");
  if (!isPushEndpoint(endpoint) || endpoint.length > 1000 || !p256dh || !auth || p256dh.length > 200 || auth.length > 100) {
    return { error: "Đăng ký thông báo không hợp lệ" };
  }
  await saveSubscription(user.id, { endpoint, p256dh, auth }, (await headers()).get("user-agent") ?? "");
  return { ok: true };
}

/** This device turned notifications off. */
export async function unsubscribePush(endpoint: string): Promise<Result> {
  const user = await requireUser();
  await removeSubscription(user.id, String(endpoint));
  return { ok: true };
}

/** "Gửi thử" to the current user's devices. */
export async function testPush(): Promise<Result> {
  const user = await requireUser();
  const sent = await sendPush([user.id], {
    title: "🔔 Thông báo đã hoạt động",
    body: `${user.name} ơi, từ giờ có tour mới hay việc cần làm, Ride or Die sẽ báo cho bạn.`,
    url: "/profile",
    tag: "test",
  });
  return sent > 0 ? { ok: true } : { error: "Chưa gửi được. Hãy tắt rồi bật lại thông báo trên máy này." };
}
