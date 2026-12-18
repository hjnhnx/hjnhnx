// Ride or Die service worker: shows push notifications and opens the right page on tap,
// shows the saved tour page (people, phones, formation) when a page can't load offline,
// and keeps the games played alone to play with no signal (as a guest).
const OFFLINE_CACHE = "ride-offline-v1"; // same as src/lib/offline-cache.ts

// The games played alone, kept to play with no signal: their pages as a guest sees them (no login:
// records and bá khí on the phone only), and everything those pages load.
const GAMES_CACHE = "ride-games-v1";
const GAMES = [
  ["/game/vuot-deo", "⛰️ Vượt Đèo"],
  ["/game/boc-dau", "🏍️ Bốc Đầu"],
  ["/game/ghep-xe", "🧩 Ghép Xế"],
  ["/game/len-doi", "⏫ Lên Đời"],
  ["/game/thu-deo", "🏕️ Thủ Đèo"],
];
const GAME_FILES = ["/game/kim-anh.jpg", "/game/vinh.jpg", "/game/hjnhnx.jpg", "/logo.jpg", "/icon-192.png"];
const STATIC = /\/_next\/static\/[^"'\s)\\]+/g;

async function cacheGames() {
  const cache = await caches.open(GAMES_CACHE);
  const keep = new Set();
  const files = new Set(GAME_FILES);
  for (const [path] of GAMES) {
    try {
      const res = await fetch(path, { credentials: "omit", cache: "no-store" });
      if (!res.ok || !(res.headers.get("content-type") || "").includes("text/html")) continue;
      for (const m of (await res.clone().text()).matchAll(STATIC)) files.add(m[0]);
      await cache.put(path, res);
      keep.add(new URL(path, self.location.origin).href);
    } catch {
      /* next time */
    }
  }
  // (the stylesheets' fonts too)
  for (const f of [...files].filter((f) => f.endsWith(".css")))
    try {
      for (const m of (await (await fetch(f)).text()).matchAll(STATIC)) files.add(m[0]);
    } catch {
      /* next time */
    }
  for (const f of files) {
    const href = new URL(f, self.location.origin).href;
    keep.add(href);
    if (await cache.match(href)) continue;
    try {
      const r = await fetch(href);
      if (r.ok) await cache.put(href, r);
    } catch {
      /* next time */
    }
  }
  // what the last build left behind
  for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim().then(() => cacheGames().catch(() => {}))));
// the app asks for a fresh copy now and then, while online (see OfflineSaver)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "cache-games") event.waitUntil(cacheGames().catch(() => {}));
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Ride or Die", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Ride or Die", {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.tag || undefined,
      data: { url: data.url || "/" },
      // SOS: stay on screen until tapped, vibrate, and alert again even with the same tag.
      requireInteraction: !!data.urgent,
      renotify: !!(data.urgent && data.tag),
      vibrate: data.urgent ? [400, 150, 400, 150, 400] : undefined,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      // Reuse an open app window if there is one.
      for (const client of list) {
        if (new URL(client.url).origin === self.location.origin && "focus" in client) {
          return client.focus().then((c) => (c && "navigate" in c ? c.navigate(url) : c));
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});

const gameLinks = GAMES.map(
  ([url, name]) =>
    `<a href="${url}" style="display:block;margin:8px 0;padding:12px 16px;border-radius:12px;background:#1c1c22;color:#f2efe9;text-decoration:none;font-weight:700">${name}</a>`,
).join("");

// Page loads: try the network; with no signal, a game kept for it, else the saved tour page, else a note.
// The games' files: the network too, and what was kept when there's none (never a stale file online).
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode !== "navigate") {
    if (url.origin === self.location.origin && (url.pathname.startsWith("/_next/static/") || GAME_FILES.includes(url.pathname)))
      event.respondWith(fetch(req).catch(async () => (await caches.match(req, { cacheName: GAMES_CACHE })) || Response.error()));
    return;
  }
  event.respondWith(
    fetch(req).catch(async () => {
      const game = GAMES.find(([path]) => url.pathname === path);
      const kept = game && (await caches.match(game[0], { cacheName: GAMES_CACHE }));
      if (kept) return kept;
      const saved = await caches.match("/offline", { cacheName: OFFLINE_CACHE });
      return (
        saved ||
        new Response(
          '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mất mạng</title></head>' +
            '<body style="margin:0;padding:24px;background:#0b0b0f;color:#f2efe9;font:16px/1.5 system-ui,sans-serif">' +
            "<h2>📴 Đang không có mạng</h2><p>Kiểm tra lại Wi‑Fi hoặc dữ liệu di động rồi thử lại.</p>" +
            '<p><button onclick="location.reload()" style="padding:10px 16px">↻ Thử lại</button></p>' +
            '<h3 style="margin-top:28px">🎮 Chơi game trong lúc chờ</h3><p style="opacity:.7;font-size:14px">Không cần mạng; kỷ lục và bá khí chỉ lưu trên máy này.</p>' +
            gameLinks +
            "</body></html>",
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        )
      );
    }),
  );
});
