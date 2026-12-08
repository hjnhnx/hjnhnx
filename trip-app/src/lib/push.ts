import "server-only";
import { after } from "next/server";
import { nanoid } from "nanoid";
import { sendNotification, WebPushError, type PushSubscription } from "web-push";
import { appendRow, readTable, updateRow } from "./db/sheets";
import { listUsers } from "./db/users";

/*
 * Web Push without any third-party account: the browser gives each device an address
 * on its own push service (Apple, Google, Mozilla); we sign messages with our VAPID keys.
 * Sending never blocks or breaks the action that triggered it (runs after the response).
 */

export type PushMessage = { title: string; body: string; url: string; tag?: string; urgent?: boolean }; // urgent: stays on screen, vibrates
/** Who gets it: user ids, every admin, or every active member (admins included). */
export type Recipients = string[] | "admins" | "everyone";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY ?? "";
// Apple rejects https://localhost as a subject; on Vercel use the production domain.
const SUBJECT =
  process.env.VAPID_SUBJECT ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "mailto:ride-or-die@example.com");

export const pushEnabled = () => !!PUBLIC_KEY && !!PRIVATE_KEY;

export async function activeSubscriptions() {
  return (await readTable("PushSubscriptions")).filter((s) => !s.deletedAt && s.endpoint);
}

/** Save this device for the user (moving it over if someone else used it before). */
export async function saveSubscription(userId: string, sub: { endpoint: string; p256dh: string; auth: string }, device: string) {
  const all = await activeSubscriptions();
  const same = all.filter((s) => s.endpoint === sub.endpoint);
  if (same.some((s) => s.userId === userId && s.p256dh === sub.p256dh && s.auth === sub.auth)) return;
  for (const s of same) await updateRow("PushSubscriptions", s, { deletedAt: new Date().toISOString() });
  await appendRow("PushSubscriptions", {
    id: nanoid(10),
    userId,
    endpoint: sub.endpoint,
    p256dh: sub.p256dh,
    auth: sub.auth,
    device: device.slice(0, 120),
    createdAt: new Date().toISOString(),
  });
}

export async function removeSubscription(userId: string, endpoint: string) {
  for (const s of (await activeSubscriptions()).filter((x) => x.endpoint === endpoint && x.userId === userId)) {
    await updateRow("PushSubscriptions", s, { deletedAt: new Date().toISOString() });
  }
}

async function resolve(to: Recipients) {
  if (Array.isArray(to)) return new Set(to);
  const users = (await listUsers()).filter((u) => u.status === "active" && !u.mergedInto);
  return new Set(users.filter((u) => (to === "admins" ? u.role === "admin" : u.role !== "guest")).map((u) => u.id));
}

/** Send now and wait (cron, test). Returns how many devices accepted it. */
export async function sendPush(to: Recipients, msg: PushMessage, opts: { except?: string } = {}) {
  if (!pushEnabled()) return 0;
  const ids = await resolve(to);
  if (opts.except) ids.delete(opts.except);
  if (ids.size === 0) return 0;
  const subs = (await activeSubscriptions()).filter((s) => ids.has(s.userId));
  const payload = JSON.stringify(msg);
  const results = await Promise.allSettled(
    subs.map((s) =>
      sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } } as PushSubscription, payload, {
        vapidDetails: { subject: SUBJECT, publicKey: PUBLIC_KEY, privateKey: PRIVATE_KEY },
        TTL: 60 * 60 * 24, // keep trying for a day if the phone is off
        urgency: "high",
        timeout: 10_000,
      }),
    ),
  );
  let sent = 0;
  for (const [i, r] of results.entries()) {
    if (r.status === "fulfilled") {
      sent++;
      continue;
    }
    const err = r.reason;
    // 404/410: the device unsubscribed or the app was removed: stop sending there.
    if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) {
      await updateRow("PushSubscriptions", subs[i], { deletedAt: new Date().toISOString() }).catch(() => {});
    } else {
      console.warn("[push] send failed:", err instanceof WebPushError ? `${err.statusCode} ${err.body}` : (err as Error)?.message);
    }
  }
  return sent;
}

/** From a Server Action / route: send after the response, never throwing. */
export function notify(to: Recipients, msg: PushMessage, opts: { except?: string } = {}) {
  if (!pushEnabled()) return;
  after(async () => {
    try {
      await sendPush(to, msg, opts);
    } catch (e) {
      console.warn("[push] notify failed:", (e as Error).message);
    }
  });
}
