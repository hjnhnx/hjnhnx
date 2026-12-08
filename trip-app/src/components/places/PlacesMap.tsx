"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type MapSpot = {
  lat: number;
  lng: number;
  items: { name: string; when: string; albumHref: string; photos: number; tourHref?: string }[];
};

/**
 * The map stays over mainland Việt Nam and its coast: OpenStreetMap labels Hoàng Sa and
 * Trường Sa with Chinese administrative names (三沙市, 南沙区) and draws a boundary there
 * (from about 111°E), so the view may never reach that far east.
 */
const VIETNAM: [[number, number], [number, number]] = [
  [8.2, 102.0],
  [23.6, 109.6],
];

/**
 * The "đã ghé qua" map: one pin per spot (places at the same spot share it). Tapping a pin
 * shows its card at the bottom of the map, not in a popup above the pin: near the edge of the
 * locked view (Hà Giang) a popup would be cut off with no way to pan to it.
 */
export default function PlacesMap({ spots }: { spots: MapSpot[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<MapSpot | null>(null);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current) return;
      const bounds = L.latLngBounds(VIETNAM);
      map = L.map(box.current, { zoomControl: false, attributionControl: true, maxBounds: bounds, maxBoundsViscosity: 1 });
      // Never zoom out past the point where the view would show more than the bounds.
      const m = map;
      const fitMinZoom = () => m.setMinZoom(m.getBoundsZoom(bounds, true));
      fitMinZoom();
      map.on("resize", fitMinZoom);
      L.control.zoom({ position: "topright" }).addTo(map);
      // OpenStreetMap's own tiles (free, no key; light use with attribution), darkened in CSS.
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
        className: "rod-tiles",
      }).addTo(map);

      for (const s of spots) {
        const n = s.items.length;
        const icon = L.divIcon({
          className: "",
          iconSize: [30, 30],
          iconAnchor: [15, 15],
          html: `<div style="width:30px;height:30px;border-radius:999px;background:#f97316;border:3px solid #0b0b0f;box-shadow:0 0 0 2px #f9731666,0 4px 12px #0008;display:flex;align-items:center;justify-content:center;color:#fff;font:700 12px system-ui">${n > 1 ? n : "🏍"}</div>`,
        });
        L.marker([s.lat, s.lng], { icon })
          .addTo(map)
          .on("click", () => setPicked(s));
      }

      map.on("click", () => setPicked(null)); // tap the map itself: close the card
      if (spots.length === 1) map.setView([spots[0].lat, spots[0].lng], 10);
      else if (spots.length > 1) map.fitBounds(L.latLngBounds(spots.map((s) => [s.lat, s.lng] as [number, number])), { padding: [40, 40] });
      else map.setView([21.0, 105.8], map.getMinZoom()); // Hà Nội
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [spots]);

  // isolate: Leaflet's panes use z-index up to 1000; keep them under the app's sheets and menu.
  return (
    <div className="relative isolate h-full w-full">
      <div ref={box} className="h-full w-full bg-[#0b0b0f]" />
      {picked && (
        <div className="absolute inset-x-2 bottom-7 z-[1000] max-h-[60%] overflow-y-auto rounded-2xl bg-surface/95 p-3 shadow-2xl ring-1 ring-line backdrop-blur">
          <button
            type="button"
            onClick={() => setPicked(null)}
            aria-label="Đóng"
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-dim active:bg-raised"
          >
            ✕
          </button>
          <ul className="divide-y divide-line">
            {picked.items.map((it, i) => (
              <li key={i} className="space-y-1 py-2 pr-7 first:pt-0 last:pb-0">
                <p className="font-bold leading-snug">📍 {it.name}</p>
                <p className="text-xs text-dim">{it.when}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-sm font-semibold">
                  <Link href={it.albumHref} className="text-ember">
                    📷 Album{it.photos ? ` · ${it.photos} ảnh` : ""}
                  </Link>
                  {it.tourHref && (
                    <Link href={it.tourHref} className="text-gold">
                      Xem tour ›
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
