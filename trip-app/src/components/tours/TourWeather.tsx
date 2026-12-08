import WeatherSpotPicker from "@/components/tours/WeatherSpotPicker";
import type { TourRow } from "@/lib/db/tours";
import { todayVN } from "@/lib/format";
import { tourStatus } from "@/lib/tour-status";
import { describeWeather, FORECAST_DAYS, forecast, weatherTips } from "@/lib/weather";

const addDays = (day: string, n: number) => {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dayLabel = (iso: string, today: string) =>
  iso === today
    ? "Hôm nay"
    : iso === addDays(today, 1)
      ? "Ngày mai"
      : new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" })
          .format(new Date(iso + "T00:00:00Z"))
          .replace(/^./, (c) => c.toUpperCase());

/**
 * Tour page: the forecast for each day of an upcoming or ongoing tour, at the spot an admin
 * picked. Admins see how to pick it; others see nothing until there is something to show.
 */
export default async function TourWeather({ tour, isAdmin }: { tour: TourRow; isAdmin: boolean }) {
  const status = tourStatus(tour);
  if (status !== "upcoming" && status !== "ongoing") return null;
  const today = todayVN();
  const lat = Number(tour.weatherLat);
  const lng = Number(tour.weatherLng);
  const hasSpot = !!tour.weatherLat && Number.isFinite(lat) && Number.isFinite(lng);
  const picker = (label: string, cls: string) =>
    isAdmin ? (
      <WeatherSpotPicker tourId={tour.id} location={tour.location} current={hasSpot ? tour.weatherPlace : ""} className={cls}>
        {label}
      </WeatherSpotPicker>
    ) : null;

  if (!hasSpot) {
    return picker(
      "🌦 Chọn vị trí để mọi người xem dự báo thời tiết",
      "w-full rounded-2xl border border-dashed border-line px-3.5 py-3 text-left text-sm font-semibold text-sky-300 active:bg-raised",
    );
  }

  const end = tour.endDate || tour.startDate;
  const lastForecastDay = addDays(today, FORECAST_DAYS - 1);
  const from = tour.startDate > today ? tour.startDate : today;
  const to = end < lastForecastDay ? end : lastForecastDay;
  const header = (
    <div className="flex items-center gap-2">
      <p className="min-w-0 flex-1 truncate text-xs font-semibold uppercase tracking-wider text-gold">🌦 Thời tiết · {tour.weatherPlace}</p>
      {picker("Đổi", "shrink-0 text-sm font-semibold text-ember")}
    </div>
  );

  if (from > to) {
    // Too far ahead for a forecast yet.
    const shownFrom = addDays(tour.startDate, -(FORECAST_DAYS - 1));
    return (
      <div className="space-y-1 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
        {header}
        <p className="text-sm text-dim">
          Dự báo sẽ có từ ngày {shownFrom.slice(8, 10)}/{shownFrom.slice(5, 7)} (khoảng 2 tuần trước khi đi).
        </p>
      </div>
    );
  }

  const days = await forecast(lat, lng, from, to);
  if (!days) {
    return (
      <div className="space-y-1 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
        {header}
        <p className="text-sm text-dim">Chưa lấy được dự báo, thử lại sau.</p>
      </div>
    );
  }
  const tips = weatherTips(days);
  return (
    <div className="space-y-2.5 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
      {header}
      <ul className="-mx-3.5 flex gap-2 overflow-x-auto px-3.5 pb-1">
        {days.map((d) => {
          const w = describeWeather(d.code);
          return (
            <li key={d.date} className="w-[6.5rem] shrink-0 space-y-0.5 rounded-xl bg-raised p-2.5 text-center ring-1 ring-line">
              <p className="text-xs font-semibold text-dim">{dayLabel(d.date, today)}</p>
              <p className="text-3xl leading-tight">{w.icon}</p>
              <p className="text-xs">{w.label}</p>
              <p className="text-sm font-bold">
                {d.min}° – {d.max}°
              </p>
              <p className="text-[11px] text-sky-300">💧 {d.rainChance}%</p>
              {d.windKmh >= 25 && <p className="text-[11px] text-dim">💨 {d.windKmh} km/h</p>}
            </li>
          );
        })}
      </ul>
      {tips.length > 0 && (
        <ul className="space-y-0.5 text-sm text-ink/85">
          {tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      {days.some((d) => d.date > addDays(today, 6)) && (
        <p className="text-[11px] text-faint">Dự báo xa hơn 1 tuần còn có thể thay đổi nhiều.</p>
      )}
      <p className="text-[11px] text-faint">Nguồn: Open-Meteo</p>
    </div>
  );
}
