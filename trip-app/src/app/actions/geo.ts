"use server";

import { requireAdmin } from "@/lib/auth";
import { locateMapLink, searchSpots, type Located, type Spot } from "@/lib/geo";

/** Admin: places matching the text, to pick a map pin or a forecast spot from. */
export async function findSpots(q: string): Promise<Spot[]> {
  await requireAdmin();
  return searchSpots(String(q ?? ""));
}

/** Admin: where a Google Maps link points, as soon as it is pasted in the place form. */
export async function locateLink(url: string): Promise<Located | null> {
  await requireAdmin();
  return locateMapLink(String(url ?? "")).catch(() => null);
}
