import type { MetadataRoute } from "next";

// Lets Android/Chrome "Add to Home screen" install the app with the logo.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chuyến đi",
    short_name: "Chuyến đi",
    description: "Lưu lại các chuyến đi, chia tiền và khoảnh khắc cùng nhau",
    start_url: "/",
    display: "standalone",
    background_color: "#09090c",
    theme_color: "#09090c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-480.png", sizes: "480x480", type: "image/png" },
    ],
  };
}
