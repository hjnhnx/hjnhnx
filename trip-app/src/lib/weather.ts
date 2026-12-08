import "server-only";

/**
 * Tour weather: Open-Meteo forecast (free, no key) for the spot an admin picked from
 * OpenStreetMap search (Nominatim). Free-text geocoding guesses wrong too often
 * ("Ninh bình" in Đà Nẵng), so a person confirms the spot once per tour.
 */

/** Open-Meteo forecasts this many days ahead (today included). */
export const FORECAST_DAYS = 16;

export type { Spot as WeatherSpot } from "./geo";
export type DayForecast = {
  date: string;
  code: number;
  max: number;
  min: number;
  rainChance: number; // %
  rainMm: number;
  windKmh: number;
};

/** WMO weather codes → Vietnamese. */
export function describeWeather(code: number): { icon: string; label: string } {
  if (code === 0) return { icon: "☀️", label: "Nắng" };
  if (code <= 2) return { icon: "🌤", label: "Ít mây" };
  if (code === 3) return { icon: "☁️", label: "Nhiều mây" };
  if (code === 45 || code === 48) return { icon: "🌫", label: "Sương mù" };
  if (code >= 51 && code <= 57) return { icon: "🌦", label: "Mưa phùn" };
  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return { icon: "🌧", label: code === 65 || code === 82 ? "Mưa to" : "Mưa" };
  if (code === 66 || code === 67) return { icon: "🌧", label: "Mưa lạnh" };
  if (code >= 71 && code <= 77) return { icon: "🌨", label: "Tuyết / băng giá" };
  if (code === 85 || code === 86) return { icon: "🌨", label: "Mưa tuyết" };
  if (code >= 95) return { icon: "⛈", label: "Dông" };
  return { icon: "🌡", label: "Không rõ" };
}

/** What to bring / watch for, from the days shown. */
export function weatherTips(days: DayForecast[]) {
  const tips: string[] = [];
  const rainy = (d: DayForecast) =>
    d.rainChance >= 50 || d.rainMm >= 5 || (d.code >= 61 && d.code <= 67) || (d.code >= 80 && d.code <= 82) || d.code >= 95;
  if (days.some(rainy)) tips.push("🧥 Mang áo mưa, bọc đồ điện tử");
  if (days.some((d) => d.min <= 12)) tips.push("🧣 Trời lạnh, mang áo ấm, găng tay");
  if (days.some((d) => d.code === 45 || d.code === 48)) tips.push("🔦 Có sương mù, bật đèn, đi chậm");
  if (days.some((d) => d.windKmh >= 40)) tips.push("💨 Gió mạnh, cẩn thận đoạn đèo");
  if (days.some((d) => d.code >= 95)) tips.push("⚡ Có dông, tránh dừng chỗ trống trải");
  return tips;
}

/** Daily forecast for [from, to] (YYYY-MM-DD, Việt Nam time), or null when it can't be had. */
export async function forecast(lat: number, lng: number, from: string, to: string): Promise<DayForecast[] | null> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max",
    timezone: "Asia/Ho_Chi_Minh",
    start_date: from,
    end_date: to,
  });
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { next: { revalidate: 3 * 3600 } });
    if (!res.ok) return null;
    const d = (await res.json()).daily as Record<string, (number | null)[]> & { time: string[] };
    return d.time.map((date, i) => ({
      date,
      code: d.weather_code[i] ?? -1,
      max: Math.round(d.temperature_2m_max[i] ?? 0),
      min: Math.round(d.temperature_2m_min[i] ?? 0),
      rainChance: d.precipitation_probability_max[i] ?? 0,
      rainMm: d.precipitation_sum[i] ?? 0,
      windKmh: Math.round(d.wind_speed_10m_max[i] ?? 0),
    }));
  } catch {
    return null;
  }
}
