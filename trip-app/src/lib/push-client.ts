"use client";

import { subscribePush } from "@/app/actions/push";

/** Browser-side push helpers shared by the profile toggle and the nudge above the menu. */

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

export function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** Opened from the icon on the home screen / dock, not in a browser tab. */
export function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !!KEY;

export async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Ask permission, subscribe this device and tell the server. */
export async function enablePush(): Promise<{ ok: true } | { denied: true } | { error: string }> {
  try {
    const perm = await Notification.requestPermission();
    if (perm === "denied") return { denied: true };
    if (perm !== "granted") return { error: "Bạn chưa cho phép thông báo" };
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }));
    const r = await subscribePush(sub.toJSON());
    return "error" in r ? r : { ok: true };
  } catch {
    return { error: "Không bật được thông báo trên trình duyệt này" };
  }
}
