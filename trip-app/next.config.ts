import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next dev` opened from a phone on the same Wi‑Fi (by this Mac's address): let it load the dev scripts (dev only).
  allowedDevOrigins: ["192.168.1.20"],
  async headers() {
    return [
      {
        // The push service worker: never cached, so phones pick up changes at once.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  // Cache Components is off on purpose: almost every page reads the session and
  // Google Sheets data changes constantly, so request-time rendering is simpler.
  turbopack: {
    // The repo root has its own package.json/node_modules; pin resolution to this app.
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
