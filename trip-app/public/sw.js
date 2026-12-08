// Ride or Die service worker: shows push notifications and opens the right page on tap,
// and shows the saved tour page (people, phones, formation) when a page can't load offline.
const OFFLINE_CACHE = "ride-offline-v1"; // same as src/lib/offline-cache.ts

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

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

// Page loads only: try the network, and with no signal show the saved tour page.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.mode !== "navigate" || req.method !== "GET") return;
  event.respondWith(
    fetch(req).catch(async () => {
      const saved = await caches.match("/offline", { cacheName: OFFLINE_CACHE });
      return (
        saved ||
        new Response(
          '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mất mạng</title></head>' +
            '<body style="margin:0;padding:24px;background:#0b0b0f;color:#f2efe9;font:16px/1.5 system-ui,sans-serif">' +
            "<h2>📴 Đang không có mạng</h2><p>Khi đang trong tour, app tự lưu danh sách người đi và số điện thoại để xem lúc mất sóng.</p>" +
            '<p><a href="tel:115" style="color:#e5484d;font-weight:700">🚑 Gọi 115</a></p>' +
            '<p><button onclick="location.reload()" style="padding:10px 16px">↻ Thử lại</button></p></body></html>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        )
      );
    }),
  );
});
