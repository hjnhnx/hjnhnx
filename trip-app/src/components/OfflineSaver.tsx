"use client";

import { useEffect } from "react";
import { OFFLINE_CACHE, OFFLINE_KEY, clearOfflineTour } from "@/lib/offline-cache";

const EVERY_MS = 20 * 60_000; // refresh the saved copy at most this often

/**
 * While online, keeps a copy of the current tour page (people, phones, formation) on the
 * phone; sw.js shows it when a page can't load. Nothing shows on screen.
 */
export default function OfflineSaver() {
  useEffect(() => {
    if (!window.isSecureContext || !("serviceWorker" in navigator) || !("caches" in window) || !navigator.onLine) return;
    const last = Number(localStorage.getItem("offline-saved-at") ?? 0);
    if (Date.now() - last < EVERY_MS) return;
    (async () => {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const res = await fetch("/offline-tour", { cache: "no-store", credentials: "same-origin" });
      if (res.status === 204) return clearOfflineTour();
      if (!res.ok) return;
      await (await caches.open(OFFLINE_CACHE)).put(OFFLINE_KEY, res);
      localStorage.setItem("offline-saved-at", String(Date.now()));
    })().catch(() => {});
  }, []);
  return null;
}
