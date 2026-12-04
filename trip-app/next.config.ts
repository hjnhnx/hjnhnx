import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
