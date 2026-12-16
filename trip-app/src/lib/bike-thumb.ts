"use client";

import { drawBike } from "@/lib/moto-draw";
import type { MotoBike } from "@/lib/solo-games";

/**
 * A ride (with its biker) as a little picture, cropped to what was drawn: drawn on a roomy canvas first,
 * so a tall one (XR190L, the GS…) keeps its rider's head. Client only (a canvas).
 */
export function bikeThumb(bike: MotoBike, scale = 2): string {
  const S = 160; // logical size of the scratch canvas, the bike stood near its middle
  const c = document.createElement("canvas");
  c.width = c.height = S * scale;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return "";
  ctx.scale(scale, scale);
  ctx.translate(S / 2, S * 0.7);
  drawBike(ctx, bike, 0);
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width,
    y0 = height,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return c.toDataURL();
  const pad = 2 * scale;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  const w = Math.min(width, x1 + pad + 1) - x0;
  const h = Math.min(height, y1 + pad + 1) - y0;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  out.getContext("2d")?.drawImage(c, x0, y0, w, h, 0, 0, w, h);
  return out.toDataURL();
}
