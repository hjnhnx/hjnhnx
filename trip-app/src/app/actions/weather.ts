"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { findTourById, updateTour } from "@/lib/db/tours";
import type { Spot as WeatherSpot } from "@/lib/geo";

/** Admin: set (or clear, with null) where the tour's forecast is for. */
export async function setWeatherSpot(tourId: string, spot: WeatherSpot | null): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const tour = await findTourById(String(tourId));
  if (!tour) return { error: "Không tìm thấy tour" };
  if (spot) {
    const { lat, lng } = spot;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return { error: "Vị trí không hợp lệ" };
  }
  await updateTour(tour, {
    weatherLat: spot ? spot.lat.toFixed(4) : "",
    weatherLng: spot ? spot.lng.toFixed(4) : "",
    weatherPlace: spot ? String(spot.label).slice(0, 120) : "",
  });
  revalidatePath(`/tours/${tour.id}`);
  return { ok: true };
}
