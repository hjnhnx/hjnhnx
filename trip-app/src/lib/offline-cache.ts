"use client";

/** Cache Storage name shared with public/sw.js: the tour page kept for when there is no signal. */
export const OFFLINE_CACHE = "ride-offline-v1";
export const OFFLINE_KEY = "/offline";

/** Drop the saved page (logout: it holds the tour's phone numbers). */
export async function clearOfflineTour() {
  if ("caches" in window) await caches.delete(OFFLINE_CACHE).catch(() => {});
  localStorage.removeItem("offline-saved-at");
}
