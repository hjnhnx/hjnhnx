"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { setWeatherSpot } from "@/app/actions/weather";
import SpotPicker from "@/components/SpotPicker";

/** Admin: pick the spot the tour's forecast is for. */
export default function WeatherSpotPicker({
  tourId,
  location,
  current,
  className,
  children,
}: {
  tourId: string;
  location: string;
  current: string; // the picked spot's name, "" if none
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <SpotPicker
      query={location}
      current={current}
      title="🌦 Vị trí xem thời tiết"
      hint="Chọn đúng nơi đoàn sẽ tới (nên chọn xã / điểm cụ thể, vùng núi nhiệt độ khác hẳn thành phố)."
      className={className}
      onPick={async (spot) => {
        const r = await setWeatherSpot(tourId, spot);
        if ("error" in r) return r.error;
        router.refresh();
      }}
    >
      {children}
    </SpotPicker>
  );
}
